/* SAVE AS: ui.js · LOCATION: C:/MarvelApps/dayhub/ui.js
 * Day Hub, part 2 of 2 (split out of app.js in v0.38 to stay under 3,000 lines):
 * the cards, quick add, AI helper + brain dump, events, settings and START.
 * Loaded right AFTER app.js (index.html + ../cruisehub/index.html); both are classic
 * scripts sharing one global scope, so everything in app.js is visible here.
 * START must stay at the bottom of this file - it runs once both are loaded. */
"use strict";

// --------------------------------------------------------------- cards
const CARDS = {
  schedule: { icon: "🗓️", title: "Schedule",
    meta: () => { const n = dayItems(VIEW).filter(isPlan).length; return n ? `${n} planned` : ""; },
    add: ["event", "Add to schedule"],
    body: () => {
      const items = dayItems(VIEW), isToday = VIEW === today(), t = nowT();
      let html = `<div class="daynav"><button class="nav" data-day="-1" aria-label="Previous day">‹</button>
        <button class="dn" data-day="0"><b>${dayName(VIEW)}</b><span>${longDate(VIEW)}</span></button>
        <button class="nav" data-day="1" aria-label="Next day">›</button></div>`;
      if (S.gcal.connected && !gReady() && syncOk("gcal")) html += `<button class="sync" data-gsync="1">🔄 Tap to sync Google Calendar${S.gcal.pushed || S.gcal.fetched ? ` · last ${fmtTime(S.gcal.pushed || S.gcal.fetched)}` : ""}</button>`;
      if (!items.length) return html + `<div class="tl-empty">Nothing scheduled ${isToday ? "today" : "this day"}.<br>Tap <b>+</b> to add something.</div>` + (isToday && typeof hlAheadHtml === "function" ? hlAheadHtml() : "");
      let nowDone = !isToday;
      const rows = [];
      for (const i of items) {
        if (!nowDone && i.t && i.t > t) { rows.push(`<div class="now-line"><span>${hm(t)}</span></div>`); nowDone = true; }
        const past = isToday && i.t && i.t < t;
        const ctrl = i.tick ? `<input type="checkbox" class="tick" data-tickl="${esc(i.tick)}" ${i.done ? "checked" : ""} aria-label="Done">`
                   : i.del ? `<button class="x" data-del="${esc(i.del)}" aria-label="Remove">✕</button>` : "";
        rows.push(`<div class="ti k-${i.kind} ${past ? "past" : ""} ${i.done ? "done" : ""}">
          <div class="tt">${i.t ? hm(i.t) : "All day"}${i.end ? `<small>${hm(i.end)}</small>` : ""}</div>
          <div class="dot"></div>
          <div class="tc"><div class="tn">${i.icon} ${esc(i.title)}${i.kind === "g" ? ` <span class="gbadge">Google</span>` : i.hub && typeof hlBadge === "function" ? hlBadge(i.hub) : ""}</div>
            ${i.sub ? `<div class="ts">${esc(i.sub)}</div>` : ""}</div><span class="ctl">${i.cal ? `<button class="x" data-ics="${esc(i.cal)}" aria-label="Add to phone calendar">📲</button>` : ""}${ctrl}</span></div>`);
      }
      if (!nowDone) rows.push(`<div class="now-line"><span>${hm(t)}</span></div>`);
      return html + `<div class="tl">${rows.join("")}</div>` + (isToday && typeof hlAheadHtml === "function" ? hlAheadHtml() : "");
    } },

  // v0.8 (Scott 10/1 "next Day Hub feature"): the evening look at tomorrow.
  // Shown from 3 PM; from 5 PM it moves to the top (see render()).
  reset: { icon: "🛏️", title: "Nightly reset",
    meta: () => S.resetDay === today() ? "done ✓" : (n => n ? `${n} to wrap up` : "all wrapped up")(resetData().open.length),
    body: () => resetHtml() },
  tomorrow: { icon: "🌙", title: "Tomorrow",
    meta: () => { const n = dayItems(addDays(today(), 1)).filter(isPlan).length; return n ? `${n} planned` : "clear"; },
    body: () => {
      const T1 = addDays(today(), 1), items = dayItems(T1), plans = items.filter(isPlan);
      const w = WXDATA && WXDATA.here && WXDATA.here.days[1];
      const L = [];
      if (w) {
        const tips = [];
        if (w.rain >= 50) tips.push("☔ rain likely — take an umbrella");
        if (w.lo <= 40) tips.push("🧥 cold start — grab a jacket");
        if (w.hi >= 92) tips.push("🥵 hot one — bring water");
        L.push(`<div class="today-line">${wmo(w.code)[0]} <b>${Math.round(w.hi)}°</b> / ${Math.round(w.lo)}° · ${wmo(w.code)[1]}${w.rain >= 20 ? ` · rain ${w.rain}%` : ""}${tips.length ? `<br><span class="sub">${tips.join(" · ")}</span>` : ""}</div>`);
        const al = wxAlerts(T1); if (al.length) L.push(`<div class="wx-alerts">${wxAlertHtml(al)}</div>`);
      }
      const first = plans.find(i => i.t);
      if (first) {
        const alarm = new Date(atMs(T1, first.t) - 60 * 60000);
        const an = alarmNote(T1);
        L.push(`<div class="today-line">⏰ First up <b>${hm(first.t)}</b> — ${esc(first.title)}<br><span class="sub">${an && alarmsOn(T1).length ? esc(an) : `Alarm idea: ${alarm.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} (an hour before)`}</span></div>`);
      }
      if (plans.length) L.push(plans.slice(0, 5).map(i => `<div class="row"><span class="time">${i.t ? hm(i.t) : "All day"}</span><span class="grow">${i.icon} ${esc(i.title)}</span></div>`).join(""));
      else L.push(`<div class="today-line">📅 Nothing planned yet — a clear day.</div>`);
      items.filter(i => i.kind === "bill").forEach(i => L.push(`<div class="today-line">💳 <b>${esc(i.title)}</b> ${esc(i.sub || "")}</div>`));
      items.filter(i => i.kind === "cd").forEach(i => L.push(`<div class="today-line">🎉 <b>${esc(i.title)}</b> is tomorrow!</div>`));
      items.filter(i => i.kind === "pkg").forEach(i => L.push(`<div class="today-line">📦 <b>${esc(i.title)}</b> (${esc(i.sub)})</div>`));
      const left = S.todos.filter(t => todoShown(t) && !todoDone(t) && !isRep(t)).length;
      if (left) L.push(`<div class="today-line">✅ ${left} to-do${left === 1 ? "" : "s"} still open today — they carry over.</div>`);
      return L.join("") + `<div class="foot-actions" style="margin-top:10px"><button class="btn sm" data-plan="tomorrow">＋ Plan tomorrow</button>
        <button class="btn sm ghost" data-day="1" data-goto="schedule">See tomorrow's schedule</button></div>`
        + (typeof mfDayHtml === "function" ? mfDayHtml() : "");   // v1.62 New on TV - from Marvel Magic (classic look; magicfeed.js)
    } },

  work: { icon: "💼", title: "Work hours", add: ["shift", "Add a shift"],
    meta: () => { const p = periodPay(periodStart(today())); return p.hrs ? `${fmtH(p.hrs)} this ${periodWeeks() > 1 ? "period" : "week"}` : ""; },
    body: () => {
      const W = S.work, oc = onClock();
      const clock = oc !== null
        ? `<div class="clockbox on"><div><b>On the clock</b><span>since ${fmtTime(W.clockIn)} · ${fmtH(oc)}</span></div><button class="btn" data-clock="out">Clock out</button></div>`
        : `<div class="clockbox"><div><b>Off the clock</b><span>Tap when your shift starts</span></div><button class="btn" data-clock="in">Clock in</button></div>`;
      const ps = periodStart(today()), p = periodPay(ps), last = periodPay(addDays(ps, -7 * periodWeeks())), two = periodWeeks() > 1;
      const pay = W.rate
        ? `<div class="paygrid"><div class="fact">Hours<b>${fmtH(p.hrs)}</b>${p.ot ? `<small>${fmtH(p.ot)} overtime</small>` : ""}</div>
             <div class="fact">Gross<b>${money(p.gross)}</b></div>
             <div class="fact take">Take-home*<b>${money(p.net)}</b></div></div>
           <div class="fine" style="margin-top:6px">*Rough: ${money(W.rate)}/hr, overtime after ${esc(W.otAfter)}h at 1.5x, minus ${esc(W.taxPct)}% for taxes.
             Last ${two ? "period" : "week"}: ${fmtH(last.hrs)} · ~${money(last.net)}. <button class="add-link" style="padding:0" data-qa="pay">Change pay</button></div>`
        : `<button class="btn sm ghost" data-qa="pay" style="margin-top:10px">Set your hourly pay to see take-home</button>`;
      const rows = p.shifts.map(x => `<div class="row"><span class="time">${parseDay(x.day).toLocaleDateString([], two ? { weekday: "short", month: "numeric", day: "numeric" } : { weekday: "short" })}</span>
          <span class="grow">${hm(x.start)} – ${hm(x.end)}${Number(x.brk) ? `<span class="sub">${esc(x.brk)} min break</span>` : ""}</span>
          <b>${fmtH(shiftHours(x))}</b><button class="x" data-del="work.shifts:${x.id}" aria-label="Remove">✕</button></div>`).join("");
      return clock + pay + (rows ? `<div class="day-label" style="margin-top:14px">${two ? `Pay period · ${prettyDate(p.start)} – ${prettyDate(p.end)}` : "This week"}</div>${rows}` : "");
    } },

  budget: { icon: "💰", title: "Budget", add: ["spend", "Log spending"],
    meta: () => { const b = budget();
      return b.status === "over" ? `<span style="color:var(--red)">over</span>` : b.status === "tight" ? `<span style="color:var(--orange)">tight</span>`
        : b.income ? `${money(b.perDay)}/day` : ""; },
    body: () => {
      const b = budget(), M = S.money;
      if (!b.income) return `<div class="empty">${M.type === "salary" ? "Enter your yearly salary" : "Set your hourly pay and add a few shifts"} — Day Hub will tell you if spending is running ahead of what you bring home.</div>
        <button class="btn sm ghost" data-qa="pay" style="margin-top:10px">Set income</button>`;
      const line = b.status === "over" ? `<div class="bstat over">⚠ At this pace you'll spend <b>${money(-b.left)}</b> more than you bring home this month.</div>`
        : b.status === "tight" ? `<div class="bstat tight">Tight month — about <b>${money(b.left)}</b> to spare. ${money(b.perDay)}/day keeps you even.</div>`
        : `<div class="bstat ok">On track — about <b>${money(b.perDay)}/day</b> free for the rest of the month.</div>`;
      const rows = b.spends.slice().sort((x, y) => y.day.localeCompare(x.day)).slice(0, 5).map(x => `<div class="row"><span class="time">${prettyDate(x.day)}</span>
        <span class="grow">${esc(x.what || "Spending")}</span><b>${money(x.amt)}</b><button class="x" data-del="money.spends:${x.id}" aria-label="Remove">✕</button></div>`).join("");
      return line + `<div class="paygrid"><div class="fact take">Take-home<b>${money(b.income)}</b></div><div class="fact">Bills<b>${money(b.bills)}</b></div>
          <div class="fact">Spent<b>${money(b.spent)}</b>${b.projSpend > b.spent + 0.5 ? `<small>~${money(b.projSpend)} by month end</small>` : ""}</div></div>
        <div class="fine" style="margin-top:6px">${new Date().toLocaleDateString([], { month: "long" })} estimate: ${esc(b.how)}, minus ${esc(S.work.taxPct)}% for taxes.
          <button class="add-link" style="padding:0" data-qa="pay">Change income</button></div>` +
        (rows ? `<div class="day-label" style="margin-top:12px">Recent spending</div>${rows}` : "");
    } },

  weather: { icon: "🌤️", title: "Weather",
    meta: () => (WXDATA && WXDATA.here) ? esc(WXDATA.here.label) + ((WXDATA.here.stale || navigator.onLine === false) && WX_AT ? ` · updated ${new Date(WXDATA.here.stale || WX_AT).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : "") : "",
    body: () => {
      if (!S.city) return `<div class="empty">Add your city or ZIP to see the weather.</div>
        <button class="btn sm" data-open="sheet" style="margin-top:10px">Set location</button>`;
      if (!WXDATA) return `<div class="skel"></div>`;
      const w = WXDATA.here;
      if (!w) return `<div class="empty">${esc(WXDATA.error || "City or ZIP not found — check it in ⚙ settings.")}</div>`;
      const hours = w.hourly.map((x, i) => `<div class="hour ${i === 0 ? "now" : ""}"><div class="h">${i === 0 ? "Now" : new Date(x.t).toLocaleTimeString([], { hour: "numeric" })}</div>
        <div class="i">${wxIcon(x.code, x.isDay)[0]}</div><div class="tp">${Math.round(x.temp)}°</div><div class="r">${x.rain >= 20 ? x.rain + "%" : ""}</div></div>`).join("");
      const mn = Math.min(...w.days.map(d => d.lo)), mx = Math.max(...w.days.map(d => d.hi)), span = Math.max(1, mx - mn);
      const days = w.days.map((d, i) => `<div class="dayrow"><span>${i === 0 ? "Today" : parseDay(d.d).toLocaleDateString([], { weekday: "short" })}</span>
        <span>${wmo(d.code)[0]}</span><span class="lo">${Math.round(d.lo)}°</span>
        <span class="bar"><span style="left:${(d.lo - mn) / span * 100}%;width:${Math.max(6, (d.hi - d.lo) / span * 100)}%"></span></span>
        <span class="hi">${Math.round(d.hi)}°${d.rain >= 30 ? `<span class="rn"> ${d.rain}%</span>` : ""}</span></div>`).join("");
      const al = wxAlerts(today());
      return cruiseWxBlock() + `${TRAVEL ? `<div class="wx-where">📍 Where you are — ${esc(w.label)}</div>` : ""}${al.length ? `<div class="wx-alerts">${wxAlertHtml(al)}</div>` : ""}<div class="hours">${hours}</div>
        <div class="wx-facts"><div class="fact">Feels like<b>${Math.round(w.cur.apparent_temperature)}°</b></div>
          <div class="fact">Wind<b>${Math.round(w.cur.wind_speed_10m)} mph</b></div>
          <div class="fact">Sunrise<b>${fmtTime(w.day.sunrise) || "None"}</b></div><div class="fact">Sunset<b>${fmtTime(w.day.sunset) || "None"}</b></div></div>
        <div class="days">${days}</div>${wxCredit([w.src, ...(TRAVEL && curTrip() ? cruiseWxDays(curTrip()).map(x => (PORTWX[`${x.name}|${x.day}`] || {}).src) : [])])}`;
    } },

  todos: { icon: "✅", title: "To-do", add: ["todo", "Add a to-do"],
    meta: () => { const shown = S.todos.filter(todoShown); if (!shown.length) return "";
      const d = shown.filter(todoDone).length;
      return `<span style="display:inline-flex;gap:7px;align-items:center">${d}/${shown.length}<span class="ring" style="--p:${Math.round(d / shown.length * 100)}"></span></span>`; },
    body: () => {
      const shown = S.todos.filter(todoShown).sort((a, b) => todoDone(a) - todoDone(b));
      return shown.length ? (typeof bxTodoNotes === "function" ? bxTodoNotes() : "") + shown.map(t => `<div class="row ${todoDone(t) ? "done" : ""}"><input type="checkbox" class="tick" data-tick="${t.id}" ${todoDone(t) ? "checked" : ""} aria-label="Done">
        <span class="grow">${esc(t.title)}${isRep(t) ? `<span class="sub">${repLabel(t)}</span>` : t.due && todoDueTxt(t.due) ? `<span class="sub">${esc(todoDueTxt(t.due))}</span>` : ""}</span><button class="x" data-del="todos:${t.id}" aria-label="Remove">✕</button></div>`).join("")
        : `<div class="empty">Nothing to do. Enjoy it. 🎉</div>`;
    } },

  // v0.17 (Scott 10/1: "get day hub totally loaded"): the Notes card from his icon sheet.
  notes: { icon: "📝", title: "Notes",
    meta: () => S.notes.length ? `${S.notes.length}` : "",
    body: () => {
      const list = S.notes.slice().sort((a, b) => (b.pinned - a.pinned) || String(b.updated).localeCompare(String(a.updated)));
      return `<form class="inline-add" data-noteadd="1" style="margin-top:0"><input name="text" placeholder="Jot something down…" required autocomplete="off"><button class="btn sm">Save</button></form>` +
        (list.length ? list.map(n => `<div class="row"><button class="x" data-notepin="${n.id}" aria-label="${n.pinned ? "Unpin" : "Pin"}" style="opacity:${n.pinned ? 1 : .35}">📌</button>
            <span class="grow note-text" data-noteedit="${n.id}">${esc(n.text).replace(/\n/g, "<br>")}<span class="sub">${prettyDate(String(n.updated).slice(0, 10))}</span></span>
            <button class="x" data-del="notes:${n.id}" aria-label="Delete">✕</button></div>`).join("")
          : `<div class="empty">Ideas, gate codes, wifi passwords for guests, what the doctor said — keep it here.</div>`);
    } },

  bills: { icon: "💳", title: "Bills due", add: ["bill", "Add a bill"],
    meta: () => S.bills.length ? `${money(S.bills.reduce((s, b) => s + Number(b.amount || 0), 0))}/mo` : "",
    body: () => {
      const up = upcomingBills();
      if (!up.length) return `<div class="empty">Add your monthly bills — ${APP_NAME} reminds you before they're due.</div>`;
      return up.map(b => { const n = daysUntil(b.due);
        return `<div class="row"><div class="grow">${esc(b.name)}<span class="sub">${money(b.amount)} · ${prettyDate(b.due)}</span></div>
          <span class="pill ${n < 0 ? "late" : n <= 3 ? "soon" : ""}">${inDays(n)}</span>
          <button class="btn sm ghost" data-paid="${b.id}">Paid</button>
          <button class="x" data-billedit="${b.id}" aria-label="Edit ${esc(b.name)}">✏️</button></div>`; }).join("") +
        `<div class="total"><span>Every month</span><b>${money(S.bills.reduce((s, b) => s + Number(b.amount || 0), 0))}</b></div>`;
    } },

  inbox: { icon: "📬", title: "From your email",
    meta: () => S.mail.found.length ? `${S.mail.found.length} to review` : "",
    body: () => {
      const f = S.mail.found.slice().sort((a, b) => (a.day || "9999").localeCompare(b.day || "9999"));
      const top = S.mail.on && !mReady() ? `<button class="sync" data-mail="scan">📬 Tap to check your email${S.mail.last ? ` · last ${fmtTime(S.mail.last)}` : ""}</button>` : "";
      if (!f.length) return top + `<div class="empty">${S.mail.on ? "Nothing waiting. New cruise bookings, appointments, flights and deliveries show up here." : `Connect Gmail in ⚙ — use the email you book trips with — and ${APP_NAME} finds cruises, appointments, flights, reservations and packages in it.`}</div>`;
      return top + f.map(x => x.type === "cruise" ? (() => { const ad = cruiseAdds(x.cruise), c = x.cruise;
          return `<div class="row"><div class="grow">${esc(x.title)}${c.line ? ` <span class="tag">${esc(c.line)}</span>` : ""}
            <span class="sub">${[c.start && `${prettyDate(c.start)}${c.end ? " – " + prettyDate(c.end) : ""}`, c.booking && `booking ${esc(c.booking)}`, esc(c.cabin || c.category || ""), c.ports && `${esc(c.ports.length)} ports`, c.finalDue && `final payment ${prettyDate(c.finalDue)}`].filter(Boolean).map(String).join(" · ")}
            ${ad ? ` · adds ${[...ad.add, ad.newPorts ? `${ad.newPorts} ports` : ""].filter(Boolean).join(", ")} to your trip` : ""}</span></div>
            <button class="btn sm" data-addfound="${esc(x.key)}">${ad ? "Update trip" : "Add trip"}</button><button class="x" data-dropfound="${esc(x.key)}" aria-label="Dismiss">✕</button></div>`; })()
        : `<div class="row"><div class="grow">${x.type === "package" ? "📦" : "📅"} ${esc(x.title)}
          <span class="sub">${x.type === "package" ? `${(CARRIERS[x.carrier] || CARRIERS.other)[0]} · …${esc(x.num.slice(-6))}${x.day ? ` · arrives ${prettyDate(x.day)}` : ""}`
            : `${dayName(x.day)} ${prettyDate(x.day)}${x.time ? ` · ${hm(x.time)}` : " · time not found"}`} · from "${esc(x.src)}"</span></div>
        <button class="btn sm" data-addfound="${esc(x.key)}">Add</button><button class="x" data-dropfound="${esc(x.key)}" aria-label="Dismiss">✕</button></div>`).join("");
    } },

  trips: { icon: MODE === "trip" ? "✈️" : "🚢", title: "Trips",
    meta: () => { const tr = curTrip(); return tr ? `${readiness(tr).pct}% ready` : ""; },
    body: () => {
      const tr = curTrip();
      if (!tr) return `<div class="empty">${MODE === "trip" ? "Got a trip coming? Trip Hub counts down, lays it out day by day, keeps your payments and spending and hands you ready-made packing and document lists."
        : `Got a cruise or trip coming? ${APP_NAME} counts down, reminds you about the final payment, tracks onboard spending and hands you ready-made packing and document lists.`}</div>
        ${gmailAllowed() ? `<div class="today-line" style="margin-top:8px">✨ <b>Zero effort:</b> connect the email you booked with (⚙ → Connect Gmail) and the ship, dates, booking number, cabin and ports fill in by themselves.</div>` : ""}
        <button class="btn sm" data-qa="trip" style="margin-top:10px">${MODE === "trip" ? "✈️" : "🚢"} Plan a trip</button>`;
      const all = upcomingTrips();
      const pick = all.length > 1 ? `<div class="tabs">${all.map(t => `<button class="tab ${t.id === tr.id ? "on" : ""}" data-tripsel="${t.id}">${esc(t.name)}</button>`).join("")}</div>` : "";
      const sd = tr.start ? daysUntil(tr.start) : null, nights = tripNights(tr);
      const big = sd === null ? "?" : sd > 0 ? sd : daysUntil(tr.end || tr.start) >= 0 ? "🎉" : "✓";
      const lab = sd === null ? "add the dates" : sd > 0 ? (sd === 1 ? "day to go" : "days to go") : daysUntil(tr.end || tr.start) >= 0 ? "you're away!" : "back home";
      const head = `<div class="trip-hero"><div class="trip-n">${big}</div><div class="grow"><b>${isCruise(tr) ? "🚢" : "✈️"} ${esc(tr.name)}</b>
          <span class="sub">${lab}${tr.start ? ` · ${prettyDate(tr.start)}${tr.end ? ` – ${prettyDate(tr.end)}` : ""}${nights ? ` · ${nights} nights` : ""}` : ""}</span>
          <span class="sub">${[tr.line, tr.ship, tr.port].filter(Boolean).map(esc).join(" · ")}</span></div>
          <button class="btn sm ghost" data-tripedit="${tr.id}">Edit</button></div>
        <button class="btn" data-forget="1" style="width:100%;margin-top:10px">${isCruise(tr) ? "🛳️" : "🧳"} What am I forgetting?</button>`;
      const tabs = ["ready", "money"].concat(isCruise(tr) ? ["ports"] : [], ["onboard"], isCruise(tr) ? ["perks"] : [], ["lists"], isCruise(tr) ? ["tips"] : []);
      const TL = { ready: "✅ Ready", money: "💳 Money", ports: "🗺️ Ports", onboard: isCruise(tr) ? "🍹 Onboard" : "💵 Spending", lists: "📋 Lists", perks: "🎁 Perks", tips: "💡 Good to know" };
      const tabsAll = tabs.slice(); tabs.splice(0, tabs.length, ...tabsAll.filter(k => typeof shellTripTabOk !== "function" || shellTripTabOk(k)));   // v0.58 shell
      const tab = tabs.includes(S.tripTab) ? S.tripTab : tabs[0];
      let body = "";
      if (tab === "ready") {
        const R = readiness(tr);
        body = `<div class="ready"><div class="ring big" style="--p:${R.pct}"><b>${R.pct}%</b></div>
            <div class="grow"><b>${R.pct >= 100 ? "Ready to go!" : "Ready"}</b><span class="sub">Stage: ${esc(R.phase)}</span>
            ${R.next ? `<div class="next">➡️ <b>Next:</b> ${esc(R.next.action)}</div>` : `<div class="next">✅ Nothing needs you right now.</div>`}</div></div>` +
          R.items.map(i => `<div class="today-line">${i.score >= 1 ? "✅" : i.now ? "⚠️" : "⏳"} ${esc(i.label)}${i.score > 0 && i.score < 1 ? ` <span class="sub" style="display:inline">${Math.round(i.score * 100)}%</span>` : ""}</div>`).join("") +
          `<div class="fine" style="margin-top:6px">⚠️ = matters now · ⏳ = later — ${APP_NAME} brings it up when it's time.</div>`;
      } else if (tab === "ports") {
        const days = []; if (tr.start) for (let d = tr.start; d <= (tr.end || tr.start) && days.length < 400; d = addDays(d, 1)) days.push(d);
        ensurePortWx(tr);
        body = days.length ? days.map(d => { const pt = portOn(tr, d);
          const label = pt ? `⚓ <b>${esc(pt.name)}</b>` : d === tr.start ? `🚢 <b>Sail day</b> — ${esc(tr.port || "")}` : d === tr.end ? `🏠 <b>Back in port</b> — getting home` : "🌊 At sea";
          const sub = pt ? [portWxText(pt), pt.arrive && `in ${hm(pt.arrive)}`, pt.allAboard ? `<b style="color:var(--orange)">all aboard ${hm(pt.allAboard)}${Number(pt.shipOffset) ? " ship time" : ""}</b>`
                              : pt.depart && `departs ${hm(pt.depart)} · <b style="color:var(--orange)">add all-aboard ✏️</b>`,
                            pt.indie && `<b style="color:var(--red)">independent tour</b>`,
                            pt.excursion && (pt.excursion.toLowerCase() === "none" ? "no excursion" : `🤿 ${esc(pt.excursion)}${pt.meet ? ` · meet ${hm(pt.meet)}` : ""}${pt.where ? ` · ${esc(pt.where)}` : ""}`)].filter(Boolean).join(" · ") : "";
          return `<div class="row"><span class="time">${parseDay(d).toLocaleDateString([], { weekday: "short", month: "numeric", day: "numeric" })}</span>
            <span class="grow">${label}${sub ? `<span class="sub">${sub}</span>` : ""}</span>
            ${pt ? `<button class="x" data-portedit="${pt.id}" aria-label="Edit">✏️</button><button class="x" data-tripdel="${tr.id}:ports:${pt.id}" aria-label="Remove">✕</button>`
                 : d !== tr.start && d !== tr.end ? `<button class="btn sm ghost" data-portadd="${esc(d)}">＋ Port</button>` : ""}</div>`; }).join("")
          : `<div class="empty">Add the sailing dates (Edit) and every day shows up here.</div>`;
        body += `<div class="fine" style="margin-top:6px">⚓ ${APP_NAME} alarms you 60 and 30 minutes before all-aboard — the ship will not wait.</div>`;
      } else if (tab === "money") {
        const paid = tripPaid(tr), left = tripLeft(tr), spm = savePerMonth(tr), fd = tr.finalDue ? daysUntil(tr.finalDue) : null;
        body = tr.total ? `<div class="paygrid"><div class="fact">Total<b>${money(tr.total)}</b></div><div class="fact">Paid<b>${money(paid)}</b></div>
            <div class="fact ${left ? "" : "take"}">Left<b>${money(left)}</b></div></div>
            <div class="bar" style="margin-top:10px"><span style="left:0;width:${Math.min(100, paid / tr.total * 100)}%"></span></div>`
          : `<div class="empty">Add the total price (Edit) to see what's left to pay.</div>`;
        if (tr.finalDue) body += `<div class="today-line" style="margin-top:8px">💳 Final payment due <b>${prettyDate(tr.finalDue)}</b>
            ${left === 0 ? `<span class="pill">paid off ✓</span>` : `<span class="pill ${fd !== null && fd <= 14 ? "late" : fd <= 45 ? "soon" : ""}">${fd < 0 ? `${-fd} days ago` : inDays(fd)}</span>`}</div>`;
        else if (isCruise(tr)) body += `<div class="today-line sub" style="margin-top:8px">Add the final-payment date (Edit) — ${APP_NAME} reminds you 14, 3 and 1 day before.</div>`;
        if (spm && left) body += `<div class="today-line">💰 Put aside about <b>${money(spm)}</b> a month to be ready.</div>`;
        body += (tr.payments || []).slice().sort((a, b) => b.day.localeCompare(a.day)).map(x => `<div class="row"><span class="time">${prettyDate(x.day)}</span>
            <span class="grow">${esc(x.note || "Payment")}</span><b>${money(x.amt)}</b><button class="x" data-tripdel="${tr.id}:payments:${x.id}" aria-label="Remove">✕</button></div>`).join("");
        body += `<button class="add-link" data-tripqa="tpay">＋ Log a payment</button>`;
        // v0.54 WALLET: the whole vacation, not just the fare.
        const W = tripWallet(tr);
        if (typeof itemizedHtml === "function") body = itemizedHtml(tr) + body;          // v0.62 itemized running cost, first
        body += `<div class="day-label" style="margin-top:14px">👛 Whole trip</div>
          <div class="paygrid"><div class="fact">Total vacation<b>${money(W.total)}</b></div><div class="fact">Paid<b>${money(W.paid)}</b></div>
            <div class="fact ${W.left ? "" : "take"}">Left<b>${money(W.left)}</b></div></div>
          ${W.total ? `<div class="bar" style="margin-top:10px"><span style="left:0;width:${Math.min(100, W.paid / W.total * 100)}%"></span></div>` : ""}
          <div class="today-line sub" style="margin-top:6px">${isCruise(tr) ? "Cruise" : "Trip"} ${W.fare ? money(W.fare) : "— (Edit to add)"}${W.extras ? ` + everything around it ${money(W.extras)}` : ""}</div>
          ${W.credit ? `<div class="today-line">💵 Onboard credit: <b>${money(W.credit)}</b></div>` : ""}
          ${W.unused ? `<button class="today-line linkish" data-triptab="perks">🎁 ${W.unused} benefit${W.unused === 1 ? "" : "s"} not used yet — see Perks</button>` : ""}` +
          W.costs.map(c => `<div class="row"><span class="grow">${costLabel(c.cat)}${c.what ? ` — ${esc(c.what)}` : ""}</span><b>${money(c.amt)}</b>
            <button class="pill ${c.paid ? "" : "soon"}" data-costpaid="${tr.id}:${c.id}" style="border:0;cursor:pointer">${c.paid ? "paid ✓" : "not paid"}</button>
            <button class="x" data-tripdel="${tr.id}:costs:${c.id}" aria-label="Remove">✕</button></div>`).join("") +
          `<form class="inline-add cost-add" data-cost="${tr.id}"><select name="cat" aria-label="What kind">${COST_CATS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select>
            <input name="what" placeholder="What (e.g. Westgate, 2 nights)" autocomplete="off"><input name="amt" type="number" step="0.01" min="0" inputmode="decimal" placeholder="$" required>
            <label class="paidbox"><input type="checkbox" name="paid" value="1"> paid</label><button class="btn sm">Add</button></form>`
          + (typeof splitHtml === "function" ? splitHtml(tr) : "")                        // v1.13 split the cost (trip.js)
          + (typeof refundsHtml === "function" ? refundsHtml(tr) : "")                    // v1.15 refunds owed (trip.js)
          + (typeof exportMoney === "function" ? `<button class="add-link" data-moneyexport="${tr.id}">📤 Export the trip's money (CSV for Excel / Sheets)</button>` : "");   // v1.19
      } else if (tab === "onboard") {
        const spent = tripSpent(tr), bud = Number(tr.onboardBudget || 0), gr = gratEstimate(tr);
        const cats = {}; (tr.spends || []).forEach(x => { cats[x.cat] = (cats[x.cat] || 0) + Number(x.amt || 0); });
        body = `<div class="paygrid"><div class="fact">Budget<b>${bud ? money(bud) : "--"}</b></div><div class="fact">Spent<b>${money(spent)}</b></div>
            <div class="fact ${bud && spent > bud ? "" : "take"}">Left<b>${bud ? money(bud - spent) : "--"}</b></div></div>`;
        if (bud && spent > bud) body += `<div class="bstat over" style="margin-top:8px">⚠ ${money(spent - bud)} over your ${isCruise(tr) ? "onboard " : ""}budget.</div>`;
        if (typeof spendPulseHtml === "function") body += spendPulseHtml(tr);                     // v1.21 daily pace
        if (typeof dupesHtml === "function") body += dupesHtml(tr);                     // v1.19 logged twice?
        if (isCruise(tr)) { const credit = Number(tr.credit || 0), bal = spent + gr - credit;
          body += `<div class="today-line" style="margin-top:8px">🧾 Ship account: <b>${money(bal)}</b> <span class="sub" style="display:inline">(spent ${money(spent)} + gratuities ${money(gr)}${credit ? ` − credit ${money(credit)}` : ""})</span></div>`;
          if (tr.end && daysUntil(tr.end) <= 1) body += `<label class="row"><input type="checkbox" class="tick" data-tverify="${tr.id}" ${tr.accountVerified ? "checked" : ""}><span class="grow">Final ship account checked — charges match</span></label>`;
          if (tr.end && daysUntil(tr.end) <= 1) body += `<button class="add-link" data-billcheck="1">🧾 Check my final bill</button>`; }   // v1.03
        if (pkgOf(tr) && pkgOf(tr).gratsPaid) body += `<div class="today-line" style="margin-top:8px">🧾 Gratuities: <b>$0</b> — ${esc(pkgOf(tr).name)} pays crew appreciation.</div>`;
        if (gr) body += `<div class="today-line" style="margin-top:8px">🧾 Automatic gratuities: about <b>${money(gr)}</b> (${Number(tr.travelers) || 1} × ${nights} nights × ~$${GRAT_PER_DAY}) — they hit your account even if you never log them.</div>`;
        const mx = Math.max(1, ...Object.values(cats));
        body += Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([c, v]) => `<div class="catrow"><span>${esc(c)}</span>
            <span class="bar"><span style="left:0;width:${v / mx * 100}%"></span></span><b>${money(v)}</b></div>`).join("");
        body += (tr.spends || []).slice().sort((a, b) => b.day.localeCompare(a.day)).slice(0, 6).map(x => `<div class="row"><span class="time">${prettyDate(x.day)}</span>
            <span class="grow">${esc(x.cat)}${x.note ? `<span class="sub">${esc(x.note)}</span>` : ""}</span><b>${money(x.amt)}</b>
            <button class="x" data-tripdel="${tr.id}:spends:${x.id}" aria-label="Remove">✕</button></div>`).join("");
        body += `<button class="add-link" data-tripqa="tspend">＋ Log ${isCruise(tr) ? "onboard " : ""}spending</button>`;
      } else if (tab === "perks") {
        const P = pkgOf(tr); seedPerks(tr);
        body = P ? `<div class="today-line"><b>${esc(P.name)}</b> — what's already included:</div>` + P.includes.map(x => `<div class="today-line">✅ ${esc(x)}</div>`).join("") +
            `<div class="fine">From <a href="${PKG_SRC}" target="_blank" rel="noopener" style="color:var(--accent)">Princess's package terms</a> (sailings from Jan 14, 2026). Your own booking's terms win if they differ.</div>
             <form class="inline-add" data-drink="${tr.id}"><input name="price" type="number" step="0.01" min="0" inputmode="decimal" placeholder="Drink price $ — is it included?" required><button class="btn sm">Check</button></form>`
          : `<div class="empty">Custom package: add what your drinks / dining / Wi-Fi package includes below${linePkgs(tr.line).length ? ` — or pick your line's package on the trip (Edit → Package) to fill it in` : ""}.</div>`;
        if (isCruise(tr)) body += `<button class="add-link" data-pkgcalc="1">🧮 Is a package worth it for us? Buy or skip</button>`;   // v1.05
        if (isCruise(tr)) body += `<button class="add-link" data-upopen="1">🛏️ Offered an upgrade? Worth it?</button>`;   // v1.07
        body += `<div class="day-label" style="margin-top:12px">Use it before you lose it</div>` + ((tr.perks || []).length ? tr.perks.map(x => {
            const left = x.total ? x.total - x.used : null;
            return `<div class="row"><span class="grow">${esc(x.name)}<span class="sub">${x.unit === "$" ? `${money(x.used)} used${x.total ? ` of ${money(x.total)}` : " — set the amount ✏️"}` : `${esc(x.used)} of ${esc(x.total)} used`}</span></span>
              ${left !== null && left > 0 ? `<span class="pill soon">${x.unit === "$" ? money(left) : left} left</span>` : x.total ? `<span class="pill">all used ✓</span>` : ""}
              <button class="btn sm ghost" data-perk="${tr.id}:${x.id}:1">${x.unit === "$" ? "Use $" : "＋1"}</button>
              <button class="x" data-perkedit="${tr.id}:${x.id}" aria-label="Set amount">✏️</button>
              <button class="x" data-tripdel="${tr.id}:perks:${x.id}" aria-label="Remove">✕</button></div>`; }).join("")
          : `<div class="empty">Nothing tracked yet.</div>`) + `<button class="add-link" data-tripqa="tperk">＋ Add a perk (credit, meals, photos…)</button>`;
        if (isCruise(tr)) { const tip = lineTip(tr.line);
          body += `<div class="day-label" style="margin-top:12px">🪪 Your cruise card / wearable</div>
            <div class="today-line">• It's your cabin key, your ID on and off the ship, and how you pay for everything onboard.</div>
            <div class="today-line">• Every charge goes to your onboard account — check it in the cruise line's app or at guest services.</div>
            <div class="today-line">• Lost it? Guest services replaces it — report it straight away.</div>
            <div class="today-line">⚠️ Before you leave the cabin — and before every port — it goes in your pocket or on a lanyard.</div>` +
            (tip ? `<div class="today-line">💡 <b>${esc(tip.line)}:</b> ${esc(tip.text)}</div>` : ""); }
      } else if (tab === "lists") {
        ensureLists(tr); const keys = tripListKeys(tr);
        const lk = keys.includes(S.tripList) ? S.tripList : "packing", L = (tr.lists && tr.lists[lk]) || [];
        const done = L.filter(i => i.done).length;
        const LIST_IC = { packing: "🧳", docs: "📄", before: "✅", embark: "🚢", requests: "🛎️", home: "🏠", final: "🌙", after: "📸" };
        body = tileNav(keys.map(k => { const n = ((tr.lists || {})[k] || []);
            return { icon: LIST_IC[k] || "📋", label: TRIP_LISTS[k], small: `${n.filter(i => i.done).length}/${n.length}`, attrs: `data-triplist="${k}"`, on: k === lk }; }), 4, "compact") + `
          <div class="today-line sub">${done} of ${L.length} done</div>` +
          (lk === "packing" ? packExtrasHtml(tr) : "") +
          L.filter(i => lk !== "packing" || !S.bagView || S.bagView === "all" || bagOf(i) === S.bagView).map(i => `<div class="row ${i.done ? "done" : ""}"><input type="checkbox" class="tick" data-titem="${tr.id}:${lk}:${i.id}" ${i.done ? "checked" : ""} aria-label="Done">
            <span class="grow">${esc(i.text)}</span>${lk === "packing" ? `<button class="bagchip" data-bag="${tr.id}:${i.id}" aria-label="Bag: ${bagLabel(bagOf(i))} - tap to change">${bagLabel(bagOf(i))}</button>` : ""}<button class="x" data-tripdel="${tr.id}:lists.${lk}:${i.id}" aria-label="Remove">✕</button></div>`).join("") +
          `<form class="inline-add" data-tadd="${tr.id}:${lk}"><input name="text" placeholder="Add to ${TRIP_LISTS[lk]}…" required autocomplete="off"><button class="btn sm">Add</button></form>`;
      } else {
        body = `<div class="today-line sub">For first-timers — things most people wish someone had told them.</div>` +
          CRUISE_TIPS.map(t => `<div class="today-line">💡 ${esc(t)}</div>`).join("");
      }
      return pick + head + tileNav(tabs.map(k => { const [ic, l] = splitIcon(TL[k]); return { icon: ic, label: l, attrs: `data-triptab="${k}"`, on: k === tab }; }), 4, "triptabs") +   // v0.63 icon tiles
        body + `<div class="foot-actions" style="margin-top:6px"><button class="add-link" data-qa="trip">＋ Another trip</button></div>`;
    } },

  packages: { icon: "📦", title: "Packages", add: ["package", "Add a package"],
    meta: () => { const n = S.packages.filter(p => !p.delivered).length, r = openReturns().length;
      return [n ? `${n} on the way` : "", r ? `${r} to return` : ""].filter(Boolean).join(" · "); },
    body: () => {
      const recent = addDays(today(), -3);
      const list = S.packages.filter(p => !p.delivered || (p.deliveredDay || "") >= recent)
        .sort((a, b) => (a.delivered - b.delivered) || (a.eta || "9999").localeCompare(b.eta || "9999"));
      const rets = openReturns(), retHtml = (rets.length ? `<div class="rs-h">↩️ Returns</div>` + rets.map(r => { const n = daysUntil(r.by);
          return `<div class="row ${n < 0 ? "late" : ""}"><div class="grow"><b>${esc(r.what)}</b>${r.store ? ` <span class="sub" style="display:inline">· ${esc(r.store)}</span>` : ""}
            <span class="sub">${(RETURN_HOW[r.how] || RETURN_HOW.ship)[0]} by ${prettyDate(r.by)} — ${retWhen(r)}${r.amount ? ` · ${money(r.amount)} back` : ""}</span></div>
            ${n <= 3 ? `<span class="pill ${n <= 1 ? "soon" : ""}">${n < 0 ? "late" : inDays(n)}</span>` : ""}
            <button class="btn sm ghost" data-retdone="${r.id}">✓ Returned</button><button class="x" data-del="returns:${r.id}" aria-label="Remove">✕</button></div>`; }).join("") : "")
        + `<div class="foot-actions"><button class="add-link" data-qa="return">↩️ Add a return</button></div>`;
      if (!list.length) return (rets.length ? "" : `<div class="empty">Add a tracking number — Day Hub knows UPS, USPS, FedEx, Amazon and DHL and puts the arrival day on your schedule.</div>`) + retHtml;
      return list.map(p => { const n = p.eta ? daysUntil(p.eta) : null;
        return `<div class="row ${p.delivered ? "done" : ""}"><div class="grow">${esc(p.name)}<span class="sub">${(CARRIERS[p.carrier] || CARRIERS.other)[0]} · …${esc(cleanNum(p.num).slice(-6))}${p.delivered ? " · delivered" : p.eta ? ` · arrives ${prettyDate(p.eta)}` : " · no date yet"}</span></div>
          ${!p.delivered && n !== null && n <= 1 ? `<span class="pill ${n <= 0 ? "soon" : ""}">${n < 0 ? "late?" : inDays(n)}</span>` : ""}
          <a class="btn sm ghost" href="${trackUrl(p)}" target="_blank" rel="noopener">Track</a>
          ${p.delivered ? "" : `<button class="btn sm ghost" data-pkgdone="${p.id}" aria-label="Delivered">✓</button>`}
          <button class="x" data-del="packages:${p.id}" aria-label="Remove">✕</button></div>`; }).join("") +
        `<div class="fine" style="margin-top:6px">Track opens the carrier's page. Live status updates are planned${STORE_MODE ? "" : " for Day Hub Pro"}.</div>` + retHtml;
    } },

  people: { icon: "🎂", title: "People & dates", add: ["person", "Add a birthday or date"],
    meta: () => { const u = upcomingPeople(14); return u.length ? `${u.length} coming up` : ""; },
    body: () => {
      const found = (S.gcal.dates || []);
      const foundBox = found.length ? `<div class="found-box"><b>📅 Found ${found.length} date${found.length === 1 ? "" : "s"} in your Google Calendar</b>
          ${found.slice(0, 30).map(b => `<div class="row"><span class="grow">${PKIND[b.kind]} ${esc(b.name)} <span class="sub">${prettyDate(personNext(b))}</span></span>
            <button class="btn sm ghost" data-fadd="${esc(b.key)}">＋ Add</button></div>`).join("")}
          <div class="foot-actions"><button class="btn sm" data-fadd="__all">Add all ${found.length}</button><button class="add-link" data-fno="1">Not these</button></div></div>` : "";
      if (!S.people.length) return foundBox + `<div class="empty">Birthdays, anniversaries, important dates — Day Hub reminds you in time to get a gift.${gReads() ? "" : " In ⚙, connect Google Calendar and tap “Also show my Google events here”: Day Hub then finds the ones already in your calendar."}</div>`;
      const row = ({ p, day }) => { const n = daysUntil(day);
        return `<div class="row pp ${n === 0 ? "today" : ""}"><span class="grow"><b>${PKIND[p.kind] || "⭐"} ${esc(personLabel(p, day))}</b>
            <span class="sub">${n === 0 ? "🎉 TODAY — call, text or card?" : `${inDays(n)} · ${prettyDate(day)}`}</span>
            ${giftDue(p, day) && n > 0 ? `<span class="sub gift">🎁 Gift?${p.ideas ? ` Ideas: ${esc(p.ideas)}` : ""}</span>` : ""}</span>
          ${giftDue(p, day) ? `<button class="btn sm ghost" data-pgot="${p.id}">✓ Got it</button>` : ""}
          <button class="x" data-pedit="${p.id}" aria-label="Edit">✏️</button></div>`; };
      const soon = upcomingPeople(60), later = S.people.map(p => ({ p, day: personNext(p) })).filter(x => daysUntil(x.day) > 60).sort((a, b) => a.day.localeCompare(b.day));
      return foundBox + (soon.length ? soon.map(row).join("") : `<div class="empty">Nothing in the next 60 days.</div>`) +
        (later.length ? `<details class="steps"><summary>All dates (${S.people.length})</summary>${later.map(row).join("")}</details>` : "");
    } },

  payday: { icon: "💵", title: "Payday",
    meta: () => { const nx = payNext(); return nx ? (daysUntil(nx) === 0 ? "today!" : inDays(daysUntil(nx))) : ""; }, body: () => paydayCard() },
  future: { icon: "🔮", title: "Future me", add: ["future", "Note to future me"],
    meta: () => S.future.length ? `${S.future.length} saved` : "",
    body: () => S.future.length ? [...S.future].reverse().map(f => `<div class="row"><span class="grow">“${esc(f.text)}”
        <span class="sub">${prettyDate(f.created.slice(0, 10))} · comes back ${f.day ? `on ${prettyDate(f.day)}` : ""}${f.day && f.words.length ? " or " : ""}${f.words.length ? `with: ${esc(f.words.join(", "))}` : ""}${f.seen ? ` · came back ${esc(f.seen)}×` : ""}</span></span>
        <button class="x" data-futedit="${f.id}" aria-label="Edit">✏️</button></div>`).join("")
      : `<div class="empty">Save the WHY behind a decision — "Next time we travel, don't book a 6 AM flight" — and Day Hub brings it back the next time it matters.</div>` },
  errands: { icon: "🛍️", title: "Errand run",
    meta: () => { const n = errandStops().length; return n ? `${n} stop${n === 1 ? "" : "s"}` : ""; }, body: () => errandsCard() },
  top3: { icon: "🎯", title: "Top 3 today",
    meta: () => { const T = S.top3.day === today() ? S.top3.items : []; return T.length ? `${T.filter(x => x.done).length}/${T.length}` : ""; }, body: () => top3Card() },
  routines: { icon: "🔁", title: "Routines", add: ["routine", "Make your own routine"],
    meta: () => { const r = routineNow(); return r ? `${esc(r.name.replace(/^\S+\s/, ""))} now` : ""; }, body: () => routinesCard() },
  home: { icon: "🏠", title: "Home", add: ["upkeep", "Add something"],
    meta: () => { const n = upkeepDue("home", 7).length; return n ? `${n} coming up` : ""; }, body: () => upkeepCard("home") },
  auto: { icon: "🚗", title: "Car", add: ["upkeep", "Add something"],
    meta: () => { const n = upkeepDue("auto", 14).length + (typeof hcAutoSoon === "function" ? hcAutoSoon() : 0); return n ? `${n} coming up` : ""; },
    body: () => upkeepCard("auto") + (typeof hcAutoRows === "function" ? hcAutoRows() : "") },   // v1.58.10 Hub Connections: Auto Hub's service + papers, read only

  leave: { icon: "🚪", title: "Don't forget",
    meta: () => { const n = leaveLeft(); return n ? `${n} left` : "all set ✓"; },
    body: () => {
      const d = leaveDone(), all = leaveAll(), left = all.filter(x => !d.includes(x.id)).length;
      return (left ? "" : `<div class="today-line">✅ All set — have a good day!</div>`) +
        all.map(x => `<label class="row leave ${d.includes(x.id) ? "done" : ""}"><input type="checkbox" class="tick" data-leavechk="${x.id}" ${d.includes(x.id) ? "checked" : ""}>
          <span class="grow">${esc(x.text)}${x.extra ? ` <span class="sub">today · ${esc(x.why)}</span>` : ""}</span>
          ${x.extra ? "" : `<button type="button" class="x" data-leavedel="${x.id}" aria-label="Remove">✕</button>`}</label>`).join("") +
        `<form class="inline-add" data-addleave="1"><input name="text" placeholder="Add to your list (gym bag, sunglasses…)" required autocomplete="off"><button class="btn sm">Add</button></form>
        ${d.length ? `<div class="foot-actions"><button class="add-link" data-leavereset="1">Uncheck all</button></div>` : ""}`;
    } },

  countdowns: { icon: "⏳", title: "Countdowns", add: ["countdown", "Add a countdown"],
    body: () => {
      const cs = liveCountdowns();
      return cs.length ? `<div class="tiles">${cs.map(c => { const n = daysUntil(c.date);
        return `<div class="tile"><button class="x" data-del="countdowns:${c.id}" aria-label="Remove">✕</button>
          <div class="n">${n === 0 ? "🎉" : n}</div><div class="u">${n === 0 ? "today!" : n === 1 ? "day to go" : "days to go"}</div>
          <div class="tt">${esc(c.title)}</div><div class="dd">${prettyDate(c.date)}</div></div>`; }).join("")}</div>`
        : `<div class="empty">Vacation, birthday, payday — add something to look forward to.</div>`;
    } },

  lists: { icon: "🛒", title: "Lists",
    meta: () => { const n = S.lists.reduce((s, l) => s + l.items.filter(i => !i.done).length, 0); return n ? `${n} to get` : ""; },
    body: () => {
      const L = S.lists.find(l => l.id === S.listSel) || S.lists[0];
      const tabs = S.lists.map(l => `<button class="tab ${L && l.id === L.id ? "on" : ""}" data-listsel="${l.id}">${esc(l.name)}<small>${l.items.filter(i => !i.done).length || ""}</small></button>`).join("") +
        `<button class="tab" data-qa="list">＋ New</button>`;
      if (!L) return `<div class="tabs">${tabs}</div>`;
      const items = [...L.items].sort((a, b) => a.done - b.done);
      return `<div class="tabs">${tabs}</div>` +
        (items.length ? items.map(i => `<div class="row ${i.done ? "done" : ""}"><input type="checkbox" class="tick" data-item="${L.id}:${i.id}" ${i.done ? "checked" : ""} aria-label="Got it">
          <span class="grow">${esc(i.text)}</span><button class="x" data-delitem="${L.id}:${i.id}" aria-label="Remove">✕</button></div>`).join("")
          : `<div class="empty">Empty — add the first item below.</div>`) +
        `<form class="inline-add" data-additem="${L.id}"><input name="text" placeholder="Add to ${esc(L.name)}…" required autocomplete="off">
          <button class="btn sm">Add</button></form>
        <div class="foot-actions">${items.some(i => i.done) ? `<button class="add-link" data-clear="${L.id}">Clear checked</button>` : ""}
          ${S.lists.length > 1 ? `<button class="add-link" style="color:var(--dim)" data-dellist="${L.id}">Delete this list</button>` : ""}</div>`;
    } },

  route: { icon: "🛣️", title: "Route weather",
    body: () => {
      const leg = (k, lbl) => {
        const w = WXDATA && WXDATA[k];
        if (!S.route[k]) return `<div class="leg"><span>${lbl}</span><span class="empty">not set</span></div>`;
        if (!w) return `<div class="leg"><span>${lbl}: ${esc(S.route[k])}</span><span class="empty">…</span></div>`;
        const [icon, txt] = wmo(w.day.code);
        return `<div class="leg"><span>${lbl}: ${esc(w.label)}</span><b>${icon} ${Math.round(w.day.hi)}°/${Math.round(w.day.lo)}°${w.day.rain == null ? "" : ` · rain ${w.day.rain}%`}</b></div>
                <div class="empty">${txt}${w.day.rain >= 50 ? " — <b style='color:var(--red)'>plan for wet roads</b>" : ""}</div>`;
      };
      return leg("from", "From") + leg("to", "To") +
        `<form class="inline-add" data-route="1"><input name="from" placeholder="From: city or ZIP" value="${esc(S.route.from)}">
         <input name="to" placeholder="To: city or ZIP" value="${esc(S.route.to)}"><button class="btn sm">Set</button></form>`;
    } },

  loads: { icon: "🚚", title: "Today's loads", add: ["loads", "Add a load"], body: () => listCard("loads", "load") },
  jobs:  { icon: "🔧", title: "Today's jobs", add: ["jobs", "Add a job"], body: () => listCard("jobs", "job") },

  nextup: { icon: "⏭️", title: "Next up",
    body: () => {
      const nx = nextPlan();
      if (!nx) return `<div class="empty">Nothing coming up this week.</div>`;
      if (nx.t && nx.when === hm(nx.t)) {
        const [h, m] = nx.t.split(":").map(Number); const at = new Date(); at.setHours(h, m, 0, 0);
        const mins = Math.max(0, Math.round((at - new Date()) / 60000));
        return `<div class="leg"><span>${nx.icon} ${esc(nx.title)}</span><b>in ${mins >= 60 ? Math.floor(mins / 60) + "h " : ""}${mins % 60}m</b></div>`;
      }
      return `<div class="leg"><span>${nx.icon} ${esc(nx.title)}</span><b>${esc(nx.when)}</b></div>`;
    } },

  games: { icon: "🏟️", title: "Today's games", body: () => `<div class="empty">Today's games and start times arrive in a later version.</div>` },
};

function listCard(key, word) {
  const rows = S[key].filter(x => x.day === today()).sort((a, b) => a.time.localeCompare(b.time));
  return rows.length ? rows.map(x => `<div class="row ${x.done ? "done" : ""}"><input type="checkbox" class="tick" data-tickl="${key}:${x.id}" ${x.done ? "checked" : ""} aria-label="Done">
    <span class="time">${hm(x.time)}</span><span class="grow">${esc(x.title)}</span>
    <button class="x" data-del="${key}:${x.id}" aria-label="Remove">✕</button></div>`).join("")
    : `<div class="empty">No ${word}s today.</div>`;
}

function welcomeHtml() {
  if (MODE === "home" && typeof homeSetupHtml === "function") return homeSetupHtml();   // v1.25 Home Hub: set up your home
  if (MODE === "auto" && typeof autoSetupHtml === "function") return autoSetupHtml();
  if (MODE === "health" && typeof hhSetupHtml === "function") return hhSetupHtml();     // v1.53 Health Hub
  if (MODE === "family" && typeof fhSetupHtml === "function") return fhSetupHtml();     // v1.59 Family Hub
  if (MODE === "pet" && typeof ptSetupHtml === "function") return ptSetupHtml();
  if (MODE === "collection" && typeof clSetupHtml === "function") return clSetupHtml();     // v1.79 Collection Hub: what do you collect?
  if (MODE === "job" && typeof jhSetupHtml === "function") return jhSetupHtml();     // v1.66 Job Hub: what are you looking for?
  if (MODE === "cooking" && typeof ckSetupHtml === "function") return ckSetupHtml();     // v1.64 Cooking Hub: pick your kitchen     // v1.61 Pet Hub: add your first pet
  if (MODE === "money" && typeof mhSetupHtml === "function") return mhSetupHtml();     // v1.42 Money Hub   // v1.35 Auto Hub: add your first car
  // v0.45: Cruise Hub greets as itself and has no profession packs.
  return `<section class="card welcome"><h2>${TRAVEL ? `Welcome to ${APP_NAME} ${MODE === "cruise" ? "🚢" : "✈️"}` : "Welcome to Day Hub 👋"}</h2>
    <p>${TRAVEL ? `Two quick things, then plan your ${TW}.` : "Two quick things and your day is set."}</p>
    <form class="qa-form" data-setup="1"><input name="name" placeholder="Your first name" autocomplete="given-name">
      <input name="city" placeholder="${TRAVEL ? "Your home city or ZIP (e.g. 80202)" : "City or ZIP for weather (e.g. 80202)"}" required>
      ${TRAVEL ? `<input type="hidden" name="pack" value="general">`
        : `<select name="pack">${Object.entries(PACKS).map(([k, p]) => `<option value="${k}">${p.label}</option>`).join("")}</select>`}
      <button class="btn">Let's go</button></form></section>`;
}

// v0.39 (Scott 10/3 "do 1 2"): a card with nothing in it is ONE line on home -
// "＋ Add a bill" - not a box of explainer text. The row does what the card's own
// add button does ("open" = show the full card, for cards whose add IS the card:
// a form or tap-to-start chips); ⓘ shows the full card, explainer included.
// MINI_OPEN lives for this visit only (never saved). A card with content, or one
// opened, draws exactly as before.
// v0.46 HUB FAMILY: the other hub's upcoming trips sit under this hub's own in
// the Trips card - read only, with a button that opens the other app.
const famUpcoming = () => famTrips().filter(tr => tr.end ? tr.end >= addDays(today(), -7) : true)
  .sort((a, b) => (a.start || "9999").localeCompare(b.start || "9999"));
// v2.14 and Trip Hub's, in a group of their own, when that link is on (hublinks.js).
const hubTripGroups = () => [[SIB, famUpcoming()]].concat(typeof hlTripGroup === "function" ? hlTripGroup() : []).filter(g => g[1].length);
const famTripRows = () => hubTripGroups().map(([H, f]) => famTripGroup(H, f)).join("");
function famTripGroup(H, f) {
  return `<div class="fam-trips" style="margin-top:12px"><span class="sub"><b>${H.icon} From ${H.name}</b></span>` + f.map(tr => {
    const n = tr.start ? daysUntil(tr.start) : null;
    const when = n === null ? "no dates yet" : n > 0 ? `in ${n} day${n === 1 ? "" : "s"}` : daysUntil(tr.end || tr.start) >= 0 ? "happening now" : "just back";
    return `<div class="row"><div class="grow">${isCruise(tr) ? "🚢" : "✈️"} <b>${esc(tr.name || "Trip")}</b>
      <span class="sub">${when}${tr.start ? ` · ${prettyDate(tr.start)}` : ""} · planned in ${H.name}</span></div>
      <a class="btn sm ghost" href="${esc(hubHref(H.url))}" data-famopen="1">Open ${H.name}</a></div>`; }).join("") + `</div>`;
}
{ const ownBody = CARDS.trips.body, ownMeta = CARDS.trips.meta;
  CARDS.trips.body = () => { const fam = famTripRows();
    return !curTrip() && fam ? fam + `<button class="btn sm" data-qa="trip" style="margin-top:10px">${MODE === "trip" ? "✈️" : "🚢"} Plan a trip</button>` : ownBody() + fam; };
  CARDS.trips.meta = () => ownMeta() || (g => g.length ? `in ${g[0][0].name}` : "")(hubTripGroups()); }

// ------------------------------------------------------------ cruise countdown
// v0.50 (Scott 10/4 "build the countdown next", from the Hub Experience plan:
// "42 DAYS until Caribbean Princess · 87% READY", tap = the checklist, a
// celebration at 100%). Cruise Hub's hero, over the ocean scene. Before sailing:
// days to go; sail day: SAIL DAY; on board: DAY n of N (+ today's port and
// all-aboard); after the trip it steps aside for the normal line.
const CD_RM = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
let CD_COUNTED = false;
function cruiseCountdown(tr) {
  if (!tr || !tr.start) return "";
  { const g = guardFor(tr); if (g) return guardHtml(g); }                 // v0.52 port day: Return Guard takes the hero
  { const st = typeof goHomeState === "function" && goHomeState(tr); if (st) return goHomeHtml(tr, st); }   // v0.56 final night / last morning
  const sd = daysUntil(tr.start), end = tr.end || tr.start;
  if (daysUntil(end) < 0) return "";
  const R = readiness(tr), who = esc(tr.ship || tr.name);
  let big, lab, line;
  if (sd > 0) { big = sd; lab = sd === 1 ? "DAY" : "DAYS"; line = `until ${who}`; }
  else if (sd === 0) { const c = isCruise(tr); big = c ? "⚓" : "✈️"; lab = c ? "SAIL DAY" : "TRAVEL DAY"; line = c ? `Welcome aboard ${who}` : `${who} starts today`; }
  else { const n = -sd + 1, all = Math.round((parseDay(end) - parseDay(tr.start)) / 86400000) + 1, pt = portOn(tr, today());
    big = n; lab = `DAY ${n} OF ${all}`; line = pt ? `⚓ ${esc(pt.name)}${pt.allAboard ? ` · all aboard ${hm(pt.allAboard)}` : ""}` : today() === end ? "Getting home today" : isCruise(tr) ? `🌊 At sea on ${who}` : `📍 Enjoy ${who}`; }
  const pctTxt = R.pct >= 100 ? "100% READY 🎉" : `${R.pct}% READY`;
  return `<button class="cd" data-cd="open" aria-label="${esc(String(big))} ${esc(lab)} ${esc(line.replace(/<[^>]+>/g, ""))}. ${R.pct}% ready. Tap for the checklist.">
    <span class="cd-n" ${typeof big === "number" && sd > 0 ? `data-count="${big}"` : ""}>${big}</span>
    <span class="cd-txt"><span class="cd-l">${lab}</span><span class="cd-ship">${line}</span>
      <span class="cd-bar"><i style="width:${R.pct}%"></i></span><span class="cd-pct ${R.pct >= 100 ? "done" : ""}">${pctTxt}${R.next && R.pct < 100 ? ` · next: ${esc(R.next.action.replace(/\s*\([^)]*\)/g, "").replace(/^\w/, c => c.toLowerCase()))}` : ""}</span></span></button>`;
}
// v0.52 Return Guard - the hero on a port day (rules in app.js guardFor).
function guardHtml(g) {
  const pt = g.pt, ship = Number(pt.shipOffset) ? ` <span class="rg-ship">(${hm(pt.allAboard)} ship time)</span>` : "";
  const line = g.level === "missed" ? "If you're not on the ship, call the port agent / cruise line now"
    : g.level === "critical" ? `Head back NOW — all aboard in ${minsText(g.toAA)}`
    : `Head back by <b>${hm(guardBy(pt))}</b> · ${minsText(g.toBy)} to go`;
  return `<button class="rg rg-${g.level}" data-rg="open" aria-label="Return Guard. All aboard ${hm(aaLocal(pt))}. ${GUARD_LABEL[g.level]}">
    <span class="rg-top">🚢 RETURN GUARD · ${esc(pt.name)}</span>
    <span class="rg-main"><span class="rg-l">ALL ABOARD</span><span class="rg-t">${hm(aaLocal(pt))}</span>${ship}</span>
    <span class="rg-line">${line}</span><span class="rg-pill">${GUARD_LABEL[g.level]}</span></button>`;
}
// The always-there BACK TO SHIP bar while a guard is running (Cruise Hub).
function paintGuardBar() {
  const tr = TRAVEL ? curTrip() : null, g = tr && guardFor(tr);
  let el = document.getElementById("rgBar");
  if (!g) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement("button"); el.id = "rgBar"; el.dataset.rg = "open"; document.body.appendChild(el); }
  el.className = `rg-bar rg-${g.level}`;
  el.innerHTML = g.level === "missed" || g.level === "critical" ? `🚢 BACK TO SHIP — NOW` : `🚢 BACK TO SHIP · by ${hm(guardBy(g.pt))} · ${minsText(g.toBy)}`;
}
function showGuard() {
  const tr = curTrip(), g = tr && guardFor(tr); if (!g) return;
  const pt = g.pt;
  let el = document.getElementById("rgSheet");
  if (!el) { el = document.createElement("div"); el.id = "rgSheet"; el.className = "sheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Return Guard"); document.body.appendChild(el); }
  el.innerHTML = `<div class="sheet-body"><div class="grab"></div>
    <div class="sheet-head"><h2>🚢 Return Guard · ${esc(pt.name)}</h2><button class="icon-btn" data-rgclose="1" aria-label="Close">✕</button></div>
    <div class="rg-pill big rg-${g.level}">${GUARD_LABEL[g.level]}</div>
    <div class="row"><span class="grow">All aboard</span><b>${hm(aaLocal(pt))}${Number(pt.shipOffset) ? ` <span class="sub" style="display:inline">phone time · ${hm(pt.allAboard)} ship time</span>` : ""}</b></div>
    <div class="row"><span class="grow">Safety margin</span><span class="seg">${GUARD_MARGINS.map(m => `<button class="tab ${m === g.margin ? "on" : ""}" data-rgmargin="${m}">${m} min</button>`).join("")}</span></div>
    ${isTenderPort(pt) ? `<div class="wx-alert">🚤 Tender port — small boats take you back to the ship and the lines get long late in the day, so the trip back starts at 45 minutes.</div>` : ""}
    <label class="row"><span class="grow">Your trip back to the ship (minutes)</span><input type="number" min="0" max="240" inputmode="numeric" data-rgback="${pt.id}" value="${g.back}" style="width:84px"></label>
    <div class="row"><span class="grow"><b>Head back by</b></span><b style="font-size:20px">${hm(guardBy(pt))}</b></div>
    <p class="fine">${hm(aaLocal(pt))} all aboard − ${g.margin} min safety margin − ${g.back} min trip back = <b>${hm(guardBy(pt))}</b>. You'll get a heads-up 30 minutes before, and again when it's time to leave.</p>
    ${Number(pt.shipOffset) ? `<p class="fine">⚠️ The ship's clock and the local clock are different today. Your phone shows local time, and every time here is converted to it. The ship's announcements always win.</p>` : ""}
    <p class="fine">These are estimates. The ship's all-aboard time and announcements always win, and the ship will not wait.</p>
    <button class="btn" data-rgboard="${pt.id}" style="width:100%;margin-top:8px">✅ I'm back on board</button></div>`;
  el.classList.remove("hidden");
}

// After each hero paint: count the number up the first time this visit, and
// celebrate the first time a trip reaches 100% (once per trip, remembered).
function afterHero(hero) {
  paintGuardBar();
  const n = hero.querySelector(".cd-n[data-count]");
  if (n && !CD_COUNTED) { CD_COUNTED = true;
    const to = Number(n.dataset.count);
    if (!CD_RM() && to > 1) { const t0 = performance.now(), dur = 900;
      const step = t => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        if (n.isConnected) n.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); };
      n.textContent = "0"; requestAnimationFrame(step); } }
  const tr = TRAVEL ? curTrip() : null;
  if (tr && hero.querySelector(".cd") && !tr.ready100 && readiness(tr).pct >= 100) {
    tr.ready100 = true; save(); celebrate(`${tr.ship || tr.name}: 100% ready — you're all set! 🎉`); }
}
function celebrate(msg) {
  buzz(); toast(msg);
  if (CD_RM()) return;
  const box = document.createElement("div"); box.className = "confetti"; box.setAttribute("aria-hidden", "true");
  const C = ["#5eead4", "#fcd34d", "#fb7185", "#818cf8", "#4ade80", "#fb923c"];
  box.innerHTML = Array.from({ length: 48 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${C[i % C.length]};animation-delay:${(Math.random() * .5).toFixed(2)}s;animation-duration:${(1.8 + Math.random() * 1.2).toFixed(2)}s;transform:rotate(${Math.round(Math.random() * 360)}deg)"></i>`).join("");
  document.body.appendChild(box); setTimeout(() => box.remove(), 3500);
}
// Tap the countdown: the readiness checklist in a sheet.
function showReady() {
  const tr = curTrip(); if (!tr) return;
  let el = document.getElementById("readySheet");
  if (!el) { el = document.createElement("div"); el.id = "readySheet"; el.className = "sheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Checklist"); document.body.appendChild(el); }
  const R = readiness(tr), sd = tr.start ? daysUntil(tr.start) : null;
  el.innerHTML = `<div class="sheet-body"><div class="grab"></div>
    <div class="sheet-head"><h2>${esc(tr.ship || tr.name)} · ${R.pct}% ready</h2><button class="icon-btn" data-readyclose="1" aria-label="Close">✕</button></div>
    <div class="cd-bar big"><i style="width:${R.pct}%"></i></div>
    <p class="fine" style="margin-top:6px">${sd > 0 ? `${sd} day${sd === 1 ? "" : "s"} to go · ` : ""}Stage: ${esc(R.phase)}</p>
    ${R.next ? `<div class="today-line">➡️ <b>Next:</b> ${esc(R.next.action)}</div>` : `<div class="today-line">✅ Nothing needs you right now.</div>`}
    ${R.items.map(i => `<div class="row ready-row"><span class="grow">${i.score >= 1 ? "✅" : i.now ? "⚠️" : "⏳"} ${esc(i.label)}</span>
      <span class="sub">${i.score >= 1 ? "done" : i.score > 0 ? Math.round(i.score * 100) + "%" : i.now ? "now" : "later"}</span></div>`).join("")}
    <p class="fine" style="margin-top:6px">⚠️ = matters now · ⏳ = later — ${APP_NAME} brings it up when it's time.</p>
    <button class="btn" data-readygo="1" style="width:100%;margin-top:10px">Open my trip</button></div>`;
  el.classList.remove("hidden");
}

// ------------------------------------------------------------ hub family card
// v0.50 (Scott 10/4: "we can also advertise the hub family" / "in app"). OUR
// apps only, quiet: one card at the END of the home screen (hide or move it
// like any card) + the same list in ⚙ → Hub family. No pop-ups, nothing from
// anyone else - "No ads. Ever." stays true. A new hub = one line in HUBS.
const HUBS = [
  { id: "dayhub", name: "Day Hub", icon: "☀️", what: "Your whole day on one screen — schedule, weather, to-dos, bills.", url: BASE_URL },
  { id: "cruisehub", name: "Cruise Hub", icon: "🚢", what: "Countdown, payments, port days and all-aboard alarms.", url: CRUISE_URL },
  { id: "triphub", name: "Trip Hub", icon: "✈️", what: "Flights, hotels and road trips.", url: TRIP_URL },   // v1.23: listed 10/11 (Trip Hub Pass on sale) - no longer COMING SOON
  { id: "homehub", name: "Home Hub", icon: "🏡", what: "Every room, outdoor space and system — items, tasks, notes.", url: HOMEHUB_URL },   // v1.33: listed 10/14 (Scott: "complete home hubs") - no longer COMING SOON
  { id: "autohub", name: "Auto Hub", icon: "🚗", what: "Your cars — maintenance, repairs, insurance and what they're worth.", url: AUTOHUB_URL },   // v1.34 COMING SOON; v1.38 listed 10/14 (Scott: "yes do 1-5")
  { id: "moneyhub", name: "Money Hub", icon: "💰", what: "Bills, budget, debt payoff and what's left after payday.", url: MONEYHUB_URL },   // v1.42 COMING SOON; open since v1.49 (Scott 10/17 "go")
  { id: "seniorhub", name: "Senior Hub", icon: "🧓", what: "Big buttons and big words, one thing at a time: your plans, your people, your bills, your mail read to you, and a scam check.", url: SENIORHUB_URL },   // app #14
  { id: "granthub", name: "Grant Hub", icon: "🌿", what: "Find federal grants for your small business, see which rules you meet, and keep every deadline, task and paper in one place.", url: GRANTHUB_URL },   // app #15
  { id: "legacyhub", name: "Legacy Hub", icon: "🌳", what: "Your family tree, life story, memories, records and final wishes, organized for the people you love and kept on your phone.", url: LEGACYHUB_URL },
  { id: "toolhub", name: "Tool Hub", icon: "🔧", what: "Every tool, every location: your tool inventory, storage spots, project kits, service and lending, kept on your phone.", url: TOOLHUB_URL },
  { id: "savingshub", name: "Savings Hub", icon: "🏷️", what: "Compare what stores charge, keep coupons, lists, bills and goals in one place, and see what you really saved.", url: SAVINGSHUB_URL },
  { id: "emergencyhub", name: "Emergency Hub", icon: "🚨", what: "Your household's emergency plan in one place: a checklist, who to reach, meeting places and supplies. An organizer, not an emergency service.", url: EMERGENCYHUB_URL },
  { id: "repairhub", name: "Repair Hub", icon: "🔧", what: "Diagnose problems, organize repairs, and keep parts, manuals, maintenance and costs for everything you own in one place.", url: REPAIRHUB_URL },
  { id: "hubuniverse", name: "Hub Universe", icon: "🌌", what: "Every Hub app on your phone in one place - what needs you across all of them.", url: UNIVERSE_URL },   // v1.52
  { id: "healthhub", name: "Health Hub", icon: "❤️", what: "Meds, appointments, blood pressure, sleep, water and steps - your wellness command center.", url: HEALTHHUB_URL },   // v1.53
  { id: "familyhub", name: "Family Hub", icon: "👨‍👩‍👧", what: "The family calendar, messages, chores, lists, photos and the family tree - on everyone's phone.", url: FAMILYHUB_URL },   // v1.59 app #9 (published with this release)
  { id: "pethub", name: "Pet Hub", icon: "🐾", what: "Every pet's care and life story - birthdays and ages, daily care, the vet, shots, memories and a pet passport.", url: PETHUB_URL },
  { id: "jobhub", name: "Job Hub", icon: "💼", what: "Your next job, found - today's openings matched to you with the reasons, a resume studio, your application pipeline and interview reminders.", url: JOBHUB_URL },   // v1.66 app #12 (Scott 11/17)
  { id: "collectionhub", name: "Collection Hub", icon: "🪙", what: "Collect it, track it, value it - coins, comics, cards, games, toys, watches, jewelry, vinyl and antiques, with Snap & Value, value tracking and insurance reports.", url: COLLECTIONHUB_URL },   // v1.79 app #13 (Scott 11/27)
  { id: "cookinghub", name: "Cooking Hub", icon: "🍳", what: "What's for dinner, sorted - recipes with a step-by-step Cook Along, your pantry, the week's meals and grocery list, and your family's own cookbook.", url: COOKINGHUB_URL },   // v1.64 app #11 (Scott 11/15)   // v1.61 app #10 (Scott 11/13 "Pet Hub")
];
function hubRows() {
  const sd = sibData();
  return HUBS.filter(h => h.id !== APP_ID).map(h => `<div class="row"><span class="ci">${h.icon}</span><div class="grow"><b>${h.name}</b>${h.soon ? ` <span class="tag">COMING SOON</span>` : ""}
      ${h.id === SIB.id && sd && sd.src === "phone" ? ` <span class="tag">ON THIS PHONE ✓</span>` : ""}<span class="sub">${h.what}</span></div>
      ${h.soon ? "" : `<a class="btn sm ghost" href="${esc(hubHref(h.url))}" data-famopen="1">Open</a>`}</div>`).join("") + appSendSlot();
}
// v1.78 SEND AN APP (Scott 11/24: "all apps at bottom of app list need to be able to forward app install to anyone but sending them to app
// on whop"; switch APP_SEND): the last row of the list. appsend.js (loaded at the end of ui.js) fills it: pick any Marvel Corp app, Send =
// its Whop page (its own page when it has none). In the Google Play app (STORE_MODE) always the app's own page - no Whop link there.
function appSendSlot() { return switchOn("APP_SEND") ? `<div data-appsend="${APP_ID}"${STORE_MODE ? ' data-store="1"' : ""}></div>` : ""; }
CARDS.family = { icon: "🌐", title: "Hub family",
  body: () => hubRows() + `<p class="fine" style="margin-top:6px">Made by Marvel Corp. They work together${STORE_MODE ? "" : " — one Pro unlocks the family"}. No ads, ever.</p>` };   // v1.57 Play app: no Pro wording

// v0.51 Cruise Hub's second weather: where the cruise is (app.js cruiseWxDays).
function cruiseWxBlock() {
  if (!TRAVEL) return "";
  const tr = curTrip(); if (!tr || !tr.start || daysUntil(tr.end || tr.start) < 0) return "";
  ensurePortWx(tr);
  const sd = daysUntil(tr.start), hn = hurricaneNote(tr);
  const days = cruiseWxDays(tr);
  const cr = isCruise(tr);                                                    // v0.97: a regular trip = where you're going
  const head = cr ? `<div class="wx-where">🚢 Where your cruise is${tr.ship ? ` — ${esc(tr.ship)}` : ""}</div>` : `<div class="wx-where">✈️ Where you're going${tr.port ? ` — ${esc(placeName(tr.port))}` : ""}</div>`;
  if (sd > 15) return `<div class="cruise-wx">${head}<div class="today-line">${cr ? (tr.port ? `⚓ ${esc(tr.port)} on sail day` : "⚓ Sail day") : (tr.port ? `📍 ${esc(tr.port)}` : "📍 Your trip")}: the forecast shows up about a week before you ${cr ? "sail" : "go"}, or up to 16 days before outside the US.</div>
    ${!tr.port ? `<div class="fine">${cr ? "Add your departure port (Edit trip) and your port days (🗺️ Ports) to see their weather." : "Add where you're going (Edit trip) to see its weather."}</div>` : ""}${hn ? `<div class="wx-alert">${hn}</div>` : ""}</div>`;
  const rows = days.map(x => { const w = PORTWX[`${x.name}|${x.day}`], when = x.day === today() ? "Today" : x.day === addDays(today(), 1) ? "Tomorrow" : `${dayName(x.day)} ${prettyDate(x.day)}`;
    const tag = x.kind === "sail" ? (cr ? "boarding" : "arrive") : "port day";
    const wx = !w || w.loading ? `<span class="sub">loading…</span>` : w.later ? `<span class="sub">the forecast shows up about a week before</span>` : w.none ? `<span class="sub">no forecast for this place</span>`
      : `<span class="sub">${wmo(w.code)[0]} ${Math.round(w.hi)}°/${Math.round(w.lo)}°${w.rain >= 20 ? ` · rain ${w.rain}%` : ""}${w.uv != null ? ` · UV ${Math.round(w.uv)}` : ""}${w.gust != null ? ` · gusts ${Math.round(w.gust)} mph` : ""}</span>`;
    const al = cruiseWxAlerts(w, x.kind);
    return `<div class="cwx-day"><div><b>${when} · ${esc(x.name)}</b> <span class="tag">${tag}</span>${x.pt && x.pt.allAboard ? ` <span class="tag">all aboard ${hm(x.pt.allAboard)}</span>` : ""}</div>${wx}
      ${al.length ? `<div class="wx-alerts">${al.map(a => `<div class="wx-alert">${a.icon} ${esc(a.text)}</div>`).join("")}</div>` : x.kind && w && !w.loading && !w.none ? `<div class="sub">✅ Nothing to watch for.</div>` : ""}</div>`; }).join("");
  const none = !days.length ? `<div class="today-line">${!cr ? `📍 ${sd > 0 ? "Add where you're going (Edit trip) to see its weather." : "Enjoy the trip!"}` : `🌊 ${sd > 0 ? "Add your departure port and port days to see their weather." : "At sea — the next port day shows here once its forecast is out."}`}</div>` : "";
  return `<div class="cruise-wx">${head}${rows}${none}${hn ? `<div class="wx-alert">${hn}</div>` : ""}</div>`;
}
// The first cruise-area alert for today or tomorrow, for a hero chip.
function cruiseWxChip() {
  const tr = TRAVEL ? curTrip() : null; if (!tr) return "";
  for (const x of cruiseWxDays(tr)) {
    if (x.day > addDays(today(), 1)) break;
    const a = cruiseWxAlerts(PORTWX[`${x.name}|${x.day}`], x.kind)[0];
    if (a) return `<button class="chip warn" data-cwx="1">${a.icon} ${esc(placeName(x.name))} ${x.day === today() ? "today" : "tomorrow"}: ${esc(a.text.split(" — ")[0])}</button>`;
  }
  return "";
}

// v0.55 packing extras: suggestions from the trip's forecast + excursions, and a bag filter.
function packExtrasHtml(tr) {
  const sug = packSuggest(tr), L = (tr.lists && tr.lists.packing) || [], view = S.bagView || "all";
  const count = k => L.filter(i => bagOf(i) === k).length;
  return (sug.length ? `<div class="sugbox"><div class="day-label">✨ Suggested for your trip</div>` + sug.map(x => `<div class="row"><span class="grow">${esc(x.text)}<span class="sub">${esc(x.why)} · ${bagLabel(x.bag)}</span></span>
      <button class="btn sm" data-sugadd="${tr.id}:${esc(x.key)}">＋ Add</button><button class="x" data-sugno="${tr.id}:${esc(x.key)}" aria-label="Not needed">✕</button></div>`).join("") + `</div>` : "") +
    `<div class="tabs bagtabs">${[["all", "All"], ...BAGS].map(([k, l]) => `<button class="tab ${k === view ? "on" : ""}" data-bagview="${k}">${l}${k !== "all" ? `<small>${count(k)}</small>` : ""}</button>`).join("")}</div>`;
}

const MINI = {
  trips:      [() => !TRAVEL && !curTrip() && !hubTripGroups().length, 'data-qa="trip"', "Plan a trip"],
  top3:       [() => !TOP3_BUSY && !(S.top3.day === today() && S.top3.items.length), 'data-top3="pick"', "Pick my top 3"],
  payday:     [() => !S.payday.freq, "open", "Set up payday"],
  budget:     [() => !budget().income, 'data-qa="pay"', "Set income"],
  todos:      [() => !S.todos.some(todoShown), 'data-qa="todo"', "Add a to-do"],
  notes:      [() => !S.notes.length, "open", "Jot down a note"],
  future:     [() => !S.future.length, 'data-qa="future"', "Note to future me"],
  packages:   [() => !openReturns().length && !S.packages.some(p => !p.delivered || (p.deliveredDay || "") >= addDays(today(), -3)), 'data-qa="package"', "Add a package"],
  bills:      [() => !upcomingBills().length, 'data-qa="bill"', "Add a bill"],
  people:     [() => !S.people.length && !(S.gcal.dates || []).length, 'data-qa="person"', "Add a birthday or date"],
  countdowns: [() => !liveCountdowns().length, 'data-qa="countdown"', "Add a countdown"],
  lists:      [() => !S.lists.some(l => l.items.length), "open", "Add to a list"],
  routines:   [() => !S.routines.length, "open", "Add a routine"],
  home:       [() => !S.upkeep.some(x => x.area === "home"), "open", "Add home upkeep"],
  auto:       [() => !S.upkeep.some(x => x.area === "auto") && !(typeof hcAutoRows === "function" && hcAutoRows()), "open", "Add car upkeep"],   // v1.58.10 Auto Hub's rows open the card
  loads:      [() => !S.loads.some(x => x.day === today()), 'data-qa="loads"', "Add a load"],
  jobs:       [() => !S.jobs.some(x => x.day === today()), 'data-qa="jobs"', "Add a job"],
};
const MINI_OPEN = new Set();
const isMini = k => MINI[k] && !MINI_OPEN.has(k) && MINI[k][0]();
function miniHtml(k) {
  const c = CARDS[k], [, act, label] = MINI[k];
  return `<section class="card mini" data-card="${k}"><button class="mini-add" ${act === "open" ? `data-miniopen="${k}"` : act}>
    <span class="ci">${c.icon}</span><span class="grow">＋ ${label}</span></button>
    <button class="mini-info" data-miniopen="${k}" aria-label="About ${esc(c.title)}">ⓘ</button></section>`;
}

// v1.65 THE LOCK (Scott 11/15: "do we have programing on all apps to shut off and just show clickable link or payment windiow?" ->
// "All paid apps"): a paid Hub whose free time is over and isn't bought shows ONLY this screen - the price, the buy link, "I already
// bought it" (the ⚙ unlock box) and "Save a copy of my info" (the backup file). Nothing is deleted; buying opens everything again.
// The pause checks already leave out the Play app (Google's billing rule) and the owner's own phone.
function hubLockHtml() {
  if (MODE === "family" && typeof fhPaused === "function" && fhPaused() && typeof fhLockHtml === "function") return fhLockHtml();
  if (MODE === "cooking" && typeof ckPaused === "function" && ckPaused() && typeof ckLockHtml === "function") return ckLockHtml();
  if (MODE === "job" && typeof jhPaused === "function" && jhPaused() && typeof jhLockHtml === "function") return jhLockHtml();   // v1.66.2
  if (MODE === "collection" && typeof clPaused === "function" && clPaused() && typeof clLockHtml === "function") return clLockHtml();   // v1.79
  return "";
}
// v2.33 a new Hub's lock (the same rule): its name, its price, its buy link, then the usual foot. render() shows it in place of the Hub's own pages.
function npLockHtml() {
  const h = npHub();
  return `<section class="hub-lock np-lock" aria-label="${esc(h.name)} - your free month has ended"><div class="hl-art">${h.icon || "⭐"}</div>
    <h2>Keep ${esc(h.name)} working for you</h2><p>Your free month has ended. ${esc(h.name)} is ${esc(h.say)}${h.once ? "" : ", cancel any time"}.</p>
    <a class="hl-buy" href="${esc(h.url)}" target="_blank" rel="noopener">Get ${esc(h.name)} - ${esc(h.price)}</a>${hubLockFoot()}</section>`;
}
// The line a new Hub shows on its home while the free month runs (each Hub places it: `${typeof npTrialHtml === "function" ? npTrialHtml() : ""}`).
function npTrialHtml() {
  if (typeof npSells !== "function" || !npSells()) return ""; const T = npTrial(); if (T.paid || !T.left) return ""; const h = npHub();
  return `<div class="np-trialbar" role="note"><span class="grow"><b>Free for ${T.left} more day${T.left === 1 ? "" : "s"}</b> <small>Then ${esc(h.price)}${h.once ? ", paid once" : ", cancel any time"}.</small></span><button type="button" class="np-have" data-open="sheet">Already bought it?</button></div>`;
}
const hubLockFoot = () => `<button class="hl-link" data-open="sheet">I already bought it - enter my email</button>
  <button class="hl-link" data-data="export">Save a copy of my info</button>
  <p class="hl-fine">Everything you added is safe on this phone. It all opens again the moment you unlock.</p>`;

function render() {
  hxLoad();                                                                    // v1.79 the paid Hubs' ✨ page helpers (once)
  const t = today();
  if (!VIEW || (VIEW < addDays(t, -60))) VIEW = t;
  // Left open past midnight: a schedule that was on "today" moves to the new
  // today instead of reading "Yesterday" until the app is reopened.
  if (LAST_DAY && LAST_DAY !== t && VIEW === LAST_DAY) VIEW = t;
  LAST_DAY = t;
  const NPL = typeof npPaused === "function" && npPaused();                    // v2.33 a new Hub whose free month is over: its lock screen, in place of its own pages
  document.body.classList.toggle("np-locked", NPL);
  if (!NPL) { document.body.classList.remove("hub-locked"); const c = document.getElementById("cards"); if (c && c.querySelector(".np-lock")) c.innerHTML = ""; }   // unlocked: the lock goes
  if (NPL && MODE === "senior" && typeof snLook === "function") snLook();   // Senior Hub's lock in its own colors and big sizes
  if (NPL) { document.body.classList.add("hub-locked"); document.getElementById("cards").innerHTML = npLockHtml(); mbSlot(); paintUpd(); aiPaint(); return; }
  if (MODE === "savings" && typeof svRender === "function") { svRender(); mbLoad(); paintUpd(); aiPaint(); return; }   // Savings Hub draws its own pages (savings.js, savingspages.js)
  if (MODE === "senior" && typeof snRender === "function") { snRender(); mbLoad(); paintUpd(); aiPaint(); return; }   // Senior Hub draws its own page (senior.js); nothing else of this screen is used
  if (MODE === "grant" && typeof ghRender === "function") { ghRender(); mbLoad(); paintUpd(); aiPaint(); return; }      // Grant Hub draws its own pages (grant.js, grantpages.js)
  if (MODE === "legacy" && typeof lgRender === "function") { lgRender(); mbLoad(); paintUpd(); aiPaint(); return; }     // Legacy Hub draws its own pages (legacy.js, legacypages.js)
  if (MODE === "tool" && typeof tkRender === "function") { tkRender(); mbLoad(); paintUpd(); aiPaint(); return; }       // Tool Hub draws its own pages (tool.js, toolpages.js)
  if (MODE === "emergency" && typeof emRender === "function") { emRender(); mbLoad(); paintUpd(); aiPaint(); return; }   // Emergency Hub draws its own pages (emergency.js, emergencypages.js)
  if (MODE === "repair" && typeof rpRender === "function") { rpRender(); mbLoad(); paintUpd(); aiPaint(); return; }     // Repair Hub draws its own pages (repair.js, repairpages.js)
  paintHero();
  const LOCK = hubLockHtml();                                                 // v1.65 the lock screen, and nothing else
  document.body.classList.toggle("hub-locked", !!LOCK);
  if (LOCK) { document.getElementById("cards").innerHTML = LOCK; mbSlot(); paintUpd(); aiPaint(); tipMaybe(); return; }
  const hr = new Date().getHours();
  let order = cardOrder().filter(k => !S.hidden.includes(k) && !(k === "tomorrow" && hr < 15) && !(k === "reset" && hr < 18) && !(k === "errands" && !errandStops().length) && !(k === "inbox" && !S.mail.on && !S.mail.found.length));
  // Smart jumps only until the user arranges the screen (Scott 10/2: "order the
  // sections how anyone would like") - after that their order always wins.
  if (!S.order && hr >= 17 && order.includes("tomorrow")) order = ["tomorrow", ...order.filter(k => k !== "tomorrow")];
  if (!S.order && hr >= 18 && order.includes("reset")) order = ["reset", ...order.filter(k => k !== "reset")];
  if (!S.order && S.mail.found.length && order.includes("inbox")) order = ["inbox", ...order.filter(k => k !== "inbox")];   // waiting on you = on top
  const cardHtml = k => {
    const c = CARDS[k]; const col = S.collapsed.includes(k) && !MINI_OPEN.has(k);
    const tag = PACKS[S.pack].cards.includes(k) ? ` <span class="tag">${PACKS[S.pack].label}</span>` : "";
    if (!can(k)) return `<section class="card" data-card="${k}"><h3><span class="ci">${c.icon}</span>${c.title} <span class="tag">${STORE_MODE ? "🔒" : "PRO"}</span></h3>
      <div class="body"><div class="empty">${STORE_MODE ? esc(storeLock(c.title)) : `Part of ${proName()}. No ads, ever — Pro just does more.`}</div></div></section>`;
    if (isMini(k)) return miniHtml(k);
    return `<section class="card ${col ? "collapsed" : ""}" data-card="${k}">
      <h3 data-collapse="${k}"><span class="ci">${c.icon}</span>${c.title}${tag}<span class="meta">${c.meta ? c.meta() : ""}</span><span class="chev">⌄</span></h3>
      <div class="body">${c.body()}${c.add ? `<button class="add-link" data-qa="${c.add[0]}">＋ ${c.add[1]}</button>` : ""}</div></section>`;
  };
  const cards = order.map(cardHtml).join("");
  futureDue();
  if (typeof paintTabs === "function") paintTabs();
  if (typeof shellOn === "function" && shellOn()) {                         // v0.58 the 5-tab shell (shell.js)
    document.getElementById("cards").innerHTML = (TAB === "home" ? futureBanner() + homeNews() + dpCardHtml() : "") + shellHtml(cardHtml) + dpCtxHtml(dpShellPage());   // 12/22 the printables (features.js): the card on Home, one line on a page one fits
    verFoot(); mbSlot(); aiPaint(); tick(); tipMaybe(); return;                                   // v2.09 the Marvel Bar; v1.74 Tiny Tipster re-checks Home (tipster.js)
  }
  document.getElementById("cards").innerHTML = futureBanner() + homeNews() + dpCardHtml() + sheetNote() + (MODE === "home" ? (typeof homeSet === "function" && homeSet() ? homeDashHtml() : welcomeHtml()) : MODE === "auto" ? (typeof autoSet === "function" && autoSet() ? autoDashHtml() : welcomeHtml()) : MODE === "money" ? (typeof mhSet === "function" && mhSet() ? mhDashHtml() : welcomeHtml()) : MODE === "universe" ? (typeof uniHomeHtml === "function" ? uniHomeHtml() : "") : MODE === "health" ? (typeof hhSet === "function" && hhSet() ? hhDashHtml() : welcomeHtml()) : MODE === "family" ? (typeof fhSet === "function" && fhSet() ? fhDashHtml() : welcomeHtml()) : MODE === "pet" ? (typeof ptSet === "function" && ptSet() ? ptDashHtml() : welcomeHtml()) : MODE === "job" ? (typeof jhSet === "function" && jhSet() ? jhDashHtml() : welcomeHtml()) : MODE === "collection" ? (typeof clSet === "function" && clSet() ? clDashHtml() : welcomeHtml()) : MODE === "cooking" ? (typeof ckSet === "function" && ckSet() ? ckDashHtml() : welcomeHtml()) : !S.city && !S.name ? welcomeHtml() : dayHubHomeHtml(order)) + cards +
    (MODE === "universe" || MODE === "health" || MODE === "family" || MODE === "pet" || MODE === "cooking" || MODE === "job" || MODE === "collection" ? "" : `<button class="add-link arrange-link" data-arrange="1">↕ Arrange my screen</button>`);
  verFoot(); mbSlot(); aiPaint(); tick(); tipMaybe();                                             // v2.09 the Marvel Bar; v1.74 Tiny Tipster re-checks Home (tipster.js)
}

// Home itself, in whichever look: not another tab, and not a page or a full screen opened from Home. (Tiny Tipster's rule; the last line of Home uses it too.)
function onHomePage() {
  if (typeof shellOn === "function" && shellOn() && TAB !== "home") return false;
  if (MODE === "money" && typeof MT_TAB !== "undefined" && MT_TAB !== "home") return false;
  if (MODE === "health" && typeof HW_TAB !== "undefined" && HW_TAB !== "home") return false;
  if ((typeof PT_OPEN !== "undefined" && PT_OPEN) || (typeof CK_OPEN !== "undefined" && CK_OPEN) || (typeof JH_OPEN !== "undefined" && JH_OPEN) || (typeof HH_OPEN !== "undefined" && HH_OPEN)
    || (typeof MH_OPEN !== "undefined" && MH_OPEN) || (typeof FH_OPEN !== "undefined" && FH_OPEN) || (typeof UNI_OPEN !== "undefined" && UNI_OPEN)) return false;
  if ((typeof DT_SCREEN !== "undefined" && DT_SCREEN) || (typeof CT_SCREEN !== "undefined" && CT_SCREEN) || (typeof TT_SCREEN !== "undefined" && TT_SCREEN)   // a new look's full screen,
    || (typeof HT_SCREEN !== "undefined" && HT_SCREEN) || (MODE === "auto" && typeof AT !== "undefined" && AT && (AT.page || AT.car))) return false;          // opened from Home
  return true;
}

// v2.26 THE LAST LINE OF HOME (Scott 11/20: "every app should at very bottom with update vol number say how many downloads"): the version and the
// download count, under everything else on Home, in every Hub and every look. Not on a first-run page. downloads.js draws it again when the number is in.
function verFoot() {
  const c = document.getElementById("cards"); let el = document.getElementById("verFoot"); if (!c) return;
  const on = switchOn("DOWNLOAD_COUNT") && !document.body.classList.contains("hub-locked") && onHomePage() && !c.querySelector(HUB_HELLO);
  if (!on) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement("p"); el.id = "verFoot"; }
  const h = verSay() + (verWhen() ? `<small>${verWhen()}</small>` : ""); if (el._html !== h) { el.innerHTML = h; el._html = h; }
  if (c.lastElementChild !== el) c.appendChild(el);
}

function tick() {
  paintUpd();                                                          // v1.58.15 the Update bar: shown, placed, or gone
  const c = document.getElementById("clockNow");
  if (!c) return;
  const s = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const m = s.match(/^(.*?)\s*([AaPp]\.?\s?[Mm]\.?)$/);
  c.innerHTML = m ? `${m[1]}<small>${m[2].toUpperCase()}</small>` : s;
}

// v0.45: "What am I forgetting?" opens its own sheet (it used to borrow the + Add sheet).
function showForget() {
  let el = document.getElementById("forgetSheet");
  if (!el) { el = document.createElement("div"); el.id = "forgetSheet"; el.className = "sheet"; el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", "What am I forgetting?"); document.body.appendChild(el); }
  el.innerHTML = `<div class="sheet-body"><div class="grab"></div>
    <div class="sheet-head"><h2>${MODE === "trip" ? "🧳" : "🛳️"} What am I forgetting?</h2><button class="icon-btn" data-forgetclose="1" aria-label="Close">✕</button></div>
    <div class="qa-form">${forgetHtml()}<button class="btn" data-forgetclose="1">Got it</button></div></div>`;
  el.classList.remove("hidden");
}

// ---------------------------------------------------------- toast + undo
let TOAST_ACT = null;
function toast(msg, undoable, extra) {
  const el = document.getElementById("toast"); toast.n = (toast.n || 0) + 1; toast.say = undoable || extra ? "" : msg;
  TOAST_ACT = extra ? extra.act : null;
  el.innerHTML = `<span>${esc(msg)}</span>${extra ? `<button data-tact="1">${esc(extra.label)}</button>` : ""}${undoable ? `<button data-undo="1">Undo</button>` : ""}`;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.classList.remove("show"); UNDO = null; UNDO_PICS = []; }, (undoable ? 5000 : 2200) * (MODE === "senior" ? 2 : 1));   // Senior Hub: twice as long to read it
}
// Snapshot the whole state before anything destructive; Undo puts it back.
const snap = () => { UNDO = JSON.stringify(S); UNDO_PICS = []; };
// 12/16 UNDO EVERYWHERE (Scott's master list 4.8: "Undo the last action"). Taking anything off, in any Hub, shows Undo for 5 seconds. One place does it for every
// remove button (data-…del, …remove, …clear): it keeps how things were before the tap, and if the tap took something away it puts Undo on the message. A first tap
// that only asks "sure?" changes nothing, so it shows nothing. A picture really is deleted at once; a copy stays in memory while the Undo button shows, and Undo
// puts it back (undoPic, used by every Hub's own picture delete). Not here: a phone taken off sharing and anything on a server, which Undo can't bring back.
let UNDO_PICS = [], UNDO_TAP = null;
const UNDO_WORD = /(del|delitem|dellist|delset|remove|rmspace|armcar|rdrop|rmove|clear|mhbudgetoff|mhsuboff|fhmannoff)$/, UNDO_NOT = new Set(["fhsrm", "ckrvdrop", "gdisc"]);
function undoKey(el) { for (let i = 0; el && el.dataset && i < 5; i++, el = el.parentElement) { const k = Object.keys(el.dataset).find(x => UNDO_WORD.test(x === "bxact" ? el.dataset.bxact : x) && !UNDO_NOT.has(x)); if (k) return k; } return ""; }
function undoPic(idb, id, whole, after) {                                   // delete one picture; whole = the store keeps { id, data } and not just the picture
  const u = UNDO_TAP;
  return idb("readwrite", s => { if (u) { const g = s.get(id); g.onsuccess = () => { const x = g.result; if (x !== undefined) u.pics.push(() => idb("readwrite", t => whole ? t.put(x) : t.put(x, id)).then(() => after && after())); }; } return s.delete(id); });
}
if (typeof window !== "undefined") window.addEventListener("click", e => {
  if (!undoKey(e.target)) return;
  const u = UNDO_TAP = { was: JSON.stringify(S), n: toast.n || 0, undo: UNDO, pics: [] };
  setTimeout(() => {
    if (UNDO_TAP === u) UNDO_TAP = null;
    const now = JSON.stringify(S), said = (toast.n || 0) > u.n; if (now === u.was) return;
    if (UNDO && UNDO !== u.undo) { UNDO_PICS = u.pics; return; }               // this button already offers its own Undo
    if (said ? !toast.say : now.length >= u.was.length) return;                // it said something with its own button, or nothing went away
    UNDO = u.was; UNDO_PICS = u.pics; toast(said ? toast.say : "Removed", true);
  }, 0);
}, true);
function undoShow() {                                                        // the page that is open shows it again
  const on = (open, show) => { try { if (open()) show(); } catch (e) { /* not in this Hub */ } };
  on(() => FH_OPEN, () => showFh()); on(() => MH_OPEN, () => showMh()); on(() => HH_OPEN, () => showHh()); on(() => PT_OPEN, () => showPt()); on(() => JH_OPEN, () => showJh()); on(() => CL_OPEN, () => showCl()); on(() => CK_OPEN, () => showCk());
  on(() => AUTO_OPEN && carById(AUTO_OPEN), () => showCar(AUTO_OPEN, AUTO_TAB)); on(() => HOME_OPEN && spaceById(HOME_OPEN), () => showSpace(HOME_OPEN, HOME_TAB)); on(() => document.body.classList.contains("bx-on"), () => bxDraw());
}
async function undoNow() {
  if (!UNDO) return; const pics = UNDO_PICS; S = JSON.parse(UNDO); UNDO = null; UNDO_PICS = [];
  if (pics.length) await Promise.all(pics.map(f => f().catch(() => {})));
  save(); render(); if (!document.getElementById("sheet").classList.contains("hidden")) drawSettings(); undoShow(); toast("Restored ✓");
}

// ------------------------------------------------------------ quick add
// ------------------------------------------------------------- AI helper
// Scott 10/2 ("go with A"): Claude through a tiny relay in Scott's own Google
// account (relay/Code.gs, a Google Apps Script web app). The relay holds the
// API key + a passphrase; this phone only knows the passphrase, typed once in
// ⚙ and kept on THIS phone (never in the backup, never in the code). The relay
// runs only three fixed jobs - dump / ask / top3 - on the cheapest model with a
// daily cap. If it is off or down, everything falls back to the free on-phone way.
const AI_URL = "https://script.google.com/macros/s/AKfycbyVbxOCPR7v8UNTVufOWKOKBpI19-NcWEXMVzjP86iKraxenseHpWL95W9sB_Rr6DXo/exec";
const AI_KEY = "dayhub.aipass";
const aiPass = () => { try { return localStorage.getItem(AI_KEY) || ""; } catch (e) { return ""; } };
// v0.40: the owner's passphrase works exactly as before; with AI_PUBLIC on, a
// Pro phone sends its Whop email (+ phone id) instead and the relay gives each
// buyer their own cap.
// v0.53: in Cruise Hub a Day Hub Pro unlock on the same phone counts (proViaDayHub) - send that buyer.
// v1.23: a Cruise Hub Pass / Trip Hub Pass on its own never gets the AI - the relay only answers Day Hub Pro.
// v1.79 (Scott 11/27 "Yes, include AI", "should be a staple of what we do better"): every paid Hub plan includes the AI now (relay v25
// AI_OWN_PLAN) - no plan is "pass only" any more. Kept as a name so older callers read false.
const passOnly = () => false;
// v1.24 HUB AI CREDITS (AI_CREDITS switch): one email + questions-left on this phone, shared by every hub
// ("hub.aicredits", same storage for Day/Cruise/Trip Hub). The relay keeps the real count; this is the last answer.
const CREDIT_KEY = "hub.aicredits";
const creditsOn = () => switchOn("AI_CREDITS") && switchOn("AI_PUBLIC");
const readCredits = () => readPro(CREDIT_KEY);
const setCredits = c => { try { localStorage.setItem(CREDIT_KEY, JSON.stringify(c)); } catch (e) { /* private mode */ } };
const proAi = () => isPro() && !passOnly();
const proBuyer = () => (proGood(proState()) ? proState() : readPro(DAY_PRO_KEY)).buyer || proState().buyer || "";
const aiBuyer = () => (proAi() && proBuyer()) || (creditsOn() && readCredits().buyer) || "";
const aiByKey = () => !aiPass() && switchOn("AI_PUBLIC") && !!aiBuyer();
const aiOn = () => !!aiPass() || aiByKey();
async function aiCall(task, input, pass = aiPass(), extra = {}) {   // v1.40 extra: { image } for Auto Hub's scan / mech. v2.10 quiet: a pick nobody tapped for says nothing
  const { quiet, ...more } = extra, t = today(), body = { ...more, task, input, app: APP_ID, today: t, weekday: parseDay(t).toLocaleDateString("en-US", { weekday: "long" }) };   // v1.79 app: relay v24 checks Collection Hub's own plan for its AI (other apps unchanged)
  if (pass) body.pass = pass; else { body.buyer = aiBuyer(); body.device = deviceId(); }
  const r = await fetch(AI_URL, { method: "POST", body: JSON.stringify(body) });
  const j = await r.json();
  if (typeof j.credits_left === "number") setCredits({ ...readCredits(), left: j.credits_left, checked: Date.now() });
  if (j.error) { try { aiOut(j.error); } catch (e) { /* only the number */ } throw new Error(aiErr(j.error)); }
  if (task !== "ping" && typeof j.text === "string") try { aiNote(task, j, quiet); } catch (e) { console.warn("AI meter", e); }   // v2.10: the count is never in the way of the answer
  return j;
}
const aiJSON = text => { const m = String(text || "").match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : null; };
// v2.10 THE AI METER (Scott 12/12: "Yes, build it"): every AI answer says what it cost and what is left; this keeps the last word of it, and a short list of
// uses, so the buttons can say "1 credit · 81 left". The page itself is yourai.js, fetched the first time it is opened. Nothing new is sent anywhere.
// "hub.aimeter" (this phone, every Hub): { by: who it is about, d: the day pl is for, pl / pc: the plan's answers left / a day, cr / ct: credits left / bought, at: when the relay was asked (atc: from Collection Hub), low / lowc: told about 10 left }
// S.aiu (this Hub, in its backup): { log: the last 50 [time, job, credits], m: { "2026-12": { job: [answers, credits] } } }. Never a question, never an answer.
const AI_METER = "hub.aimeter", AI_LOG = 50;
function readMeter() { const m = readPro(AI_METER); return m && typeof m === "object" && !Array.isArray(m) ? m : {}; }
function writeMeter(m) { try { localStorage.setItem(AI_METER, JSON.stringify(m)); } catch (e) { /* private mode */ } }
const aiDay = () => { try { return new Date().toLocaleDateString("en-CA", { timeZone: "America/Chicago" }); } catch (e) { return today(); } };   // the relay counts a day by Central Time, wherever the phone is
const aiWho = () => aiPass() ? "own" : aiBuyer();
function aiLeft() {                                              // what the next answer is paid from, as far as this phone knows -> { kind: own | plan | credits | cl, n (null = not told yet), cap, more } or null (no AI here)
  if (!aiOn()) return null;
  if (aiPass()) return { kind: "own", n: null, cap: 0, more: 0 };
  const m = readMeter(), mine = m.by === aiBuyer(), c = readCredits(), num = v => typeof v === "number" && isFinite(v) ? Math.max(0, v) : null;
  const cr = c.buyer && c.buyer === aiBuyer() ? num(c.left) : mine ? num(m.cr) : null;
  if (MODE === "collection" && proAi() && typeof clCred === "function") { const x = clCred(); return { kind: "cl", n: x ? num(x.left) : null, cap: x ? num(x.total) || 0 : 0, more: 0 }; }
  if (!proAi()) return { kind: "credits", n: cr, cap: 0, more: 0 };
  const n = mine && m.d === aiDay() ? num(m.pl) : null;
  return n === 0 && cr ? { kind: "credits", n: cr, cap: 0, more: 0 } : { kind: "plan", n, cap: mine ? num(m.pc) || 0 : 0, more: cr || 0 };   // the plan's answers go first, credits after
}
function aiUse() {
  const U = S.aiu && typeof S.aiu === "object" && !Array.isArray(S.aiu) ? S.aiu : (S.aiu = {});
  U.log = (Array.isArray(U.log) ? U.log : []).filter(x => Array.isArray(x) && x.length > 1); if (!U.m || typeof U.m !== "object" || Array.isArray(U.m)) U.m = {};
  return U;
}
function aiNote(task, j, quiet) {                                // after a real answer only: an error uses nothing and counts as nothing
  const by = aiWho(), old = readMeter(), m = old.by === by ? old : { by }, cl = typeof j.cl_left === "number";
  const used = typeof j.used === "number" ? j.used : cl ? Number(j.cl_cost) || 1 : typeof j.credits_left === "number" ? 1 : 0;
  if (typeof j.plan_left === "number") { m.pl = j.plan_left; m.pc = Number(j.plan_cap) || m.pc || 0; m.d = aiDay(); }
  else if (used > 0 && !cl && typeof j.credits_left === "number" && proAi()) { m.pl = 0; m.d = aiDay(); }   // a credit paid, so the plan's answers are gone for today (another phone may have used them)
  if (typeof j.credits_left === "number") m.cr = j.credits_left;
  if (cl && typeof clCredSet === "function") clCredSet(j.cl_left, j.cl_total);
  const U = aiUse(), k = today().slice(0, 7), M = U.m[k] && typeof U.m[k] === "object" ? U.m[k] : (U.m[k] = {}), r = Array.isArray(M[task]) ? M[task] : (M[task] = [0, 0]);
  U.log.unshift([Date.now(), task, used]); U.log.length = Math.min(U.log.length, AI_LOG); r[0] = (Number(r[0]) || 0) + 1; r[1] = (Number(r[1]) || 0) + used;
  Object.keys(U.m).sort().reverse().slice(13).forEach(x => delete U.m[x]);   // a year of months
  writeMeter(m); saveLocal(); aiPaint();                         // saveLocal, not save: asking a question is no change to their things, so it starts no backup (an old phone would write over a newer one)
  const L = aiLeft(); if (!L || L.kind === "own" || quiet || aiKid()) return;
  if (!cl && used > 0 && typeof j.credits_left === "number") { L.kind = "credits"; L.n = j.credits_left; }   // a credit paid, whatever comes first here
  const left = L.n === null ? "" : `, ${L.n.toLocaleString()} left${L.kind === "cl" ? " this month" : ""}`;
  let say = used ? `Used ${used} credit${used === 1 ? "" : "s"}${left}` : L.kind === "plan" && L.n !== null ? `${L.n}${L.cap ? ` of ${L.cap}` : ""} AI answers left today` : "", low = false; const lk = L.kind === "cl" ? "lowc" : "low";        // Collection's monthly credits are told on their own
  if (used > 0 && L.kind !== "plan" && L.n !== null) { if (L.n > 10) { if (m[lk]) { delete m[lk]; writeMeter(m); } } else if (!m[lk]) { m[lk] = 1; writeMeter(m); low = true; say += `. Everything else in ${APP_NAME} works without them.`; } }
  if (say) aiSay(say, low);
}
// One quiet line at the top after an answer. Not a toast: it never wipes an Undo, and a tap on it opens Your AI.
function aiSay(text, long) {
  let el = document.getElementById("aiLine"); if (!el) { el = document.createElement("button"); el.type = "button"; el.id = "aiLine"; el.setAttribute("aria-live", "polite"); el.addEventListener("click", e => { e.stopPropagation(); el.classList.remove("on"); yaGo(); }); document.body.appendChild(el); }
  el.textContent = "✨ " + text; void el.offsetWidth; el.classList.add("on"); clearTimeout(aiSay.t); aiSay.t = setTimeout(() => el.classList.remove("on"), long ? 8000 : 3500);
}
// What a button costs is drawn by the stylesheet from one variable on <html>, so no page is redrawn and no Hub's own button changes.
function aiCostWords() {
  const L = aiLeft(); if (!L || L.kind === "own" || MODE === "collection" || aiKid()) return "";   // Collection Hub's own buttons already say their cost
  if (L.kind === "plan") return L.n === null ? (L.cap ? `${L.cap} a day` : "") : L.n ? `${L.n}${L.cap ? ` of ${L.cap}` : ""} left today` : "more tomorrow";
  return L.n === 0 ? "no credits left" : `1 credit${L.n === null ? "" : ` · ${L.n.toLocaleString()} left`}`;
}
const aiKid = () => MODE === "family" && typeof fhAdult === "function" && !fhAdult();   // a child or a guest: no pill, no counts, and nothing about buying
const aiPays = () => { const L = aiKid() ? null : aiLeft(); return L && L.kind === "credits" ? " (1 credit)" : ""; };
// The relay says there is none left: the number follows, so no button goes on saying "3 left". "or add Hub AI Credits" = it looked for credits too, and found none.
function aiOut(msg) {
  const day = /daily AI limit is used up/i.test(msg), none = /no AI questions left|or add Hub AI Credits/i.test(msg), by = aiWho(); if ((!day && !none) || by === "own" || !by) return;
  const old = readMeter(), m = old.by === by ? old : { by }, c = readCredits(); m.pl = 0; m.d = aiDay(); if (none) { m.cr = 0; if (c.buyer === by) setCredits({ ...c, left: 0, checked: Date.now() }); }
  writeMeter(m); aiPaint();
}
// The relay's own words are fine on the web. The Play app, and a child in Family Hub, get the same without a plan's name or anything to buy.
const aiErr = msg => { const s = String(msg || ""); return !STORE_MODE && !aiKid() ? s : /no AI questions left/i.test(s) ? "no AI answers left" : /daily AI limit is used up/i.test(s) ? "your daily AI limit is used up, try again tomorrow"
  : /isn't active for this phone/i.test(s) ? "the AI helper isn't on for this phone" : /isn't switched on yet/i.test(s) ? "the AI helper isn't switched on yet" : s; };
// Words from the relay worth showing as they are (Ask, the brain dump), or "" = say it couldn't be reached
const aiSaid = e => { const s = String(e && e.message || ""); return /daily AI limit|no AI (questions|answers|credits) left|resting right now|couldn't answer (several|that)|isn't (active|on) for this phone|confirm your email|daily limit reached/i.test(s) ? s.charAt(0).toUpperCase() + s.slice(1) : ""; };
function aiPaint() {
  const r = document.documentElement, t = aiCostWords(), L = aiLeft(); if (t) { r.dataset.aic = "1"; r.style.setProperty("--aic", JSON.stringify(t)); } else if (r.dataset.aic) { delete r.dataset.aic; r.style.removeProperty("--aic"); }
  const bar = document.querySelector("#mbBar .mb-pill"); if (!bar) return; let b = bar.querySelector(".mb-ai"); if (!L || aiKid()) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement("button"); b.type = "button"; b.className = "mb-ai"; b.dataset.mbopen = "ai"; bar.querySelector(".mb-mic").before(b); }
  const n = L.n !== null ? L.n.toLocaleString() : ""; if (b.dataset.n === n) return; b.dataset.n = n; b.textContent = "✨" + n; b.setAttribute("aria-label", n ? `Your AI, ${n} left` : "Your AI");
}
function aiUseSet(by, j) {                                       // the relay's answer to "what's left" (yourai.js asks when its page opens)
  const old = readMeter(), m = old.by === by ? old : { by }, n = k => typeof j[k] === "number" ? j[k] : undefined; m.at = Date.now(); if (MODE === "collection") m.atc = m.at;
  if (n("plan_left") !== undefined) { m.pl = j.plan_left; m.pc = n("plan_cap") || m.pc || 0; m.d = aiDay(); } if (n("credits_left") !== undefined) { m.cr = j.credits_left; m.ct = n("credits_total") || 0; }   // not told = what was known stays
  writeMeter(m); const c = readCredits(); if (c.buyer && c.buyer === by && m.cr !== undefined) setCredits({ ...c, left: m.cr, checked: Date.now() });
  if (n("cl_left") !== undefined && MODE === "collection" && typeof clCredSet === "function") clCredSet(j.cl_left, j.cl_total);
}
function yaGo() {                                                // open Your AI (its file comes the first time)
  if (window.__yourAi === true) { yaOpen(); return; } if (yaGo.busy) return; yaGo.busy = true;
  const s = document.createElement("script"); s.src = new URL("yourai.js?v=" + VERSION, BASE_URL).href; s.async = true;
  s.onload = () => { yaGo.busy = false; yaOpen(); }; s.onerror = () => { s.remove(); yaGo.busy = false; toast("That didn't open. Check your connection and tap again"); };
  document.head.appendChild(s);
}
const AITICK = 'style="flex:none;width:20px;height:20px;margin:0"';   // v2.20 the tick sits next to its words (a form field is full width)
function aiNotesHtml() {                                         // v1.30 (S10)
  return aiOn() ? `<label class="fine" style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" data-ainotes="1" ${AITICK} ${S.aiNotes === true ? "checked" : ""}>
    Let the AI read my notes (off = your notes, codes and passwords are never sent)</label>` : "";
}
// v2.20 (Scott 12/15): the AI helper gets their Google events only with this tick. Shown where they can matter: the AI helper box and Ask, once the events show in this Hub.
function aiCalHtml() {
  if (!aiOn() || aiKid() || !S.gcal.connected || !S.gcal.read) return "";
  return `<label class="fine" style="display:flex;gap:8px;align-items:center;margin-top:8px"><input type="checkbox" data-aical="1" ${AITICK} ${S.aiCal === true ? "checked" : ""}>
    <span><b>Let the AI helper see my Google events</b><br>Their titles, times and places, from yesterday to two weeks ahead, for its answers and suggestions. Off = never sent.</span></label>`;
}
// v1.79: which plan the AI came with on this phone - this Hub's own plan, or Day Hub Pro (which unlocks every Hub)
const aiPlanName = () => { const p = proState(); return proGood(p) && p.product === APP_ID ? proName() : PLAN.NAME; };
function drawAiBox(msg) {
  const g = document.getElementById("aiBox"); if (!g) return;
  if (aiKid() && !aiOn()) { g.innerHTML = `<h3>🤖 AI helper</h3><p class="fine" style="margin-top:0">A grown-up can turn this on.</p>`; return; }
  g.innerHTML = `<h3>🤖 AI helper</h3>${aiKid() ? "" : `<button type="button" class="btn sm ghost" data-ya="1" style="margin:0 0 8px">✨ Your AI: ${aiOn() ? "what's left, what it can do" : "what it can do here"}</button>`}` + creditsHtml() + (aiByKey() && !proAi() ? "" : aiByKey()
    ? `<div class="leg"><span>✅ ${STORE_MODE || aiKid() ? "On for this phone" : `Included with ${aiPlanName()}`} — Brain dump, 💡 Ask and 🎯 Top 3 use AI${msg ? ` · ${esc(msg)}` : ""}</span></div>
       <div class="foot-actions"><button class="btn sm" data-ai="test">Test it</button></div>`
    : aiOn()
    ? `<div class="leg"><span>✅ On — Brain dump, 💡 Ask and 🎯 Top 3 use AI${msg ? ` · ${esc(msg)}` : ""}</span></div>
       <div class="foot-actions"><button class="btn sm" data-ai="test">Test it</button><button class="btn sm ghost" data-ai="off">Turn off</button></div>`
    : (switchOn("PRO_GATE") && switchOn("AI_PUBLIC") ? `<p class="fine" style="margin-top:0">${STORE_MODE ? `Unlocked it already? Enter your email in the box above.` : `<b>Included with ${proName()}</b> — unlock it in ${proName()} above.`} Have your own relay passphrase? Use it here instead.</p>` : "") +
      `<p class="fine" style="margin-top:0">Smarter sorting for 🧠 Brain dump (more coming). Uses your own Claude helper — set up once:</p>
       <ol class="steps"><li>Type the passphrase you saved as <b>PASS</b> in your Hub AI relay.</li><li>Tap <b>Turn on</b>.</li></ol>
       <form class="inline-add" data-aipass="1"><input name="pass" type="password" placeholder="Passphrase" autocomplete="off" required><button class="btn sm">Turn on</button></form>
       ${msg ? `<p class="fine" style="margin-top:6px">⚠️ ${esc(msg)}</p>` : ""}`) + aiNotesHtml() + `<div id="aiCalBox">${aiCalHtml()}</div>`;
}

// v1.24 Hub AI Credits block (top of the AI helper box) - pay as you go, any hub, on its own data.
let CRED_MSG = "";
function creditsHtml() {
  if (!creditsOn() || aiPass() || aiKid()) return "";
  const c = readCredits(), packs = PLAN.AI_PACKS.map(p => `${p.n} questions ${p.price}`).join(" · ");
  if (STORE_MODE && !c.buyer) return "";                           // v1.50 Play Store app: no packs for sale here
  const buy = STORE_MODE ? "" : PLAN.AI_PACKS.filter(p => p.url).map(p => `<a class="btn sm" href="${esc(p.url)}" target="_blank" rel="noopener">${p.n} for ${p.price}</a>`).join("");
  const msg = CRED_MSG ? `<p class="fine" style="margin-top:6px">${esc(CRED_MSG)}</p>` : "";
  if (c.buyer) return `<div class="leg"><span>🎟️ ${PLAN.AI_CREDITS_NAME} · <b>${typeof c.left === "number" ? c.left : "?"}</b> questions left · ${esc(c.buyer)}</span></div>
      ${proAi() ? `<p class="fine" style="margin-top:4px">${STORE_MODE ? "Your daily questions" : `Your ${PLAN.NAME} questions each day`} come first; credits only after.</p>` : ""}
      <div class="foot-actions">${buy}<button class="btn sm ghost" data-aicred="check">Check now</button><button class="btn sm ghost" data-aicred="remove">Remove</button></div>${msg}${codeHtml("credits")}`;
  return `<p class="fine" style="margin-top:0"><b>${PLAN.AI_CREDITS_NAME}</b> — ask ${APP_NAME} anything about your own ${TRAVEL ? TW : "day"}, sort a brain dump, pick today's top 3. Pay as you go: ${packs}. Works in every Hub app; credits never expire.</p>
      ${buy ? `<div class="foot-actions">${buy}</div>` : `<p class="fine">Coming soon.</p>`}
      <form class="inline-add" data-aicredform="1"><input name="key" type="text" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="Email you used on Whop" autocomplete="email" required><button class="btn sm">Add credits</button></form>${msg}${codeHtml("credits")}`;
}
function checkCredits(buyer) {
  CRED_MSG = "Checking…"; drawAiBox();
  fetch(AI_URL, { method: "POST", body: JSON.stringify({ task: "credits", buyer, device: deviceId() }) }).then(r => r.json()).then(j => {
    if (j.error) throw new Error(j.error);
    if (j.status === "needs code") { CRED_MSG = ""; askCode(buyer, "credits"); return; }       // v1.27
    if (j.left > 0 || j.total > 0) { setCredits({ buyer, left: j.left, checked: Date.now() }); CRED_MSG = ""; toast(`🎟️ ${j.left} AI questions ready`); }
    else CRED_MSG = `No ${PLAN.AI_CREDITS_NAME} found for that — use the email you bought with on Whop.`;
    drawAiBox(); render();
  }).catch(e => { CRED_MSG = "Couldn't reach the check — try again in a minute. (" + e.message + ")"; drawAiBox(); });
}

// v1.27 (store audit S2): knowing a buyer's email is no longer enough. A NEW phone confirms the purchase email
// with a 6-digit code the relay emails to it (the relay's EMAIL_CODES switch). Phones unlocked before keep working.
let CODE = null;                                                // {buyer, for: "pro" | "credits", msg}
function codeHtml(forWhat) {
  if (!CODE || CODE.for !== forWhat) return "";
  return `<div class="codebox"><p class="fine" style="margin-top:6px">${esc(CODE.msg)}</p>
    <form class="inline-add" data-codeform="1"><input name="code" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="one-time-code" placeholder="6-digit code" aria-label="6-digit code from the email" required><button class="btn sm">Confirm</button></form>
    <div class="foot-actions"><button class="btn sm ghost" data-code="resend">Send a new code</button><button class="btn sm ghost" data-code="cancel">Use a different email</button></div></div>`;
}
const relayPost = async body => (await fetch(AI_URL, { method: "POST", body: JSON.stringify(body) })).json();
function redrawCode() { drawProBox(); drawAiBox(); }
function askCode(buyer, forWhat) {
  CODE = { buyer, for: forWhat, msg: "Sending a code…" }; redrawCode();
  relayPost({ task: "code", buyer, device: deviceId() }).then(j => {
    if (!CODE) return;
    CODE.msg = j.error ? `⚠️ ${j.error}` : `One more step for this phone: if ${buyer} is the email you bought with, we just emailed it a 6-digit code (check spam too). Enter it below — it works for 15 minutes.`;
    redrawCode();
  }).catch(e => { if (CODE) { CODE.msg = "Couldn't send the code — try again in a minute. (" + e.message + ")"; redrawCode(); } });
}
function confirmEmailCode(code) {
  const c = CODE; if (!c) return;
  c.msg = "Checking the code…"; redrawCode();
  relayPost({ task: "confirm", buyer: c.buyer, device: deviceId(), code }).then(j => {
    if (!j.ok) { c.msg = "That code didn't work — use the newest email, or tap Send a new code."; redrawCode(); return; }
    CODE = null; redrawCode();
    if (c.for === "credits") checkCredits(c.buyer); else unlockPro(c.buyer);
  }).catch(e => { c.msg = "Couldn't check the code — try again. (" + e.message + ")"; redrawCode(); });
}

// ------------------------------------------------------------- brain dump
// Scott 10/2 ("cont" -> Brain Dump, the free version): say or type everything
// on your mind in one go - "need tires next month, call Dan Tuesday, buy
// toothpaste, vacation idea for December" - and Day Hub splits it, sorts each
// piece into a to-do, a reminder (with its day/time), a shopping item or an
// idea, and SHOWS the result to approve. Nothing is added until "Add all".
// Rules on the phone, no AI and no cost; an AI sorter can replace dumpParse later.
const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const SHOP_WORDS = /\b(milk|eggs?|bread|butter|cheese|coffee|tea|toothpaste|toothbrush|paper towels?|toilet paper|tp|soap|shampoo|conditioner|deodorant|detergent|dish soap|dog food|cat food|bananas?|apples?|chicken|beef|steak|rice|pasta|sugar|flour|batteries|trash bags|foil|cereal|juice|water|creamer|lettuce|tomatoes|onions|potatoes|bacon|sausage|yogurt|chips|razors?)\b/i;
const DUMP_KINDS = { todo: "✅ To-do", event: "⏰ Reminder", item: "🛒 Shopping", note: "💡 Idea / note", future: "🔮 Future me" };
let DUMP = [], RECOG = null;

function dumpSplit(text) {
  const parts = String(text || "").replace(/\b(and then|oh and|also|plus)\b/gi, ",")
    .split(/[\n,;]+|\.(?=\s|$)/).map(x => x.trim()).filter(x => /[a-z]/i.test(x));
  // A piece that is only a when ("Tuesday", "at 3") belongs to the one before it.
  const out = [];
  parts.forEach(x => { const w = dumpWhen(x);
    if (out.length && !w.rest.replace(/\b(on|at|by|for|this|next|the)\b/gi, "").trim() && (w.day || w.time)) out[out.length - 1] += " " + x;
    else out.push(x); });
  return out;
}
// Finds the day / time / repeat in a piece; returns them plus the text left over.
function dumpWhen(text, now = new Date()) {
  let r = " " + String(text) + " ", day = null, time = null, rep = null;
  const t0 = ymd(now), cut = re => { const m = r.match(re); if (m) r = r.replace(m[0], " "); return m; };
  const nextDow = (dow, skipToday) => { const d = new Date(now); let n = (dow - d.getDay() + 7) % 7; if (n === 0 && skipToday) n = 7; d.setDate(d.getDate() + n); return ymd(d); };
  let m;
  if ((m = cut(/\bevery\s*(day|morning|night|evening)\b|\b(daily|nightly)\b/i))) rep = "daily";
  else if ((m = cut(/\bevery\s*weekday\b|\bweekdays\b/i))) rep = "weekdays";
  else if ((m = cut(/\bevery\s*(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i))) { rep = "weekly"; day = nextDow(WEEKDAYS.indexOf(m[1].toLowerCase()), false); }
  else if ((m = cut(/\b(every\s*week|weekly)\b/i))) rep = "weekly";
  else if ((m = cut(/\b(every\s*month|monthly)\b/i))) rep = "monthly";
  else if ((m = cut(/\b(every\s*year|yearly|annually)\b/i))) rep = "yearly";
  if (!day) {
    if ((m = cut(/\bday after tomorrow\b/i))) day = addDays(t0, 2);
    else if ((m = cut(/\b(today|this morning|this afternoon)\b/i))) day = t0;
    else if ((m = cut(/\btonight\b/i))) { day = t0; time = "19:00"; }
    else if ((m = cut(/\btomorrow( morning| afternoon| night| evening)?\b/i))) { day = addDays(t0, 1); if (m[1]) time = { morning: "09:00", afternoon: "14:00", evening: "18:00", night: "19:00" }[m[1].trim().toLowerCase()]; }
    else if ((m = cut(/\bin\s+(a|an|one|two|three|four|five|six|\d+)\s+(day|days|week|weeks|month|months)\b/i))) {
      const n = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 }[m[1].toLowerCase()] || Number(m[1]);
      const u = m[2].toLowerCase(); const d = parseDay(t0);
      if (u.startsWith("day")) d.setDate(d.getDate() + n); else if (u.startsWith("week")) d.setDate(d.getDate() + 7 * n); else d.setMonth(d.getMonth() + n);
      day = ymd(d);
    }
    else if ((m = cut(/\bnext\s+week\b/i))) day = nextDow(1, true);
    else if ((m = cut(/\bnext\s+month\b/i))) day = ymd(new Date(now.getFullYear(), now.getMonth() + 1, 1));
    else if ((m = cut(/\b(this\s+)?weekend\b/i))) day = nextDow(6, false);
    else if ((m = cut(/\b(next\s+|this\s+|on\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday|sun|mon|tues?|wed|thu|thurs|fri|sat)\b/i))) {
      const k = m[2].toLowerCase().slice(0, 3), dow = WEEKDAYS.findIndex(w => w.startsWith(k));
      day = nextDow(dow, true); if (m[1] && /next/i.test(m[1]) && daysUntil(day) < 7) day = addDays(day, 7);
    }
    else if ((m = cut(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b/i))) {
      let d = new Date(now.getFullYear(), MONTHS.indexOf(m[1].slice(0, 3).toLowerCase()), Number(m[2]));
      if (ymd(d) < t0) d = new Date(now.getFullYear() + 1, d.getMonth(), d.getDate()); day = ymd(d);
    }
    else if ((m = cut(/\b(\d{1,2})\/(\d{1,2})\b/))) {
      if (Number(m[1]) <= 12) { let d = new Date(now.getFullYear(), m[1] - 1, Number(m[2])); if (ymd(d) < t0) d.setFullYear(d.getFullYear() + 1); day = ymd(d); }
    }
    else if ((m = cut(/\b(?:on\s+)?the\s+(\d{1,2})(?:st|nd|rd|th)\b/i))) {
      let d = new Date(now.getFullYear(), now.getMonth(), Number(m[1])); if (ymd(d) < t0) d = new Date(now.getFullYear(), now.getMonth() + 1, Number(m[1])); day = ymd(d);
    }
  }
  if ((m = cut(/\b(?:at|@|by)?\s*(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)(?=\W)/i))) {
    let h = Number(m[1]) % 12; if (/p/i.test(m[3])) h += 12; time = `${pad(h)}:${m[2] || "00"}`;
  } else if ((m = cut(/\b(?:at|@)\s*(\d{1,2})(?::(\d{2}))?\b/i))) {
    let h = Number(m[1]); if (h >= 1 && h <= 7) h += 12; if (h < 24) time = `${pad(h)}:${m[2] || "00"}`;
  } else if ((m = cut(/\b(?:at\s+)?noon\b/i))) time = "12:00";
  // "morning / afternoon / evening" are times only next to a day or after "in the / this";
  // "night" only after "in the / at" ("trash night" is a name, not 7 PM).
  else if (!time && (m = cut(day ? /\b(?:in the\s+|this\s+)?(morning|afternoon|evening)\b|\b(?:in the|at)\s+(night)\b/i
                                 : /\b(?:in the|this)\s+(morning|afternoon|evening)\b|\b(?:in the|at)\s+(night)\b/i)))
    time = { morning: "09:00", afternoon: "14:00", evening: "18:00", night: "19:00" }[(m[1] || m[2]).toLowerCase()];
  return { day, time, rep, rest: r.replace(/\s+/g, " ").trim() };
}
const dumpClean = s => {
  let x = String(s).replace(/^(please\s+)?(remind me to|remind me|remember to|don'?t forget to|dont forget|i need to|i have to|need to|have to|gotta|got to|i should|i want to|i gotta)\s+/i, "")
    .replace(/\s+\b(on|at|by|for|this|next|the|in)\s*$/i, "").replace(/^\b(to)\s+/i, "").replace(/\s+/g, " ").trim();
  return x ? x[0].toUpperCase() + x.slice(1) : x;
};
// One piece -> { kind, title, day, time, rep }.
function dumpClassify(piece, now = new Date()) {
  const raw = piece.trim(), w = dumpWhen(raw, now), low = w.rest.toLowerCase();
  if (/\b(future me|note to self|remind future|next time\b.*\b(don'?t|do not|never|remember)|never again)\b/i.test(raw))
    return { kind: "future", title: raw.replace(/^(remind\s+)?(future me|note to self)[:,\s-]*/i, "").replace(/^\w/, c => c.toUpperCase()) };
  if (/\b(idea|ideas|someday|maybe|what if|think about|look into)\b/i.test(raw)) return { kind: "note", title: dumpClean(raw) };
  const shopVerb = /^(please\s+)?(i need to buy|need to buy|buy|get|grab|pick up|pickup|order|we need|need more|out of|restock)\s+/i;
  if (!w.time && !w.rep && (shopVerb.test(w.rest) && (SHOP_WORDS.test(low) || !w.day)) || (!w.day && !w.time && SHOP_WORDS.test(low) && low.split(" ").length <= 3)) {
    const item = w.rest.replace(shopVerb, "").replace(/^(some|more|a|an)\s+/i, "").trim();
    return { kind: "item", title: dumpClean(item || w.rest) };
  }
  if (w.day || w.time || w.rep) {
    let day = w.day, time = w.time;
    if (!day) day = time && time <= hhmm(now) && !w.rep ? addDays(ymd(now), 1) : ymd(now);   // a repeat starts today
    return { kind: "event", title: dumpClean(w.rest) || dumpClean(raw), day, time: time || "09:00", rep: w.rep || "none" };
  }
  return { kind: "todo", title: dumpClean(raw) };
}
const dumpParse = (text, now = new Date()) => dumpSplit(text).map(p => dumpClassify(p, now)).filter(x => x.title);
// A Hub with no Notes or Future me card keeps those as to-dos, where they can be seen and ticked (Day Hub has them all). A reminder stays one: it rings and shows up top.
const DUMP_CARD = { note: "notes", future: "future" };
// v1.73 Health Hub + Hub Universe (basics.js bxDumpKind): reminders and notes only - their Calendar and Notes show them.
const dumpKindHere = k => (typeof bxDumpKind === "function" && bxDumpKind(k)) || (QA_HUBS.includes(MODE) && DUMP_CARD[k] && !BASE.includes(DUMP_CARD[k]) ? "todo" : k);
function drawDump() {
  const out = document.getElementById("dumpOut"); if (!out) return;
  if (!DUMP.length) { out.innerHTML = ""; return; }
  const opt = (v, cur) => `<option value="${v}" ${v === cur ? "selected" : ""}>${DUMP_KINDS[v]}</option>`;
  out.innerHTML = `<div class="dump-h">Here's how I sorted it — change anything, then Add all</div>` + DUMP.map((x, i) => `<div class="dump-row">
      <div class="dump-line"><select data-dkind="${i}">${Object.keys(DUMP_KINDS).filter(k => dumpKindHere(k) === k).map(k => opt(k, dumpKindHere(x.kind))).join("")}</select>
        <button type="button" class="x" data-ddel="${i}" aria-label="Remove">✕</button></div>
      <input data-dtext="${i}" value="${esc(x.title)}" autocomplete="off">
      ${x.kind === "event" ? `<div class="two"><input type="date" data-dday="${i}" value="${esc(x.day || today())}"><input type="time" data-dtime="${i}" value="${esc(x.time || "09:00")}"></div>
        ${x.rep && x.rep !== "none" ? `<div class="sub">🔁 ${esc(REPEATS[x.rep] || x.rep)}</div>` : ""}` : ""}</div>`).join("");
  const b = document.querySelector("#qaForm > .btn:last-child"); if (b) b.textContent = `Add all (${DUMP.length})`;
}
async function dumpSort() {
  const ta = document.querySelector("#qaForm [name=dump]"); if (!ta) return;
  if (!ta.value.trim()) { toast("Say or type something first"); return; }
  let items = null;
  if (aiOn()) {
    const b = document.querySelector("[data-dumpsort]"); if (b) { b.disabled = true; b.textContent = "🤖 Sorting…"; }
    try {
      const j = aiJSON((await aiCall("dump", ta.value)).text), K = ["todo", "event", "item", "note"];
      items = (j && Array.isArray(j.items) ? j.items : []).filter(x => x && K.includes(x.kind) && String(x.title || "").trim()).map(x => ({
        kind: x.kind, title: String(x.title).trim().slice(0, 120),
        day: x.kind === "event" ? (/^\d{4}-\d{2}-\d{2}$/.test(x.day || "") ? x.day : today()) : null,
        time: x.kind === "event" ? (/^\d{1,2}:\d{2}$/.test(x.time || "") ? x.time.padStart(5, "0") : "09:00") : null,
        rep: x.kind === "event" && REPEATS[x.rep] ? x.rep : "none" }));
      if (!items.length) items = null;
    } catch (e) { toast(aiSaid(e) ? aiSaid(e) + ". Used the quick sorter" : "AI helper didn't answer — used the quick sorter"); }
    if (b) { b.disabled = false; b.textContent = "🧠 Sort it"; }
  }
  DUMP = items || dumpParse(ta.value).map(x => x.kind === "event" ? x : { ...x, day: null, time: null });
  if (!DUMP.length) { toast("Say or type something first"); return; }
  drawDump();
}
function dumpAdd() {
  const n = { todo: 0, event: 0, item: 0, note: 0, future: 0 }, L = S.lists.find(l => /grocer|shop/i.test(l.name)) || S.lists[0];
  DUMP.filter(x => (x.title || "").trim()).forEach(x => {
    const title = x.title.trim(), kind = dumpKindHere(x.kind); n[kind]++;
    if (kind === "todo") S.todos.push({ id: uid(), title, done: false, rep: "none", day: today() });
    else if (kind === "event") S.events.push({ id: uid(), day: x.day || today(), time: x.time || "09:00", title, where: "", rep: x.rep || "none" });
    else if (kind === "item") L.items.push({ id: uid(), text: title, done: false });
    else if (kind === "future") S.future.push({ id: uid(), created: new Date().toISOString(), seen: 0, text: title, words: futureWords(title), day: null });
    else S.notes.push({ id: uid(), text: title, pinned: false, updated: new Date().toISOString() });
  });
  DUMP = [];
  const said = [[n.todo, "to-do"], [n.event, "reminder"], [n.item, "shopping item"], [n.note, "idea"], [n.future, "future-me note"]].filter(([k]) => k).map(([k, w]) => `${k} ${w}${k === 1 ? "" : "s"}`).join(", ");
  return said;
}
function micToggle(btn) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast("Tap the 🎤 on your keyboard and talk"); return; }
  if (RECOG) { RECOG.stop(); return; }
  const ta = document.querySelector("#qaForm [name=dump]"), base = ta.value ? ta.value.replace(/\s*$/, ", ") : "";
  RECOG = new SR(); RECOG.lang = navigator.language || "en-US"; RECOG.interimResults = true; RECOG.continuous = true;
  let finals = "";
  RECOG.onresult = e => { let interim = "";
    for (let i = e.resultIndex; i < e.results.length; i++) { const tx = e.results[i][0].transcript;
      if (e.results[i].isFinal) finals += (finals ? ", " : "") + tx.trim(); else interim += tx; }
    ta.value = base + finals + (interim ? (finals ? ", " : "") + interim : ""); };
  RECOG.onend = () => { RECOG = null; btn.textContent = "🎤 Talk"; btn.classList.remove("on"); if (ta.value.trim()) dumpSort(); };
  RECOG.onerror = e => { if (e.error === "not-allowed") toast(`Allow the microphone for ${APP_NAME}, or use the 🎤 on your keyboard`); };
  RECOG.start(); btn.textContent = "⏹ Stop"; btn.classList.add("on");
}

function qaTypes() {
  { const bx = typeof bxQaTypes === "function" && bxQaTypes(); if (bx) return bx; }   // v1.73: Health Hub + Hub Universe get the brain dump only (basics.js)
  const t = [["dump", "🧠 Brain dump"], ["event", "📅 Event"], ["person", "🎂 Birthday / date"], ["upkeep", "🏠 Home / car"], ["routine", "🔁 Routine"], ["alarm", "⏰ Alarm"], ["return", "↩️ Return"], ["future", "🔮 Future me"], ["shift", "💼 Work shift"], ["todo", "✅ To-do"], ["spend", "💵 Spending"], ["item", "🛒 List item"], ["bill", "💳 Bill"], ["package", "📦 Package"], ["trip", MODE === "trip" ? "✈️ Trip" : "🚢 Trip"], ["countdown", "⏳ Countdown"], ["list", "📝 New list"]];
  if (S.pack === "trucker") t.splice(1, 0, ["loads", "🚚 Load"]);
  if (S.pack === "trades") t.splice(1, 0, ["jobs", "🔧 Job"]);
  if (!QA_HUBS.includes(MODE)) return t;
  // The full list is Day Hub's. Elsewhere an entry with no card to show it was simply lost: Spending went to a log only Day Hub reads, and a Package,
  // a Return or a Birthday had nowhere to be seen, ticked or removed. Each Hub offers what it has. Spending on a trip goes on the trip.
  const here = t.filter(([k]) => k === "dump" || BASE.includes(QA_CARD[k]) || (MODE === "money" && k === "bill"));
  if (TRAVEL && curTrip()) here.push(["tspend", "💵 Spending"]);
  return here;
}
const QA_HUBS = ["cruise", "trip", "home", "auto", "money"];
const QA_CARD = { event: "schedule", person: "people", upkeep: "home", routine: "routines", alarm: "schedule", return: "packages", future: "future", shift: "work", todo: "todos", spend: "budget",
  item: "lists", bill: "bills", package: "packages", trip: "trips", countdown: "countdowns", list: "lists" };
function qaFields(type) {
  const d = VIEW || today();
  const F = {
    dump: `<textarea name="dump" rows="4" placeholder="Say or type everything on your mind — e.g. need tires next month, call Dan Tuesday at 2, buy toothpaste, vacation idea for December"></textarea>
      <div class="foot-actions dump-acts"><button type="button" class="btn sm ghost" data-mic="1">🎤 Talk</button><button type="button" class="btn sm" data-dumpsort="1">🧠 Sort it</button></div>
      <div class="hint">Separate things with a comma or a pause. Nothing is added until you tap Add all.</div>
      <div id="dumpOut"></div>`,
    event: `<input name="title" placeholder="What's happening?" required autocomplete="off">
      <div class="two"><input name="date" type="date" value="${esc(d)}" required><input name="time" type="time" aria-label="Time (leave empty for all day)"></div>
      <input name="where" placeholder="Where (optional)" autocomplete="off">${repSelect(true)}
      <div class="hint">No set time? Leave it empty - it's an all-day plan.</div>`,
    todo: `<input name="title" placeholder="What needs doing?" required autocomplete="off">${repSelect(false)}
      <label class="field" style="margin:0">By (optional)<input name="due" type="date"></label>
      <div class="hint">Repeating to-dos come back unchecked on their days — meds, trash night, workouts. A "by" day is for one-off to-dos.</div>`,
    loads: `<input name="title" placeholder="Pickup / delivery (e.g. PU Little Rock)" required autocomplete="off">
      <div class="two"><input name="date" type="date" value="${esc(d)}" required><input name="time" type="time" required></div>`,
    jobs: `<input name="title" placeholder="Job + address" required autocomplete="off">
      <div class="two"><input name="date" type="date" value="${esc(d)}" required><input name="time" type="time" required></div>`,
    item: `<select name="list">${S.lists.map(l => `<option value="${l.id}" ${l.id === S.listSel ? "selected" : ""}>${esc(l.name)}</option>`).join("")}</select>
      <input name="text" placeholder="Add an item" required autocomplete="off"><div class="hint">Stays open so you can add a few in a row.</div>`,
    // v2.17 (Scott 12/13: "new due date is 18th"): ✏️ on a bill opens the same form, filled in
    bill: (() => { const b = S.bills.find(x => x.id === BILL_EDIT) || null, v = x => esc(String(x ?? ""));
      return `${b ? `<label class="field">Bill` : ""}<input name="title" placeholder="Bill name (e.g. Electric)" value="${v(b && b.name)}" required autocomplete="off">${b ? "</label>" : ""}
      <div class="two">${b ? `<label class="field">Amount $` : ""}<input name="amount" type="number" step="0.01" min="0" inputmode="decimal" placeholder="Amount $" value="${v(b && b.amount)}" required>${b ? "</label>" : ""}
      ${b ? `<label class="field">Due day of the month` : ""}<input name="day" type="number" min="1" max="31" inputmode="numeric" placeholder="Due day (1-31)" value="${v(b && b.day)}" required>${b ? "</label>" : ""}</div>
      <div class="hint">${b ? "The new day counts this month and every month after." : "Repeats every month. Tap Paid and it moves to next month."}</div>
      ${b ? `<div class="foot-actions"><button type="button" class="btn sm ghost" data-ics="bill:${esc(b.id)}">📲 Add to phone calendar</button><button type="button" class="btn sm ghost" data-billdel="${esc(b.id)}">Delete this bill</button></div>` : ""}`; })(),
    trip: (() => { const tr = S.trips.find(x => x.id === TRIP_EDIT) || {}; const v = k => esc(tr[k] ?? "");
      // v0.97 Trip Hub: a new trip there is a regular trip; cruise-only boxes are hidden (still sent, so nothing is lost).
      const tt = tr.type || (MODE === "trip" ? "trip" : "cruise"), co = `data-cruiseonly ${tt === "cruise" ? "" : "hidden"}`;
      return `<div class="two"><select name="ttype" onchange="this.form.querySelectorAll('[data-cruiseonly]').forEach(e => e.hidden = this.value !== 'cruise')">${MODE === "trip" && tt !== "cruise" ? "" : `<option value="cruise" ${tt !== "trip" ? "selected" : ""}>🚢 Cruise</option>`}<option value="trip" ${tt === "trip" ? "selected" : ""}>✈️ ${MODE === "trip" ? "Trip" : "Other trip"}</option></select>
        <input name="tname" placeholder="${MODE === "trip" ? "Name (e.g. Florida road trip)" : "Name (e.g. Caribbean cruise)"}" value="${v("name")}" required autocomplete="off"></div>
      <div class="two"><label class="field" style="margin:0">Leave<input name="start" type="date" value="${v("start")}" required></label>
        <label class="field" style="margin:0">Back<input name="end" type="date" value="${v("end")}"></label></div>
      <div class="two"><input name="line" ${MODE === "trip" && tt !== "cruise" ? "" : `list="lineList"`} placeholder="${MODE === "trip" && tt !== "cruise" ? "Airline (optional)" : "Cruise line / airline"}" value="${v("line")}" autocomplete="off"><input name="ship" placeholder="Ship (optional)" value="${v("ship")}" ${co}></div>
      <datalist id="lineList">${CRUISE_LINE_LIST.map(n => `<option value="${esc(n)}">`).join("")}</datalist>
      <div class="two"><input name="port" placeholder="${tt === "cruise" ? "Leaving from (port / city)" : "Going to (city)"}" value="${v("port")}"><input name="travelers" type="number" min="1" inputmode="numeric" placeholder="People" value="${v("travelers")}"></div>
      <div class="two"><input name="total" type="number" step="0.01" min="0" inputmode="decimal" placeholder="Total price $" value="${v("total")}">
        <label class="field" style="margin:0">Final payment due<input name="finalDue" type="date" value="${v("finalDue")}"></label></div>
      <div class="two" ${co}><input name="onboardBudget" type="number" step="0.01" min="0" inputmode="decimal" placeholder="Onboard budget $" value="${v("onboardBudget")}">
        <input name="credit" type="number" step="0.01" min="0" inputmode="decimal" placeholder="Onboard credit $" value="${v("credit")}"></div>
      <div class="two"><input name="booking" placeholder="Booking number" value="${v("booking")}" autocomplete="off"><input name="cabin" placeholder="Cabin (e.g. D-512)" value="${v("cabin")}" autocomplete="off" ${co}></div>
      <label class="field" style="margin:0">Travel insurance<select name="insurance">${["undecided", "bought", "declined"].map(o => `<option value="${o}" ${(tr.insurance || "undecided") === o ? "selected" : ""}>${{ undecided: "Not decided yet", bought: "Bought", declined: "Decided not to" }[o]}</option>`).join("")}</select></label>
      <input name="travel" placeholder="Getting there (drive / flight + hotel night before…)" value="${v("travel")}" autocomplete="off">
      <label class="field" style="margin:0" ${co}>Package<select name="pkg"><option value="">Custom package (add your own perks)</option>${linePkgs(tr.line).concat(tr.pkg && PACKAGES[tr.pkg] && !linePkgs(tr.line).includes(tr.pkg) ? [tr.pkg] : []).map(k => `<option value="${k}" ${tr.pkg === k ? "selected" : ""}>${esc(PACKAGES[k].name)}</option>`).join("")}</select></label>
      <div class="hint">${APP_NAME} never asks for passport or ID numbers — only whether they're ready.</div>
      <div class="hint">${TRIP_EDIT ? "Changing a trip keeps its payments, spending and lists." : "Packing, documents and before-you-go lists are filled in for you."}</div>
      ${TRIP_EDIT ? `<button type="button" class="btn sm ghost" data-tripremove="${TRIP_EDIT}">Delete this trip</button>` : ""}`; })(),
    tpay: `<input name="amt" type="number" step="0.01" min="0" inputmode="decimal" placeholder="Amount paid $" required>
      <div class="two"><input name="date" type="date" value="${today()}" required><input name="note" placeholder="Note (deposit, final…)" autocomplete="off"></div>`,
    tport: (() => { const tr = curTrip() || {}; const pt = (tr.ports || []).find(x => x.id === PORT_EDIT) || { day: PORT_DAY || tr.start };
      const v = k => esc(pt[k] ?? "");
      return `<input name="pname" placeholder="Port (e.g. Cozumel)" value="${v("name")}" required autocomplete="off">
      <input name="pday" type="date" value="${v("day")}" min="${esc(tr.start || "")}" max="${esc(tr.end || "")}" required>
      <div class="two"><label class="field" style="margin:0">Arrive<input name="arrive" type="time" value="${v("arrive")}"></label>
        <label class="field" style="margin:0"><b style="color:var(--orange)">All aboard</b><input name="allAboard" type="time" value="${v("allAboard")}"></label></div>
      <input name="excursion" placeholder="Excursion (or type none)" value="${v("excursion")}" autocomplete="off">
      <div class="two"><label class="field" style="margin:0">Meet at<input name="meet" type="time" value="${v("meet")}"></label>
        <input name="where" placeholder="Meeting point" value="${v("where")}" autocomplete="off"></div>
      <div class="two"><label class="field" style="margin:0">Walk to meeting point (min)<input name="walk" type="number" min="0" inputmode="numeric" value="${v("walk") || 15}"></label>
        <label class="field" style="margin:0">Ship clock<select name="shipOffset">${[[0, "Same as local"], [60, "Ship 1 hr AHEAD"], [-60, "Ship 1 hr BEHIND"]].map(([o, l]) => `<option value="${o}" ${Number(pt.shipOffset || 0) === o ? "selected" : ""}>${l}</option>`).join("")}</select></label></div>
      <label class="row" style="border:none"><input type="checkbox" name="indie" value="1" ${pt.indie ? "checked" : ""} style="width:20px;height:20px"> <span class="grow">Independent tour (not booked through the ship) — extra alarm 90 min before all aboard</span></label>
      <div class="two"><input name="agent" placeholder="Port agent phone (daily planner)" value="${v("agent")}" autocomplete="off" inputmode="tel"><input name="emergency" placeholder="Local emergency number" value="${v("emergency")}" autocomplete="off" inputmode="tel"></div>
      <div class="two"><input name="cash" placeholder="Cash to bring (e.g. $40)" value="${v("cash")}" autocomplete="off"><input name="currency" placeholder="Currency (e.g. USD ok)" value="${v("currency")}" autocomplete="off"></div>
      <div class="two"><input name="cards" placeholder="Cards (yes / cash better)" value="${v("cards")}" autocomplete="off"><input name="tipping" placeholder="Tipping custom" value="${v("tipping")}" autocomplete="off"></div>
      <div class="hint">All aboard is printed in your cruise app / daily planner — usually 30-60 min before the ship leaves. It's SHIP time, which can differ from your phone's local time.</div>`; })(),
    forget: forgetHtml(),
    tperk: `<input name="pname" placeholder="Perk (e.g. Onboard credit, Specialty dinners)" required autocomplete="off">
      <div class="two"><input name="ptotal" type="number" step="0.01" min="0" inputmode="decimal" placeholder="How many / how much" required>
      <select name="punit"><option value="times">times</option><option value="$">dollars</option></select></div>`,
    tperkset: (() => { const tr = curTrip() || {}; const x = (tr.perks || []).find(y => y.id === PERK_EDIT) || {};
      return `<div class="today-line"><b>${esc(x.name || "")}</b></div>
      <div class="two"><label class="field" style="margin:0">${x.unit === "$" ? "Credit $" : "Total"}<input name="ptotal" type="number" step="0.01" min="0" value="${esc(x.total || "")}" required></label>
      <label class="field" style="margin:0">${x.unit === "$" ? "Used $" : "Used"}<input name="pused" type="number" step="0.01" min="0" value="${esc(x.used || 0)}" required></label></div>`; })(),
    tspend: `<div class="two"><input name="amt" type="number" step="0.01" min="0" inputmode="decimal" placeholder="Amount $" required>
      <select name="cat">${ONBOARD_CATS.map(c => `<option>${c}</option>`).join("")}</select></div>
      <div class="two"><input name="date" type="date" value="${today()}" required><input name="note" placeholder="What (optional)" autocomplete="off"></div>`,
    package: `<input name="name" placeholder="What is it (e.g. New boots)" required autocomplete="off">
      <input name="num" placeholder="Tracking number" required autocomplete="off" autocapitalize="characters">
      <div class="two"><select name="carrier"><option value="auto">Carrier: figure it out</option>${Object.entries(CARRIERS).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join("")}</select>
      <input name="eta" type="date" min="${today()}" title="Expected delivery (optional)"></div>
      <div class="hint">Expected date is optional — add it and the delivery shows on your schedule.</div>`,
    person: (() => { const p = S.people.find(x => x.id === PERSON_EDIT) || { kind: "birthday", lead: 14 };
      const o = (v, l, cur) => `<option value="${v}" ${String(v) === String(cur) ? "selected" : ""}>${l}</option>`;
      const dv = p.md ? `${p.year || today().slice(0, 4)}-${p.md}` : "";
      return `<input name="name" placeholder="Whose? (e.g. Roxanne) or what date" value="${esc(p.name || "")}" required autocomplete="off">
      <div class="two"><select name="kind">${o("birthday", "🎂 Birthday", p.kind)}${o("anniversary", "💍 Anniversary", p.kind)}${o("other", "⭐ Other date", p.kind)}</select>
        <input name="date" type="date" value="${esc(dv)}" required></div>
      <label class="check"><input type="checkbox" name="noyear" ${p.md && !p.year ? "checked" : ""}> I don't know the year</label>
      <label class="field">Gift reminder<select name="lead">${o(0, "Off", p.lead)}${o(7, "1 week before", p.lead)}${o(14, "2 weeks before", p.lead)}${o(21, "3 weeks before", p.lead)}${o(28, "4 weeks before", p.lead)}</select></label>
      <input name="ideas" placeholder="Gift ideas, sizes, favorites (optional)" value="${esc(p.ideas || "")}" autocomplete="off">
      ${PERSON_EDIT ? `<button type="button" class="btn sm ghost" data-pdel="${PERSON_EDIT}">Delete this date</button>` : ""}`; })(),
    future: (() => { const f = S.future.find(x => x.id === FUTURE_EDIT) || { text: "", words: [], day: "" };
      return `<textarea name="text" rows="3" required placeholder="What should future you remember — and why? e.g. Next time we travel, don't book a 6 AM flight. We were wrecked all day.">${esc(f.text)}</textarea>
        <label class="field">Bring it back when I add something about… (words, comma between)<input name="words" value="${esc(f.words.join(", "))}" placeholder="leave blank — ${APP_NAME} picks the words" autocomplete="off"></label>
        <label class="field">…or on this day (optional)<input name="day" type="date" value="${esc(f.day || "")}"></label>
        ${FUTURE_EDIT ? `<button type="button" class="btn sm ghost" data-futdel="${FUTURE_EDIT}">Delete this note</button>` : ""}`; })(),
    return: `<input name="what" placeholder="What are you returning? (e.g. Boots — too small)" required autocomplete="off">
      <input name="store" placeholder="Store / site (Amazon, Target…)" autocomplete="off">
      <div class="two"><label class="field">Return by<input name="by" type="date" value="${addDays(today(), 30)}" required></label>
        <label class="field">Money back (optional)<input name="amount" type="number" min="0" step="0.01" placeholder="$"></label></div>
      <label class="field">How<select name="how">${Object.entries(RETURN_HOW).map(([k, v]) => `<option value="${k}">${v[0]} ${v[1]}</option>`).join("")}</select></label>
      <div class="hint">Most stores give 30 days from delivery — check the receipt or order page. ${APP_NAME} reminds you 3 days and 1 day before.</div>`,
    alarm: (() => { const a = S.alarms.find(x => x.id === ALARM_EDIT) || { time: "06:00", days: [1, 2, 3, 4, 5], label: "" };
      return `<label class="field">Alarm time<input name="time" type="time" value="${esc(a.time)}" required></label>
        <div class="field">Which days?<div class="dow">${DOW.map((n, i) => `<label><input type="checkbox" name="d${i}" ${a.days.includes(i) ? "checked" : ""}>${n}</label>`).join("")}</div></div>
        <input name="label" placeholder="Label (optional — Work, Gym…)" value="${esc(a.label || "")}" autocomplete="off">
        <div class="hint">Set the same alarm in your phone's Clock app — ${APP_NAME} ${MODE === "day" ? "shows it on your schedule and in the Nightly reset" : "keeps it in ⚙ Settings"}. No days ticked = just tomorrow.</div>
        ${ALARM_EDIT ? `<button type="button" class="btn sm ghost" data-aldel="${ALARM_EDIT}">Delete this alarm</button>` : ""}`; })(),
    routine: (() => { const r = S.routines.find(x => x.id === ROUTINE_EDIT) || { name: "", steps: [], days: [], time: "" };
      return `<input name="name" placeholder="Name (e.g. 🏋️ Gym day)" value="${esc(r.name)}" required autocomplete="off">
        <label class="field">Steps — one per line<textarea name="steps" rows="6" required placeholder="Fill water bottle&#10;Pack gym bag&#10;Workout video https://www.youtube.com/...">${esc(r.steps.map(rStepLine).join("\n"))}</textarea></label>
        <div class="hint">🎧 ▶ Want a podcast, video or song in your routine? Paste its link on a step's line — the step gets a button that opens it.</div>
        <div class="field">Which days? (for a reminder)<div class="dow">${DOW.map((n, i) => `<label><input type="checkbox" name="d${i}" ${r.days.includes(i) ? "checked" : ""}>${n}</label>`).join("")}</div></div>
        <label class="field">At<input name="time" type="time" value="${esc(r.time || "")}"></label>
        ${ROUTINE_EDIT ? `<button type="button" class="btn sm ghost" data-rdel="${ROUTINE_EDIT}">Delete this routine</button>` : ""}`; })(),
    upkeep: (() => { const x = S.upkeep.find(y => y.id === UPKEEP_EDIT) || (UPKEEP_PRESET ? { area: UPKEEP_PRESET[0], name: UPKEEP_PRESET[1][0], every: UPKEEP_PRESET[1][1], unit: UPKEEP_PRESET[1][2], auto: !!UPKEEP_PRESET[1][3] } : { area: "home", every: 3, unit: "months" });
      const o = (v, l, cur) => `<option value="${v}" ${String(v) === String(cur) ? "selected" : ""}>${l}</option>`;
      return `<div class="two"><select name="area">${o("home", "🏠 Home", x.area)}${o("auto", "🚗 Car", x.area)}</select>
          <input name="name" list="upList" placeholder="What? (e.g. HVAC filter)" value="${esc(x.name || "")}" required autocomplete="off"></div>
        <datalist id="upList">${[...UPKEEP_PRESETS.home, ...UPKEEP_PRESETS.auto].filter(upkeepPresetShown).map(([n]) => `<option value="${esc(n)}">`).join("")}</datalist>
        <div class="two"><label class="field">Every<input name="every" type="number" min="1" max="99" value="${esc(x.every || 1)}" required></label>
          <label class="field">&nbsp;<select name="unit">${["days", "weeks", "months", "years"].map(u => o(u, u, x.unit)).join("")}</select></label></div>
        <label class="field">${x.auto ? "Next pickup day" : "Next due (or leave blank and set Last done)"}<input name="next" type="date" value="${esc(x.next || (x.auto || !x.last ? (x.id ? upkeepNext(x) : "") : ""))}"></label>
        ${x.auto ? "" : `<label class="field">Last done<input name="last" type="date" value="${esc(x.last || "")}"></label>`}
        <label class="check"><input type="checkbox" name="auto" ${x.auto ? "checked" : ""}> Repeats on its own (like trash day) — no ✓ Done needed</label>
        ${UPKEEP_EDIT ? `<button type="button" class="btn sm ghost" data-updel="${UPKEEP_EDIT}">Delete</button>` : ""}`; })(),
    countdown: `<input name="title" placeholder="What are you counting down to?" required autocomplete="off">
      <input name="date" type="date" min="${today()}" required>`,
    list: `<input name="name" placeholder="List name (e.g. Hardware store)" required autocomplete="off">`,
    note: (() => { const n = S.notes.find(x => x.id === NOTE_EDIT) || {};
      return `<textarea name="text" rows="6" placeholder="Your note" required>${esc(n.text || "")}</textarea>`; })(),
    spend: `<input name="amt" type="number" step="0.01" min="0" inputmode="decimal" placeholder="Amount $" required>
      <input name="what" placeholder="What for (gas, groceries, eating out…)" autocomplete="off">
      <input name="date" type="date" value="${today()}" required>
      <div class="hint">Bills are already counted — log the day-to-day spending.</div>`,
    shift: `<input name="date" type="date" value="${esc(d)}" required>
      <div class="two"><label class="field" style="margin:0">Start<input name="start" type="time" required></label>
      <label class="field" style="margin:0">End<input name="end" type="time" required></label></div>
      <input name="brk" type="number" min="0" inputmode="numeric" placeholder="Unpaid break (minutes, optional)">`,
    pay: `<label class="field" style="margin:0">Paid by
        <select name="itype"><option value="hourly" ${S.money.type !== "salary" ? "selected" : ""}>The hour</option>
        <option value="salary" ${S.money.type === "salary" ? "selected" : ""}>Salary</option></select></label>
      <label class="field" style="margin:0">Hourly pay ($) — hourly only<input name="rate" type="number" step="0.01" min="0" inputmode="decimal" value="${esc(S.work.rate || "")}"></label>
      <label class="field" style="margin:0">Yearly salary ($) — salary only<input name="salary" type="number" step="1" min="0" inputmode="decimal" value="${esc(S.money.salary || "")}"></label>
      <label class="field" style="margin:0">Taken out for taxes (%)<input name="tax" type="number" step="0.5" min="0" max="60" inputmode="decimal" value="${esc(S.work.taxPct)}" required></label>
      <label class="field" style="margin:0">Overtime after (hours/week)<input name="ot" type="number" min="1" max="80" inputmode="numeric" value="${esc(S.work.otAfter)}" required></label>
      <label class="field" style="margin:0">Paid
        <select name="period"><option value="weekly" ${S.work.period !== "biweekly" ? "selected" : ""}>Every week</option>
        <option value="biweekly" ${S.work.period === "biweekly" ? "selected" : ""}>Every 2 weeks</option></select></label>
      <label class="field" style="margin:0">A pay period started on (for every 2 weeks)<input name="pstart" type="date" value="${esc(S.work.periodStart || weekStart(today()))}"></label>
      <div class="hint">Not sure of your tax %? 15–25% covers most people. Check one real paycheck: take-home ÷ gross.</div>`,
  };
  return (F[type] || F.todo) + `<button class="btn">${type === "forget" ? "Got it" : type === "pay" || type === "event" || (type === "trip" && TRIP_EDIT) || (type === "bill" && BILL_EDIT) ? "Save" : type === "dump" ? (DUMP.length ? `Add all (${DUMP.length})` : "Sort it") : "Add"}</button>`;
}
let NOTE_EDIT = null, ERASE_ARMED = 0;
const ERASE_WAIT = 60000;   // how long the "Erase now" box counts as asked (12/16: was 5 seconds, too short to save a copy first)
let TRIP_EDIT = null, PORT_EDIT = null, PORT_DAY = null, PERK_EDIT = null, BILL_EDIT = null;
function openQA(type, keepEdit) {
  if (!keepEdit) { TRIP_EDIT = null; BILL_EDIT = null; PERSON_EDIT = null; UPKEEP_EDIT = null; UPKEEP_PRESET = null; ROUTINE_EDIT = null; ALARM_EDIT = null; FUTURE_EDIT = null; }
  // Opened from ⚙ (✏️ an alarm, ＋ Add an alarm): close Settings first - it sat on top and hid the form.
  if (!document.getElementById("sheet").classList.contains("hidden")) closeSettings();
  QA_TYPE = type || QA_TYPE;
  if (QA_TYPE !== "dump") DUMP = [];
  if (RECOG) RECOG.stop();
  document.getElementById("qaTypes").innerHTML = qaTypes().map(([k, l]) => `<button class="${k === QA_TYPE ? "on" : ""}" data-qtype="${k}">${l}</button>`).join("");
  const one = QA_TYPE === "bill" && !!BILL_EDIT, h = document.querySelector("#qa .sheet-head h2");      // v2.17 changing one bill: no other kinds to tap
  document.getElementById("qaTypes").style.display = one ? "none" : ""; if (h) h.textContent = one ? "Change bill" : "Add";
  const f = document.getElementById("qaForm");
  f.innerHTML = qaFields(QA_TYPE);
  QA_DIRTY = false; qaSaveBtn();
  document.getElementById("qa").classList.remove("hidden");
  setTimeout(() => { const i = f.querySelector("input"); if (i) i.focus(); }, 60);
}
const closeQA = () => document.getElementById("qa").classList.add("hidden");
// v1.63.2 (Scott 11/15: "on day hub when you click you finishe event it doesnt safe and goway needs save button"): the form's own
// button sits at the very bottom of the sheet - under the phone's keyboard while typing - and a tap on the dim backdrop closed the
// sheet and lost what was typed. Now a Save button sits in the sheet's header, always in view (every Hub's Add sheet; it submits
// the same form, so the same checks run), and a tap outside keeps a form you've typed in (✕ still throws it away).
let QA_DIRTY = false;
function qaSaveBtn() {
  const head = document.querySelector("#qa .sheet-head"); if (!head) return;
  let b = document.getElementById("qaSave");
  if (!b) { b = document.createElement("button"); b.id = "qaSave"; b.type = "submit"; b.className = "btn sm qa-save"; b.setAttribute("form", "qaForm"); b.textContent = "Save";
    head.insertBefore(b, head.querySelector("[data-close]")); }
  b.hidden = QA_TYPE === "dump" || QA_TYPE === "forget";
}
// Keep an open sheet above the phone's keyboard: Chrome on Android lays the keyboard over the page, so a sheet pinned to the bottom
// of the screen had its last fields and its button under the keys. --kb = how much of the screen the keyboard covers.
if (typeof window !== "undefined" && window.visualViewport) {
  const kb = () => { const v = window.visualViewport, h = v.scale > (textSizeApply.scale || 1) * 1.01 ? 0 : Math.max(0, Math.round(window.innerHeight - v.height - v.offsetTop));   // pinch-zoom shrinks the view too: not a keyboard
    document.documentElement.style.setProperty("--kb", (h > 80 ? h : 0) + "px"); };   // under 80 px = the address bar moving, not a keyboard
  window.visualViewport.addEventListener("resize", kb); window.visualViewport.addEventListener("scroll", kb);
}

function submitQA(f) {
  const d = Object.fromEntries(new FormData(f));
  const ty = QA_TYPE;
  if (ty === "dump") {
    if (!DUMP.length) { dumpSort(); return; }                   // first tap sorts; nothing added yet
    const dumpText = DUMP.map(x => x.title).join(" "); snap(); const said = dumpAdd(); const hit = futureCheck(dumpText);
    save(); closeQA(); render(); buzz(); toast(`Added ${said} ✓${hit ? " — 🔮 see the note at the top" : ""}${typeof bxDumpWhere === "function" ? bxDumpWhere() : ""}`, true); return;
  }
  if (ty === "event") { S.events.push({ id: uid(), day: d.date, time: d.time, title: d.title.trim(), where: (d.where || "").trim(), rep: d.rep || "none" }); VIEW = d.date; }
  else if (ty === "shift") { S.work.shifts.push({ id: uid(), day: d.date, start: d.start, end: d.end, brk: Number(d.brk || 0) }); VIEW = d.date; }
  else if (ty === "pay") { S.work.rate = Number(d.rate || 0); S.work.taxPct = Number(d.tax); S.work.otAfter = Number(d.ot);
    S.money.type = d.itype || "hourly"; S.money.salary = Number(d.salary || 0);
    S.work.period = d.period || "weekly"; S.work.periodStart = d.pstart || null;
    save(); closeQA(); render(); toast("Pay saved ✓"); return; }
  else if (ty === "note") { const n = S.notes.find(x => x.id === NOTE_EDIT);
    if (n) { n.text = d.text.trim(); n.updated = new Date().toISOString(); } else S.notes.push({ id: uid(), text: d.text.trim(), pinned: false, updated: new Date().toISOString() });
    NOTE_EDIT = null; }
  else if (ty === "spend") S.money.spends.push({ id: uid(), day: d.date, amt: Number(d.amt), what: (d.what || "").trim() });
  else if (ty === "todo") {
    const t = { id: uid(), title: d.title.trim(), done: false, rep: d.rep || "none", day: today() };
    if (t.rep === "none" && /^\d{4}-\d{2}-\d{2}$/.test(d.due || "")) t.due = d.due;      // v1.99 the day it's needed by
    S.todos.push(t);
  }
  else if (ty === "loads" || ty === "jobs") { S[ty].push({ id: uid(), day: d.date, time: d.time, title: d.title.trim(), done: false }); VIEW = d.date; }
  else if (ty === "bill") {
    const day = Math.min(31, Math.max(1, Number(d.day))), now = new Date();
    // Added after this month's due day = treat this month as handled; before it = due this month.
    const paid = day < now.getDate() ? today().slice(0, 7) : prevMonthKey(), old = S.bills.find(x => x.id === BILL_EDIT);
    // v2.17 ✏️: the same bill, so a month that's paid stays paid and one that isn't still shows as due
    if (old) { snap(); Object.assign(old, { name: d.title.trim(), amount: Number(d.amount), day }); BILL_EDIT = null;
      save(); closeQA(); render(); buzz(); const due = nextDue(old); toast(`${old.name} saved ✓${due ? ` Next due ${prettyDate(due)}` : ""}`, true); return; }
    S.bills.push({ id: uid(), name: d.title.trim(), amount: Number(d.amount), day, paid });
  }
  else if (ty === "future") {
    const words = (d.words || "").split(",").map(w => w.trim().toLowerCase()).filter(w => w.length >= 3);
    const rec = { text: d.text.trim(), words: words.length ? words : futureWords(d.text), day: d.day || null };
    const old = S.future.find(x => x.id === FUTURE_EDIT);
    if (old) Object.assign(old, rec, { dayShown: rec.day !== old.day ? false : old.dayShown }); else S.future.push({ id: uid(), created: new Date().toISOString(), seen: 0, ...rec });
    FUTURE_EDIT = null;
    save(); closeQA(); render(); buzz(); toast(`🔮 Saved — comes back with: ${rec.words.join(", ") || "its date"}`); return;
  }
  else if (ty === "return") S.returns.push({ id: uid(), what: d.what.trim(), store: (d.store || "").trim(), by: d.by, how: d.how || "ship",
    amount: Number(d.amount) > 0 ? Number(d.amount) : null, done: false });
  else if (ty === "alarm") {
    const days = DOW.map((_, i) => d["d" + i] ? i : -1).filter(i => i >= 0);
    const rec = { time: d.time, days, label: (d.label || "").trim(), on: true, once: days.length ? null : addDays(today(), 1) };
    const old = S.alarms.find(x => x.id === ALARM_EDIT);
    if (old) Object.assign(old, rec); else S.alarms.push({ id: uid(), ...rec });
    ALARM_EDIT = null; if (!document.getElementById("sheet").classList.contains("hidden")) drawAlarmBox();
  }
  else if (ty === "routine") {
    const lines = (d.steps || "").split(/\n+/).map(x => x.trim()).filter(Boolean).map(rLine).filter(x => x.text), days = DOW.map((_, i) => d["d" + i] ? i : -1).filter(i => i >= 0);
    const old = S.routines.find(x => x.id === ROUTINE_EDIT);
    if (old) { old.name = d.name.trim(); old.days = days; old.time = d.time || null;
      old.steps = lines.map(L => { const k = old.steps.find(x => x.text === L.text);                 // keep ticks on unchanged steps
        const st = k ? { ...k } : { id: uid(), text: L.text }; if (L.url) st.url = L.url; else delete st.url; return st; }); }   // v1.97: a step's link
    else ROUTINE_OPEN = addRoutine(d.name.trim(), lines.map(L => L.url ? [L.text, L.url] : L.text), days, d.time).id;
    ROUTINE_EDIT = null;
  }
  else if (ty === "upkeep") {
    const auto = !!d.auto, rec = { area: d.area, name: d.name.trim(), every: Math.max(1, Number(d.every) || 1), unit: d.unit, auto,
      next: d.next || null, last: auto ? null : (d.last || (d.next ? null : today())) };
    if (auto && !rec.next) rec.next = today();
    const old = S.upkeep.find(x => x.id === UPKEEP_EDIT);
    if (old) Object.assign(old, rec); else S.upkeep.push({ id: uid(), ...rec });
    UPKEEP_EDIT = UPKEEP_PRESET = null;
  }
  else if (ty === "person") {
    const rec = { name: d.name.trim(), kind: d.kind || "birthday", md: d.date.slice(5), year: d.noyear ? null : Number(d.date.slice(0, 4)),
                  lead: Number(d.lead || 0), ideas: (d.ideas || "").trim() };
    const old = S.people.find(x => x.id === PERSON_EDIT);
    if (old) Object.assign(old, rec); else S.people.push({ id: uid(), got: {}, ...rec });
    PERSON_EDIT = null;
  }
  else if (ty === "countdown") S.countdowns.push({ id: uid(), title: d.title.trim(), date: d.date });
  else if (ty === "trip") {
    const fields = { type: d.ttype, name: d.tname.trim(), start: d.start || null, end: d.end || null, line: (d.line || "").trim(),
      ship: (d.ship || "").trim(), port: (d.port || "").trim(), travelers: Number(d.travelers || 0) || null,
      total: Number(d.total || 0) || null, finalDue: d.finalDue || null, onboardBudget: Number(d.onboardBudget || 0) || null,
      credit: Number(d.credit || 0) || null, booking: (d.booking || "").trim(), cabin: (d.cabin || "").trim(),
      insurance: d.insurance || "undecided", travel: (d.travel || "").trim(), pkg: d.pkg || "" };
    const old = S.trips.find(x => x.id === TRIP_EDIT);
    if (old) { Object.assign(old, fields); seedPerks(old); }
    else { const id = uid(); const nt = ensureLists({ id, ...fields, payments: [], spends: [], ports: [], perks: [], lists: newLists(fields.type) }); seedPerks(nt); S.trips.push(nt); S.tripSel = id; S.tripTab = "ready";
      if (typeof cruiseAdded === "function") setTimeout(() => cruiseAdded(nt), 0); }                  // v0.60 the magic moment
    TRIP_EDIT = null;
  }
  else if (ty === "forget") { closeQA(); return; }
  else if (ty === "tperk" || ty === "tperkset") {
    const tr = curTrip(); if (!tr) { closeQA(); return; } tr.perks = tr.perks || [];
    if (ty === "tperk") tr.perks.push({ id: uid(), name: d.pname.trim(), total: Number(d.ptotal || 0), used: 0, unit: d.punit === "$" ? "$" : "times" });
    else { const x = tr.perks.find(y => y.id === PERK_EDIT); if (x) { x.total = Number(d.ptotal || 0); x.used = Math.min(Number(d.pused || 0), x.total || Infinity); } PERK_EDIT = null; }
  }
  else if (ty === "tport") {
    const tr = curTrip(); if (!tr) { closeQA(); return; } ensureLists(tr);
    const f2 = { day: d.pday, name: d.pname.trim(), arrive: d.arrive || "", allAboard: d.allAboard || "", excursion: (d.excursion || "").trim(), meet: d.meet || "", where: (d.where || "").trim(),
      walk: Number(d.walk || 15), shipOffset: Number(d.shipOffset || 0), indie: d.indie === "1",
      agent: (d.agent || "").trim(), emergency: (d.emergency || "").trim(),                // v0.57 crisis mode
      cash: (d.cash || "").trim(), currency: (d.currency || "").trim(), cards: (d.cards || "").trim(), tipping: (d.tipping || "").trim() };
    const old = tr.ports.find(x => x.id === PORT_EDIT);
    if (old) Object.assign(old, f2); else tr.ports.push({ id: uid(), ...f2 });
    tr.ports.sort((a, b) => a.day.localeCompare(b.day)); PORT_EDIT = PORT_DAY = null;
  }
  else if (ty === "tpay" || ty === "tspend") {
    const tr = curTrip(); if (!tr) { closeQA(); return; }
    if (ty === "tpay") tr.payments.push({ id: uid(), day: d.date, amt: Number(d.amt), note: (d.note || "").trim() });
    else tr.spends.push({ id: uid(), day: d.date, amt: Number(d.amt), cat: d.cat, note: (d.note || "").trim() });
  }
  else if (ty === "package") S.packages.push({ id: uid(), name: d.name.trim(), num: cleanNum(d.num),
    carrier: d.carrier === "auto" ? detectCarrier(d.num) : d.carrier, eta: d.eta || null, delivered: false });
  else if (ty === "list") { const id = uid(); S.lists.push({ id, name: d.name.trim(), items: [] }); S.listSel = id; }
  else if (ty === "item") {
    const L = S.lists.find(l => l.id === d.list);
    if (L) { L.items.push({ id: uid(), text: d.text.trim(), done: false }); S.listSel = L.id; }
    save(); render(); toast(`Added to ${L ? L.name : "list"} ✓`);
    f.querySelector("[name=text]").value = ""; f.querySelector("[name=text]").focus();
    return;
  }
  const hit = futureCheck(Object.values(d).filter(v => typeof v === "string").join(" "));
  save(); closeQA(); render(); buzz(); toast(hit ? "Added ✓ — 🔮 future you left a note (top of the screen)" : "Added ✓");
}

// ------------------------------------------------------------- events
document.addEventListener("submit", e => {
  const f = e.target; e.preventDefault();
  const data = Object.fromEntries(new FormData(f));
  if (f.id === "qaForm") { submitQA(f); return; }
  if (typeof hpvSubmit === "function" && hpvSubmit(f, data)) return;       // v1.33 homevalue.js
  if (typeof homeSubmit === "function" && homeSubmit(f, data)) return;     // v1.25 home.js
  if (typeof autoSubmit === "function" && autoSubmit(f, data)) return;     // v1.35 auto.js
  if (typeof mhSubmit === "function" && mhSubmit(f, data)) return;         // v1.42 money.js
  if (typeof hhSubmit === "function" && hhSubmit(f, data)) return;         // v1.53 health.js
  if (typeof fhSubmit === "function" && fhSubmit(f, data)) return;         // v1.59 family.js
  if (typeof ptSubmit === "function" && ptSubmit(f, data)) return;
  if (typeof jhSubmit === "function" && jhSubmit(f, data)) return;         // v1.66 job.js
  if (typeof clSubmit === "function" && clSubmit(f, data)) return;         // v1.79 collection.js
  if (typeof ckSubmit === "function" && ckSubmit(f, data)) return;         // v1.64 cooking.js         // v1.61 pet.js
  if (f.dataset.setup) {
    S.name = (data.name || "").trim(); S.city = (data.city || "").trim(); S.pack = data.pack || "general";
    save(); WXDATA = null; render(); loadWeather(); toast("You're all set ✓"); return;
  }
  if (f.dataset.remember !== undefined) { const x = (data.text || "").trim(); if (!x) return;
    S.remember.push({ id: uid(), day: addDays(today(), 1), text: x }); save(); render(); toast("📌 Saved for the morning"); return; }
  if (f.dataset.route) { S.route = { from: data.from.trim(), to: data.to.trim() }; if (WXDATA) WXDATA.from = WXDATA.to = null; save(); loadWeather(); return; }
  if (typeof cruiseSubmit === "function" && cruiseSubmit(f, data)) return;   // v0.56 cruise.js
  if (f.dataset.cost) { const tr = S.trips.find(x => x.id === f.dataset.cost), amt = Number(data.amt);
    if (tr && amt > 0) { tr.costs = tr.costs || []; tr.costs.push({ id: uid(), cat: data.cat || "other", what: String(data.what || "").trim(), amt, paid: data.paid === "1" }); save(); render(); buzz(); }
    return; }
  if (f.dataset.drink) { const tr = S.trips.find(x => x.id === f.dataset.drink); const P = tr && pkgOf(tr); const pr = Number(data.price);
    if (P) toast(pr <= P.drinkCap ? `✅ $${pr.toFixed(2)} — included in ${P.name} (up to $${P.drinkCap})` : `⚠️ $${pr.toFixed(2)} is over ${P.name}'s $${P.drinkCap} limit — ask the bartender before you order`);
    f.reset(); return; }
  if (f.dataset.noteadd) { S.notes.push({ id: uid(), text: data.text.trim(), pinned: false, updated: new Date().toISOString() }); save(); render(); buzz(); return; }
  if (f.dataset.tadd) { const [tid, k] = f.dataset.tadd.split(":"); const tr = S.trips.find(x => x.id === tid);
    if (tr) tr.lists[k].push({ id: uid(), text: data.text.trim(), done: false });
    save(); render(); const again = document.querySelector(`form[data-tadd="${f.dataset.tadd}"] input`); if (again) again.focus(); return; }
  if (f.dataset.ask) { askDayHub(data.q); return; }
  if (f.dataset.codeform) { const k = String(data.code || "").replace(/\D/g, "");
    if (k.length === 6) confirmEmailCode(k); else if (CODE) { CODE.msg = "Enter the 6 digits from the email."; redrawCode(); } return; }
  if (f.dataset.aicredform) { const k = (data.key || "").trim(); if (k) checkCredits(/@/.test(k) ? k.toLowerCase() : k); return; }
  if (f.dataset.proform) { const k = (data.key || "").trim(); if (k) unlockPro(/@/.test(k) ? k.toLowerCase() : k); return; }
  if (f.dataset.aipass) { const pw = (data.pass || "").trim(); if (!pw) return;
    drawAiBox("checking…");
    aiCall("ping", "", pw).then(() => { try { localStorage.setItem(AI_KEY, pw); localStorage.setItem("dayhub.ownerok", "1"); } catch (e) { /* private mode */ } drawAiBox("connected ✓"); toast("🤖 AI helper on"); })
      .catch(e => { drawAiBox(/passphrase/.test(e.message) ? "That passphrase doesn't match the relay's PASS" : "Couldn't reach the relay: " + e.message); });
    return; }
  if (f.dataset.paysetup) { S.payday = { ...S.payday, freq: data.freq, next: data.next, amount: Number(data.amount) > 0 ? Number(data.amount) : null };
    if (data.freq === "semimonthly") { S.payday.d1 = Number(data.next.slice(8)); S.payday.d2 = Math.min(31, Math.max(1, Number(data.d2) || 15)); }
    save(); render(); buzz(); toast("💵 Payday set ✓"); return; }
  if (f.dataset.goalnew) { S.goals.push({ id: uid(), name: data.name.trim(), target: Number(data.target) || 0, saved: 0 }); save(); render(); buzz(); return; }
  if (f.dataset.goaladd) { const g = S.goals.find(x => x.id === f.dataset.goaladd); if (g) { snap(); g.saved = Math.round((g.saved + Number(data.amt || 0)) * 100) / 100; save(); render(); buzz();
    toast(g.saved >= g.target ? `🎉 ${g.name} — goal reached!` : `${money(Number(data.amt))} toward ${g.name} ✓`, true); } return; }
  if (f.dataset.addleave) { const x = (data.text || "").trim(); if (!x) return;
    S.leave.items.push({ id: uid(), text: x }); save(); render(); buzz();
    const again = document.querySelector('form[data-addleave] input'); if (again) again.focus(); return; }
  if (f.dataset.additem) {
    const L = S.lists.find(l => l.id === f.dataset.additem);
    if (L) L.items.push({ id: uid(), text: data.text.trim(), done: false });
    save(); render(); buzz();
    const again = document.querySelector(`form[data-additem="${f.dataset.additem}"] input`); if (again) again.focus();
  }
});

document.addEventListener("click", e => {
  const ne = e.target.closest && e.target.closest("[data-noteedit]");
  if (ne) { NOTE_EDIT = ne.dataset.noteedit; openQA("note"); return; }
  if (e.target.classList && e.target.classList.contains("sheet")) {         // tap on the dim backdrop
    if (e.target.id === "sheet") closeSettings(); else if (e.target.id === "pulseSheet" || e.target.id === "askSheet" || e.target.id === "forgetSheet" || e.target.id === "dpShop") e.target.classList.add("hidden");
    else if (e.target.id === "qa" && QA_DIRTY) toast("Not saved yet - tap Save to keep it, or ✕ to throw it away");   // v1.63.2: a tap outside never loses what you typed
    else closeQA(); return;
  }
  const t = e.target.closest("button, h3[data-collapse]");
  if (!t) return;
  const ds = t.dataset;
  if (t.id === "fab") { const T = qaTypes().map(x => x[0]); openQA(T.includes("event") ? "event" : T.find(k => k !== "dump") || "todo"); return; }
  if (ds.cloudask) { openSettings(); setTimeout(() => { const el = document.getElementById(ds.cloudask === "sheet" ? "sheetBox" : ds.cloudask === "cal" ? "gcalBox" : "syncBox"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60); return; }   // the question, in view
  if (ds.gsheet) { if (typeof sheetAct === "function") sheetAct(ds.gsheet); return; }   // v2.07 the Google Sheet box
  if (ds.stm) { openShareMagic(); return; }                                  // v1.67 Share the Magic (every Hub)
  if (ds.themeset) { const k = ds.themeset; themeSet(k); drawSettings(); const tb = document.getElementById("themeBox"); if (tb) tb.scrollIntoView({ block: "center" }); toast(k === "auto" ? `Match my phone: ${themeNow()} now` : k === "own" ? `${APP_NAME}'s own look` : `${THEMES.find(x => x[0] === k)[1]} look`); return; }   // 12/25, 12/26
  if (ds.textsize !== undefined) { textSizeSet(ds.textsize); drawSettings(); const tx = document.getElementById("textBox"); if (tx) tx.scrollIntoView({ block: "center" }); toast(`Text size: ${TEXT_SIZES.find(x => x[0] === ds.textsize)[1]}`); return; }
  if (ds.tell) { tellUs(ds.tell); return; }                                  // 12/16 Report a problem / Send an idea (every Hub)
  if (ds.tour) { openTour(); return; }                                       // v1.68 How it works (every Hub)
  if (ds.tipset) { tipToggle(); return; }                                    // v1.74 Tiny Tipster on / off (Settings, every Hub)
  if (t.id === "settingsBtn" || ds.open === "sheet") { openSettings(); return; }
  if (ds.close === "qa") { closeQA(); return; }
  if (ds.close === "sheet") { closeSettings(); return; }
  if (ds.qa) { openQA(ds.qa); return; }
  if (ds.qtype) { openQA(ds.qtype); return; }
  if (ds.undo) { undoNow(); return; }
  if (ds.code === "resend") { if (CODE) askCode(CODE.buyer, CODE.for); return; }
  if (ds.code === "cancel") { CODE = null; redrawCode(); return; }
  if (ds.aicred === "check") { const c = readCredits(); if (c.buyer) checkCredits(c.buyer); return; }
  if (ds.aicred === "remove") { setCredits({}); CRED_MSG = ""; drawAiBox(); render(); toast(`${PLAN.AI_CREDITS_NAME} removed from this phone`); return; }
  if (ds.pro === "check") { const own = proState(), hubPlan = own.buyer && own.product && own.product !== "dayhub";   // a Hub-only plan keeps its own email
    const b = !hubPlan && (proViaDayHub() || proCopyOfDay()) ? readPro(DAY_PRO_KEY).buyer : own.buyer; if (b) unlockPro(b); return; }   // on a Day Hub Pro unlock, it's that buyer that renewed
  if (ds.pro === "remove") { const p = proState();
    if (p.buyer) fetch(AI_URL, { method: "POST", body: JSON.stringify({ task: "release", buyer: p.buyer, device: deviceId(), app: APP_ID }) }).catch(() => {});
    const others = forgetBuyerHere(p.buyer).filter(x => x.key !== PRO_KEY), paid = others.some(x => x.product && x.product !== p.product);
    setProState({}); PRO_MSG = paid ? "Another plan on that email? Type it again in that Hub." : ""; drawProBox(); drawAiBox(); render();   // kept on screen: a toast is gone in 2 seconds
    toast((STORE_MODE ? "Removed from " : `${lapsedName(p)} removed from `) + (others.length ? "every Hub on this phone that used it" : "this phone")); return; }
  if (ds.chipsmore) { CHIPS_ALL = ds.chipsmore === "1"; paintHero(); return; }
  if (ds.collapse) { const k = ds.collapse;
    MINI_OPEN.delete(k);
    S.collapsed = S.collapsed.includes(k) ? S.collapsed.filter(x => x !== k) : [...S.collapsed, k]; save(); render(); return; }
  if (ds.plan === "tomorrow") { VIEW = addDays(today(), 1); openQA("event"); return; }
  if (ds.miniopen) { const k = ds.miniopen; MINI_OPEN.add(k); render();
    const el = document.querySelector(`[data-card="${k}"]`);
    if (el) { const i = el.querySelector("input:not([type=checkbox]), select"); if (i && t.classList.contains("mini-add")) i.focus(); } return; }
  if (ds.goto) { VIEW = addDays(today(), Number(ds.day)); render();
    const c = document.querySelector(`[data-card="${ds.goto}"]`); if (c) c.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (ds.day !== undefined) { const n = Number(ds.day); VIEW = n === 0 ? today() : addDays(VIEW, n); render(); return; }
  if (ds.update) { applyUpdate(); return; }
  if (ds.ya) { yaGo(); return; }                                        // v2.10 Your AI
  if (ds.updcheck) { updCheckNow(); return; }                          // v1.58.15 ⚙ Check for updates
  if (ds.dpmore || ds.dphide || ds.dpshop || ds.dpshopclose) { dpClick(ds); return; }   // 12/22 the printables (features.js): open a card, Hide it, 🛍️ Printables
  if (ds.seen) { S.seenVersion = VERSION; saveLocal(); render(); if (typeof hubPanStart === "function" && !window.scrollY) hubPanStart(500); return; }   // v1.59.4 the note read: on to the glide
  if (ds.tact) { const f = TOAST_ACT; TOAST_ACT = null; if (f) f(); return; }
  if (ds.install && INSTALL_EVT) { INSTALL_EVT.prompt(); INSTALL_EVT.userChoice.finally(() => { INSTALL_EVT = null; drawInstallBox(); render(); }); return; }
  if (ds.del && ds.del.startsWith("occ:")) {            // one day of a repeating event
    snap(); const [, id, day] = ds.del.split(":"); const e = S.events.find(x => x.id === id);
    if (e) { e.skip = [...(e.skip || []), day]; save(); render(); }
    toast("Removed this day", true, { label: "Delete all", act: () => { S.events = S.events.filter(x => x.id !== id); save(); render(); toast("Deleted every repeat", true); } });
    return;
  }
  if (ds.del) { snap(); const [k, id] = ds.del.split(":");
    if (k === "work.shifts") S.work.shifts = S.work.shifts.filter(x => x.id !== id);
    else if (k === "money.spends") S.money.spends = S.money.spends.filter(x => x.id !== id);
    else S[k] = S[k].filter(x => x.id !== id);
    save(); render(); toast("Removed", true); return; }
  if (ds.clock === "in") { S.work.clockIn = new Date().toISOString(); save(); render(); buzz(); toast("Clocked in ✓"); return; }
  if (ds.clock === "out") { const st = new Date(S.work.clockIn), en = new Date();
    snap();
    if (en - st >= 60000) S.work.shifts.push({ id: uid(), day: ymd(st), start: hhmm(st), end: hhmm(en), brk: 0, mins: Math.round((en - st) / 60000) });
    S.work.clockIn = null; save(); render(); buzz(); toast(`Clocked out · ${fmtH((en - st) / 3600000)}`, true); return; }
  if (ds.addfound) { addFound(ds.addfound); return; }
  if (ds.dropfound) { snap(); S.mail.found = S.mail.found.filter(x => x.key !== ds.dropfound); save(); render(); toast("Dismissed", true); return; }
  if (ds.mail === "scan") { scanMail(); return; }
  if (ds.mail === "off") { loadTokens(); googleDrop(MTOKEN);
    MTOKEN = null; saveTokens(); S.mail = { on: false, last: null, seen: {}, found: [] }; save(); drawMailBox(); render(); toast("Gmail disconnected"); return; }
  if (ds.tripremove) { snap(); S.trips = S.trips.filter(x => x.id !== ds.tripremove); S.tripSel = null; TRIP_EDIT = null; closeQA(); save(); render(); toast("Trip deleted", true); return; }
  if (ds.notepin) { const n = S.notes.find(x => x.id === ds.notepin); if (n) { n.pinned = !n.pinned; save(); render(); } return; }
  if (ds.data === "export") { exportData(); return; }
  if (ds.data === "import") { document.getElementById("importFile").click(); return; }
  if (ds.data === "copyfirst") { exportData(); ERASE_ARMED = Date.now(); drawDataBox(true, true); return; }
  if (ds.data === "keep") { drawDataBox(); toast("Nothing was erased"); return; }
  if (ds.data === "erase") { eraseAll(); return; }
  if (ds.forget) { showForget(); return; }
  if (ds.forgetclose) { document.getElementById("forgetSheet").classList.add("hidden"); return; }
  if (ds.perk) { const [tid, pid] = ds.perk.split(":"); const tr = S.trips.find(x => x.id === tid); const x = tr && tr.perks.find(y => y.id === pid);
    if (x) { if (x.unit === "$") { PERK_EDIT = pid; openQA("tperkset"); return; } x.used = Math.min(x.used + 1, x.total || x.used + 1); save(); render(); buzz(); } return; }
  if (ds.perkedit) { PERK_EDIT = ds.perkedit.split(":")[1]; openQA("tperkset"); return; }
  if (ds.portadd) { PORT_EDIT = null; PORT_DAY = ds.portadd; openQA("tport"); return; }
  if (ds.portedit) { PORT_EDIT = ds.portedit; PORT_DAY = null; openQA("tport"); return; }
  if (ds.tripsel) { S.tripSel = ds.tripsel; save(); render(); return; }
  if (ds.triptab) { S.tripTab = ds.triptab; save(); render(); return; }
  if (ds.bagview) { S.bagView = ds.bagview; save(); render(); return; }
  if (ds.bag) { const [tid, iid] = ds.bag.split(":"), tr = S.trips.find(x => x.id === tid), it = tr && ((tr.lists || {}).packing || []).find(x => x.id === iid);
    if (it) { const ks = BAGS.map(b => b[0]); it.bag = ks[(ks.indexOf(bagOf(it)) + 1) % ks.length]; save(); render(); } return; }
  if (ds.sugadd) { const [tid, key] = ds.sugadd.split(":"), tr = S.trips.find(x => x.id === tid), sg = tr && packSuggest(tr).find(x => x.key === key);
    if (sg) { ensureLists(tr); tr.lists.packing.push({ id: uid(), text: sg.text, done: false, bag: sg.bag, why: sg.why }); save(); render(); toast(`Added: ${sg.text}`); } return; }
  if (ds.sugno) { const [tid, key] = ds.sugno.split(":"), tr = S.trips.find(x => x.id === tid);
    if (tr) { tr.sugNo = [...(tr.sugNo || []), key]; save(); render(); } return; }
  if (ds.triplist) { S.tripList = ds.triplist; save(); render(); return; }
  if (ds.tripedit) { TRIP_EDIT = ds.tripedit; openQA("trip", true); return; }
  if (ds.tripqa) { openQA(ds.tripqa); return; }
  if (ds.costpaid) { const [tid, cid] = ds.costpaid.split(":"), tr = S.trips.find(x => x.id === tid), c = tr && (tr.costs || []).find(x => x.id === cid);
    if (c) { c.paid = !c.paid; save(); render(); } return; }
  if (ds.tripdel) { snap(); const [tid, where, id] = ds.tripdel.split(":"); const tr = S.trips.find(x => x.id === tid);
    if (tr) { if (where.startsWith("lists.")) { const k = where.slice(6); tr.lists[k] = tr.lists[k].filter(i => i.id !== id); }
              else tr[where] = tr[where].filter(i => i.id !== id); }
    save(); render(); toast("Removed", true); return; }
  if (ds.pkgdone) { const pk = S.packages.find(x => x.id === ds.pkgdone);
    if (pk) { snap(); pk.delivered = true; pk.deliveredDay = today(); save(); render(); buzz(); toast(`${pk.name} delivered ✓`, true); } return; }
  if (ds.paid) { const b = S.bills.find(x => x.id === ds.paid); const due = b && nextDue(b);
    if (due) { snap(); b.paid = due.slice(0, 7); save(); render(); buzz(); toast(`${b.name} paid ✓`, true); } return; }
  if (ds.delitem) { snap(); const [l, id] = ds.delitem.split(":"); const L = S.lists.find(x => x.id === l);
    if (L) L.items = L.items.filter(i => i.id !== id); save(); render(); toast("Removed", true); return; }
  if (ds.clear) { snap(); const L = S.lists.find(x => x.id === ds.clear); if (L) L.items = L.items.filter(i => !i.done);
    save(); render(); toast("Cleared", true); return; }
  if (ds.dellist) { snap(); S.lists = S.lists.filter(l => l.id !== ds.dellist); S.listSel = (S.lists[0] || {}).id; save(); render(); toast("List deleted", true); return; }
  if (ds.listsel) { S.listSel = ds.listsel; save(); render(); return; }
  if (ds.move) { moveCard(ds.move, ds.dir === "top" ? "top" : Number(ds.dir)); return; }
  if (ds.reset) { S.resetDay = ds.reset === "close" ? today() : null; S.resetAt = ds.reset === "close" ? new Date().toISOString() : null;
    save(); render(); if (ds.reset === "close") { buzz(); toast("Day closed ✓ Sleep well"); } return; }
  if (ds.rdone) { const [k, id] = ds.rdone.split(":"); const x = S[k].find(y => y.id === id); if (x) { snap();
    if (k === "todos") { x.done = true; x.doneDay = today(); } else x.done = true; save(); render(); buzz(); } return; }
  if (ds.rdrop) { snap(); S.todos = S.todos.filter(y => y.id !== ds.rdrop); save(); render(); toast("Dropped", true); return; }
  if (ds.rmove) { snap(); const T1 = addDays(today(), 1);
    const pick = ds.rmove === "all" ? ["loads", "jobs"].flatMap(k => S[k].filter(x => x.day === today() && !x.done)) : [S[ds.rmove.split(":")[0]].find(y => y.id === ds.rmove.split(":")[1])];
    pick.filter(Boolean).forEach(x => { x.day = T1; }); save(); render(); toast(`Moved to tomorrow (${pick.length})`, true); return; }
  if (ds.rmdel) { S.remember = S.remember.filter(r => r.id !== ds.rmdel); save(); render(); return; }
  if (ds.syncall) { syncTap(); return; }
  if (ds.ai === "off") { try { localStorage.removeItem(AI_KEY); } catch (e) { /* ok */ } drawAiBox(); toast("AI helper off — the quick sorter takes over"); return; }
  if (ds.ai === "test") { drawAiBox("testing…"); aiCall("ping", "").then(j => drawAiBox(`working${aiKid() ? "" : ` · ${j.left} left today`}`)).catch(e => drawAiBox("problem: " + e.message)); return; }
  if (ds.fadd) { snap(); const keys = ds.fadd === "__all" ? (S.gcal.dates || []).map(b => b.key) : [ds.fadd];
    const n = addFoundDates(keys); save(); render(); buzz(); toast(`🎂 Added ${n} date${n === 1 ? "" : "s"} — ✏️ to add gift ideas`, true); return; }
  if (ds.fno) { S.gcal.datesNo = [...new Set([...(S.gcal.datesNo || []), ...(S.gcal.dates || []).map(b => b.key)])]; S.gcal.dates = []; saveLocal(); render(); return; }
  if (ds.futok) { S.futureShow = []; saveLocal(); render(); return; }
  if (ds.futedit) { FUTURE_EDIT = ds.futedit; openQA("future", true); return; }
  if (ds.futdel) { snap(); S.future = S.future.filter(f => f.id !== ds.futdel); S.futureShow = S.futureShow.filter(id => id !== ds.futdel); FUTURE_EDIT = null; closeQA(); save(); render(); toast("Note deleted", true); return; }
  if (ds.retdone) { const r = S.returns.find(x => x.id === ds.retdone); if (r) { snap(); r.done = true; r.doneDay = today(); save(); render(); buzz();
    toast(`↩️ Returned ✓${r.amount ? ` — watch for ${money(r.amount)} back` : ""}`, true); } return; }
  if (ds.errands) { if (S.collapsed.includes("errands")) { S.collapsed = S.collapsed.filter(k => k !== "errands"); save(); render(); }
    const el = document.querySelector('[data-card="errands"]'); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (ds.aledit) { ALARM_EDIT = ds.aledit; openQA("alarm", true); return; }
  if (ds.aldel) { snap(); S.alarms = S.alarms.filter(a => a.id !== ds.aldel); ALARM_EDIT = null; closeQA(); save(); render(); drawAlarmBox(); toast("Alarm removed", true); return; }
  if (ds.ask === "open") { showAsk(); return; }
  if (ds.askclose) { document.getElementById("askSheet").classList.add("hidden"); if (ds.open === "sheet") openSettings(); return; }
  if (ds.askq) { hideSheet("daySheet"); askDayHub(ds.askq); return; }   // v1.02 Port reality asks from the day screen
  if (ds.askmic) { const SR = window.SpeechRecognition || window.webkitSpeechRecognition; const i = document.querySelector("#askSheet input[name=q]");
    if (!SR || !i) { toast("Tap the 🎤 on your keyboard and talk"); return; }
    const r = new SR(); r.lang = navigator.language || "en-US"; r.onresult = e => { i.value = e.results[0][0].transcript; askDayHub(i.value); }; r.start(); t.textContent = "…"; return; }
  if (ds.top3 === "pick") { top3Pick(true); render(); return; }
  if (ds.t3up) { const T = S.top3.items, i = T.findIndex(x => x.id === ds.t3up); if (i > 0) [T[i - 1], T[i]] = [T[i], T[i - 1]]; saveLocal(); render(); return; }
  if (ds.t3del) { S.top3.items = S.top3.items.filter(x => x.id !== ds.t3del); saveLocal(); render(); return; }
  if (typeof sceneClick === "function" && sceneClick(ds)) return;          // v1.10 scenes.js
  if (ds.setjump) { const el = document.getElementById(ds.setjump); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }   // v0.63
  if (typeof shellClick === "function" && shellClick(ds)) return;           // v0.58 shell.js tabs
  if (typeof hpvClick === "function" && hpvClick(ds)) return;                // v1.33 homevalue.js
  if (typeof homeClick === "function" && homeClick(ds)) return;              // v1.25 home.js
  if (typeof autoClick === "function" && autoClick(ds)) return;              // v1.35 auto.js
  if (typeof mhClick === "function" && mhClick(ds)) return;                  // v1.42 money.js
  if (typeof hhClick === "function" && hhClick(ds)) return;                  // v1.53 health.js
  if (typeof fhClick === "function" && fhClick(ds)) return;                  // v1.59 family.js
  if (typeof ptClick === "function" && ptClick(ds)) return;
  if (typeof jhClick === "function" && jhClick(ds)) return;                  // v1.66 job.js
  if (typeof clClick === "function" && clClick(ds)) return;                  // v1.79 collection.js
  if (typeof ckClick === "function" && ckClick(ds)) return;                  // v1.64 cooking.js                  // v1.61 pet.js
  if (typeof cruiseClick === "function" && cruiseClick(ds)) return;          // v0.56 cruise.js
  if (ds.cd) { showReady(); return; }
  if (ds.rg) { showGuard(); return; }
  if (ds.rgclose) { document.getElementById("rgSheet").classList.add("hidden"); return; }
  if (ds.rgmargin) { S.guardMargin = Number(ds.rgmargin); save(); render(); showGuard(); return; }
  if (ds.rgboard) { const tr = curTrip(), pt = tr && (tr.ports || []).find(x => x.id === ds.rgboard);
    if (pt) { snap(); pt.boarded = pt.day; save(); } document.getElementById("rgSheet").classList.add("hidden"); render(); toast("Welcome back on board 🚢", true); return; }
  if (ds.cwx) { S.hidden = S.hidden.filter(x => x !== "weather"); S.collapsed = S.collapsed.filter(x => x !== "weather"); save(); render();
    const el = document.querySelector('[data-card="weather"]'); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (ds.readyclose) { document.getElementById("readySheet").classList.add("hidden"); return; }
  if (ds.readygo) { document.getElementById("readySheet").classList.add("hidden"); S.tripTab = "ready";
    S.hidden = S.hidden.filter(x => x !== "trips"); S.collapsed = S.collapsed.filter(x => x !== "trips"); save();
    if (TRAVEL && typeof shellGo === "function" && typeof shellOn === "function" && shellOn()) { PLAN_VIEW = "trip"; shellGo("plan"); } else render();
    const el = document.querySelector('[data-card="trips"]'); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (ds.pulse) { showPulse(); return; }
  if (ds.pulseclose) { document.getElementById("pulseSheet").classList.add("hidden"); return; }
  if (ds.pulsego) { document.getElementById("pulseSheet").classList.add("hidden"); const k = ds.pulsego;
    if (S.hidden.includes(k)) S.hidden = S.hidden.filter(x => x !== k); if (S.collapsed.includes(k)) S.collapsed = S.collapsed.filter(x => x !== k);
    save(); render(); const el = document.querySelector(`[data-card="${k}"]`); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (ds.payedit) { S.payday.freq = null; render(); return; }
  if (ds.goaldel) { snap(); S.goals = S.goals.filter(g => g.id !== ds.goaldel); save(); render(); toast("Goal removed", true); return; }
  if (ds.radd !== undefined) { const p = ROUTINE_PRESETS[Number(ds.radd)]; ROUTINE_OPEN = addRoutine(p[0], p[1], p[2], p[3]).id; save(); render(); buzz();
    toast(`${p[0]} added — ✏️ to change the steps`); return; }
  if (ds.ropen) { const cur = ROUTINE_OPEN || (routineNow() || {}).id;
    ROUTINE_OPEN = t.closest("#hero") ? ds.ropen : cur === ds.ropen ? "none" : ds.ropen;
    if (S.collapsed.includes("routines")) { S.collapsed = S.collapsed.filter(k => k !== "routines"); save(); }
    render(); const el = document.querySelector('[data-card="routines"]'); if (el && t.closest("#hero")) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (ds.redit) { ROUTINE_EDIT = ds.redit; openQA("routine", true); return; }
  if (ds.rreset) { delete S.rdone[ds.rreset]; save(); render(); return; }
  if (ds.rdel) { snap(); S.routines = S.routines.filter(r => r.id !== ds.rdel); ROUTINE_EDIT = null; closeQA(); save(); render(); toast("Routine deleted", true); return; }
  if (ds.upreset) { const [a, i] = ds.upreset.split(":"); UPKEEP_EDIT = null; UPKEEP_PRESET = [a, UPKEEP_PRESETS[a][Number(i)]]; openQA("upkeep", true); return; }
  if (ds.upedit) { UPKEEP_EDIT = ds.upedit; UPKEEP_PRESET = null; openQA("upkeep", true); return; }
  if (ds.updone) { const x = S.upkeep.find(y => y.id === ds.updone); if (x) { snap(); x.last = today(); x.next = null; save(); render(); buzz();
    toast(`✓ ${x.name.replace(/^\S+\s/, "")} — next ${prettyDate(upkeepNext(x))}`, true); } return; }
  if (ds.updel) { snap(); S.upkeep = S.upkeep.filter(x => x.id !== ds.updel); UPKEEP_EDIT = null; closeQA(); save(); render(); toast("Deleted", true); return; }
  if (ds.pedit) { PERSON_EDIT = ds.pedit; openQA("person", true); return; }
  if (ds.billedit) { if (!S.bills.some(x => x.id === ds.billedit)) return; openQA("bill"); BILL_EDIT = ds.billedit; openQA("bill", true); return; }
  if (ds.billdel) { snap(); S.bills = S.bills.filter(x => x.id !== ds.billdel); BILL_EDIT = null; closeQA(); save(); render(); toast("Bill deleted", true); return; }   // the first call lets go of anything else being edited
  if (ds.pgot) { const p = S.people.find(x => x.id === ds.pgot); if (p) { p.got[personNext(p).slice(0, 4)] = true; save(); render(); buzz(); toast("🎁 Got it ✓"); } return; }
  if (ds.pdel) { snap(); S.people = S.people.filter(x => x.id !== ds.pdel); PERSON_EDIT = null; closeQA(); save(); render(); toast("Date deleted", true); return; }
  if (ds.leave) { const c = document.querySelector('[data-card="leave"]');
    if (S.hidden.includes("leave")) { S.hidden = S.hidden.filter(k => k !== "leave"); save(); render(); }
    if (S.collapsed.includes("leave")) { S.collapsed = S.collapsed.filter(k => k !== "leave"); save(); render(); }
    const el = document.querySelector('[data-card="leave"]') || c; if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (ds.leavedel) { snap(); S.leave.items = S.leave.items.filter(x => x.id !== ds.leavedel); save(); render(); toast("Removed", true); return; }
  if (ds.leavereset) { S.leave.done = []; S.leave.day = today(); save(); render(); return; }
  if (ds.dump) { DUMP = []; openQA("dump"); return; }
  if (ds.dumpsort) { dumpSort(); return; }
  if (ds.mic) { micToggle(t); return; }
  if (ds.ddel !== undefined) { DUMP.splice(Number(ds.ddel), 1); drawDump(); if (!DUMP.length) { const b = document.querySelector("#qaForm > .btn:last-child"); if (b) b.textContent = "Sort it"; } return; }
  if (ds.brief) { if (ds.brief === "go") { S.briefDay = today(); saveLocal(); closeBrief(); render(); }
    else if (ds.brief === "speak") speakBrief(); else showBrief(); return; }
  if (ds.orderreset) { S.order = null; save(); drawCardList(); render(); toast("Standard order back"); return; }
  if (ds.arrange) { openSettings(); setTimeout(() => { const h = document.getElementById("arrangeHead"); if (h) h.scrollIntoView({ behavior: "smooth", block: "start" }); }, 50); return; }
  if (ds.gconnect) { gcalConnect(ds.gconnect === "all" ? "all" : ""); return; }
  if (ds.gsync) { gReady() ? gcalNow() : gcalConnect(); return; }
  if (ds.gmake) { gcalMakeAgain(); return; }                           // v2.08
  if (ds.gread) { ds.gread === "1" ? gcalReadOn() : gcalReadOff(); return; }
  if (ds.gleft) { S.gcal.left = "seen"; saveLocal(); drawGcalBox(); return; }
  if (ds.glater) { S.gcal.later = true; saveLocal(); drawGcalBox(); render(); return; }
  if (ds.gdisc) { gcalDisconnect(); return; }
  if (ds.ics) { addToPhoneCalendar(ds.ics); return; }
  if (ds.remind) {
    if (ds.remind === "on") remindOn();
    else if (ds.remind === "off") { S.remind.on = false; saveLocal(); drawRemindBox(); toast("Reminders off"); }
    else if (ds.remind === "test") notify(`🔔 ${APP_NAME} test`, "This is what a reminder looks like.", "dh-test");
    return;
  }
  if (ds.sync) {
    const a = ds.sync;
    if (a === "on") syncOn(); else if (a === "now") backupNow(); else if (a === "restore") restoreNow(); else if (a === "off") syncOff();
    else if (a === "delete") deleteBackup();
    else if (a === "use" && CLOUD_PENDING) restoreFrom(CLOUD_PENDING);
    else if (a === "keep") { CLOUD_PENDING = null; backupNow(); sheetTouch(); }
    return;
  }
});

document.addEventListener("input", e => {
  const t = e.target;
  if (t && t.closest && t.closest("#qaForm")) QA_DIRTY = true;               // v1.63.2: something typed in the Add sheet
  if (typeof homeInput === "function" && homeInput(t)) return;              // v1.25 Home Hub notes
  if (t.dataset && t.dataset.dtext !== undefined && DUMP[Number(t.dataset.dtext)]) DUMP[Number(t.dataset.dtext)].title = t.value;
  // v0.45: the trip's package list follows the cruise line as it's typed (presets only for their own line).
  if (t.name === "line" && t.form && t.form.id === "qaForm") { const sel = t.form.querySelector("[name=pkg]"); if (!sel) return;
    const keep = sel.value, ks = linePkgs(t.value);
    sel.innerHTML = `<option value="">Custom package (add your own perks)</option>` + ks.map(k => `<option value="${k}">${esc(PACKAGES[k].name)}</option>`).join("");
    sel.value = ks.includes(keep) ? keep : ""; }
});
document.addEventListener("change", e => {
  const t = e.target, ds = t.dataset;
  if (t.id === "importFile" && t.files && t.files[0]) { importData(t.files[0]); t.value = ""; return; }
  if (ds.aical) { if (t.checked) S.aiCal = true; else delete S.aiCal; save(); document.querySelectorAll("[data-aical]").forEach(x => { x.checked = t.checked; });   // v2.20 Settings and Ask show the same one
    toast(t.checked ? "The AI helper can see your Google events" : "Your Google events stay off the AI"); return; }
  if (ds.ainotes) { S.aiNotes = !!t.checked; save(); toast(t.checked ? "The AI can read your notes" : "Your notes stay off the AI"); return; }   // v1.30
  if (typeof simpleChange === "function" && simpleChange(ds, t)) return;    // v0.62 shell.js
  if (typeof cruiseChange === "function" && cruiseChange(ds, t)) return;    // v0.56 cruise.js
  if (ds.rgback) { const tr = curTrip(), pt = tr && (tr.ports || []).find(x => x.id === ds.rgback);
    // redraw after this event finishes: redrawing the sheet while its input is still blurring throws
    if (pt) { pt.backMin = Math.max(0, Math.min(240, Number(t.value) || 0)); save(); setTimeout(() => { render(); showGuard(); }, 0); } return; }
  if (ds.fam) { S.family = t.checked; FAM_RAW = null; save(); drawSettings(); render(); hcLoad();
    if (t.checked) hlLoad();   // v2.14
    toast(t.checked ? `Linked with ${SIB.name} ✓` : `${APP_NAME} on its own — ${SIB.name} trips hidden`); if (t.checked) famDriveRefresh(); return; }
  if (ds.owner) { setOwnerSwitch(ds.owner, t.checked); drawSettings(); render(); toast(`${ds.owner} ${t.checked ? "on" : "off"} — this phone only`); return; }
  if (ds.dkind !== undefined) { const x = DUMP[Number(ds.dkind)]; x.kind = t.value;
    if (x.kind === "event" && !x.day) { x.day = today(); x.time = "09:00"; x.rep = "none"; } drawDump(); return; }
  if (ds.dday !== undefined) { DUMP[Number(ds.dday)].day = t.value; return; }
  if (ds.dtime !== undefined) { DUMP[Number(ds.dtime)].time = t.value; return; }
  if (t.dataset.briefauto !== undefined) { S.briefAuto = t.checked; saveLocal(); toast(t.checked ? "Morning brief on" : "Morning brief off — ☀️ chip still opens it"); return; }
  if (ds.retchk) { const r = S.returns.find(x => x.id === ds.retchk); if (r) { r.done = t.checked; r.doneDay = today(); save(); render(); buzz(); } return; }
  if (ds.alon) { const a = S.alarms.find(x => x.id === ds.alon); if (a) { a.on = t.checked; save(); render(); } return; }
  if (ds.t3chk) { const x = S.top3.items.find(y => y.id === ds.t3chk); if (x) { x.done = t.checked; saveLocal(); render(); buzz();
    if (S.top3.items.every(y => y.done)) toast("🎯 All three done!"); } return; }
  if (ds.rstep) { const [rid, sid] = ds.rstep.split(":"), r = S.routines.find(x => x.id === rid); if (!r) return;
    const cur = rDone(r), ids = t.checked ? [...new Set([...cur, sid])] : cur.filter(x => x !== sid);
    S.rdone[rid] = { day: today(), ids }; save(); render(); buzz();
    if (!rLeft(r)) toast(`✅ ${r.name.replace(/^\S+\s/, "")} done!`); return; }
  if (ds.leavechk) { if (S.leave.day !== today()) { S.leave.day = today(); S.leave.done = []; }
    S.leave.done = t.checked ? [...new Set([...S.leave.done, ds.leavechk])] : S.leave.done.filter(x => x !== ds.leavechk);
    save(); render(); buzz(); if (!leaveLeft()) toast("✅ All set — have a good day!"); return; }
  if (ds.tick) { const x = S.todos.find(y => y.id === ds.tick); if (x) { x.done = t.checked; x.doneDay = t.checked ? today() : null; } }
  else if (ds.tickl) { const [k, id] = ds.tickl.split(":"); const x = S[k].find(y => y.id === id); if (x) x.done = t.checked; }
  else if (ds.item) { const [l, id] = ds.item.split(":"); const L = S.lists.find(x => x.id === l); const i = L && L.items.find(y => y.id === id); if (i) i.done = t.checked; }
  else if (ds.tverify) { const tr = S.trips.find(x => x.id === ds.tverify); if (tr) tr.accountVerified = t.checked; }
  else if (ds.titem) { const [tid, k, id] = ds.titem.split(":"); const tr = S.trips.find(x => x.id === tid);
    const i = tr && tr.lists[k].find(y => y.id === id); if (i) i.done = t.checked; }
  else if (ds.rset) { S.remind[ds.rset] = Number(t.value); saveLocal(); return; }
  else if (ds.show) { S.hidden = t.checked ? S.hidden.filter(k => k !== ds.show) : [...S.hidden, ds.show]; save(); drawCardList(); render(); return; }
  else return;
  if (t.checked) buzz();
  save(); setTimeout(render, 220);                     // let the check animation play
});

// ------------------------------------------------------------ settings
function openSettings() {
  drawSettings();
  { let j = document.getElementById("setJump");                             // v0.63 tile menu at the top of ⚙
    if (!j) { j = document.createElement("div"); j.id = "setJump"; const head = document.querySelector("#sheet .sheet-head"); (document.getElementById("tourSetBtn") || document.getElementById("stmSetBtn") || head).after(j); }   // v1.67: under Share the Magic (v1.68: and How it works)
    drawSetJump(); }
  document.getElementById("sheet").classList.remove("hidden");
}
// v0.63 settings jump tiles (the hub navigation)
function drawSetJump() {
  const g = document.getElementById("setJump"); if (!g) return;
  const want = [["proBox", "⭐", "Pro"], ["remindBox", "🔔", "Reminders"], ["syncBox", "☁️", "Backup"], ["sheetBox", "📊", "Google Sheet"], ["aiBox", "🤖", "AI helper"], ["simpleBox", "👓", "Display"], ["sceneBox", "🖼️", "Background"],
    ["famBox", "🌐", "Hub family"], ["installBox", "📲", "Install"], ["cardList", "🗂️", "Cards"], ["dataBox", "💾", "My data"]];
  const items = want.filter(([id]) => { const el = document.getElementById(id); return el && !el.hidden && el.innerHTML.trim(); })
    .map(([id, ic, l]) => ({ icon: ic, label: l, attrs: `data-setjump="${id}"` }));
  g.innerHTML = tileNav(items, 3, "compact");
}
// v1.74 TINY TIPSTER (Scott 11/21: "what do you think about tiny tipsters to help with apps same way as usemart does" -> "Yes, build it"): a little
// helper on Home with at most one tip or reminder a day (tipster.js, fetched only on a day he has something to say, like tour.js). His notebook on
// this phone is APP_ID.tipster: off (Hush / Settings), born (a Hub's first day here belongs to the tour), day + done (one bubble a day), what he has said.
// Plain functions only (no const / let here): render() can run before this line is reached.
function tipRead() { try { const t = JSON.parse(localStorage.getItem(APP_ID + ".tipster") || "{}"); return t && typeof t === "object" && !Array.isArray(t) ? t : {}; } catch (e) { return {}; } }
function tipWrite(t) { try { localStorage.setItem(APP_ID + ".tipster", JSON.stringify(t)); } catch (e) { /* private mode: he may just repeat himself */ } }
// 1.77 (Scott 11/24: "move my list to scott hub"): Claude's build list moved to Scott Hub (scotthub/aiprojects.js). Day Hub is a
// product customers get, so it carries no owner list any more.
function tipMaybe() {
  if (typeof tipSync === "function") return tipSync();                     // he's here already: render, a tab or a new day re-checks him
  if (tipMaybe.loading || !switchOn("TINY_TIPSTER") || (navigator.webdriver && !window.__TIP)) return;   // test phones: only tests/test_tipster.py calls him
  const t = tipRead(), d = today();
  if (HUB_FIRST_OPEN) { if (t.born !== d) { t.born = d; tipWrite(t); } return; }   // never on a Hub's first day on this phone: the tour has it
  if (t.off || t.born === d || (t.day === d && t.done)) return;
  tipMaybe.loading = true;
  const s = document.createElement("script"); s.src = new URL("tipster.js?v=" + VERSION, BASE_URL).href;
  s.onload = () => { if (typeof tipSync === "function") tipSync(); }; s.onerror = () => { s.remove(); tipMaybe.loading = false; };   // offline: he just skips today
  document.head.appendChild(s);
}
function tipSetBox(after) {                                                 // drawSettings: Tiny Tipster on / off, right under Tools (every Hub)
  let el = document.getElementById("tipSetBox");
  if (!switchOn("TINY_TIPSTER")) { if (el) el.remove(); return; }
  if (!el) { if (!after) return; el = document.createElement("button"); el.type = "button"; el.id = "tipSetBox"; el.className = "tour-setbtn tip-setbtn"; el.dataset.tipset = "1"; el.setAttribute("role", "switch"); after.after(el); }
  const on = !tipRead().off;
  el.setAttribute("aria-checked", String(on));
  el.innerHTML = `<span aria-hidden="true">💡</span><span><b>Tiny Tipster</b><small>${on ? "A tip or a reminder on Home, at most once a day" : "Off. Turn on for a tip or a reminder on Home"}</small></span><span class="tip-sw${on ? " on" : ""}" aria-hidden="true">${on ? "On" : "Off"}</span>`;
}
function tipToggle() {
  const t = tipRead(); t.off = !t.off;
  const later = !t.off && t.day === today() && !!t.done;                   // back on, but he already had his bubble today: tomorrow (one a day)
  tipWrite(t); tipSetBox(); if (typeof tipSync === "function") tipSync();
  toast(t.off ? `Tiny Tipster is off in ${APP_NAME}` : `Tiny Tipster is back. He'll stop by on Home${later ? " tomorrow" : ""}.`);
}

// v2.09 THE MARVEL BAR (Scott 12/12: "Yes, build it"): one box, "What would you like to do?", at the top of every Hub. ui.js draws only this one slim line
// (outside #hero and #cards, so a redraw never wipes it and the page never jumps) and fetches marvelbar.js once, like voicefill.js; everything else is there.
// Its notebook on this phone is APP_ID.mb: off (Settings) and used (the last few pages and things opened, never what was typed). Erase removes it.
// Plain functions only (no const / let here): render() can run before this line is reached.
function mbRead() { try { const x = JSON.parse(localStorage.getItem(APP_ID + ".mb") || "{}"); return x && typeof x === "object" && !Array.isArray(x) ? x : {}; } catch (e) { return {}; } }
function mbWrite(x) { try { localStorage.setItem(APP_ID + ".mb", JSON.stringify(x)); } catch (e) { /* private mode: it just doesn't remember */ } }
function mbColor() { return MODE === "collection" ? "#c08a2b" : typeof bxHub === "function" ? bxHub()[0] : "#6366f1"; }
function mbHere() {                                                         // not on a set-up or lock screen, and not on a page that has its own search box on top
  const c = document.getElementById("cards");
  if (MODE === "tool") return false;                                       // Tool Hub: its own search with hints is there instead
  if (MODE === "senior" || MODE === "grant") return false;                // its own "Say what you need" button / Grant Hub's own search box with hints is there instead
  if (MODE === "legacy") return false;                                     // Legacy Hub: its own search with hints is there instead
  if (MODE === "savings") return false;                                    // Savings Hub: its own search box with hints is there instead
  if (MODE === "emergency") return false;                                  // Emergency Hub: its own search box with hints is there instead
  if (MODE === "repair") return false;                                     // Repair Hub: its own search with hints is on top instead
  if (!switchOn("MARVEL_BAR") || !c || document.body.classList.contains("hub-locked") || mbRead().off) return false;
  return !c.querySelector(HUB_HELLO + ', input[type="search"]');
}
function mbSlot() {
  const on = mbHere(); let el = document.getElementById("mbBar"); document.body.classList.toggle("mb-on", on);
  if (!on) { if (el) el.remove(); return; }
  if (el) return;
  el = document.createElement("div"); el.id = "mbBar"; el.style.setProperty("--mba", mbColor());
  el.innerHTML = `<div class="mb-pill"><button type="button" class="mb-say" data-mbopen="1"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><span>What would you like to do?</span></button><button type="button" class="mb-mic" data-mbopen="mic" aria-label="Say what you'd like to do"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg></button></div>`;
  const h = document.getElementById("hero") || document.getElementById("cards"); h.before(el);
  el.addEventListener("click", e => { const b = e.target.closest("[data-mbopen]"); if (b && b.dataset.mbopen === "ai") yaGo(); else if (b) mbGo(b.dataset.mbopen === "mic"); });
}
function mbLoad() {
  if (!switchOn("MARVEL_BAR") || window.__marvelBar || mbLoad.busy) return;
  mbLoad.busy = true; const s = document.createElement("script"); s.src = new URL("marvelbar.js?v=" + VERSION, BASE_URL).href; s.async = true;
  s.onload = () => { mbLoad.busy = false; if (typeof yaDraw === "function") yaDraw(); const w = mbGo.want; mbGo.want = null; if (w) mbGo(w.talk); };
  s.onerror = () => { s.remove(); mbLoad.busy = false; if (mbGo.want) { mbGo.want = null; toast("That didn't open. Check your connection and tap again"); } };
  document.head.appendChild(s);
}
function mbGo(talk) { if (window.__marvelBar === true) { mbOpen(talk); return; } mbGo.want = { talk }; mbLoad(); }
function mbSetBox(after) {                                                  // drawSettings: on / off, right under Tiny Tipster (every Hub)
  let el = document.getElementById("mbSetBox");
  if (!switchOn("MARVEL_BAR")) { if (el) el.remove(); return; }
  if (!el) { if (!after) return; el = document.createElement("button"); el.type = "button"; el.id = "mbSetBox"; el.className = "tour-setbtn tip-setbtn"; el.setAttribute("role", "switch"); after.after(el);
    el.addEventListener("click", () => { const x = mbRead(); if (x.off) delete x.off; else x.off = 1; mbWrite(x); mbSetBox(); mbSlot(); toast(x.off ? `The Marvel Bar is off in ${APP_NAME}` : "The Marvel Bar is back at the top"); }); }
  const on = !mbRead().off; el.setAttribute("aria-checked", String(on));
  el.innerHTML = `<span aria-hidden="true">🔎</span><span><b>Marvel Bar</b><small>${on ? "The “What would you like to do?” box at the top" : "Off. Turn on for one box that finds, opens and adds"}</small></span><span class="tip-sw${on ? " on" : ""}" aria-hidden="true">${on ? "On" : "Off"}</span>`;
}

// 12/16 REPORT A PROBLEM / SEND AN IDEA (Scott's master list 2.17). Opens the person's own email with the app, its version and the kind of phone filled in, so
// nobody has to know them. Nothing they saved in the app goes along, and they see every word before they send it.
function tellMail(kind) {
  const ua = navigator.userAgent || "", os = /iPhone|iPad/.test(ua) ? "iPhone or iPad" : (ua.match(/Android [\d.]+/) || [/Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "Mac" : "a computer"])[0];
  const subj = `${APP_NAME}: ${kind === "bug" ? "a problem" : "an idea"}`;
  const body = `${kind === "bug" ? "What went wrong, and what were you doing when it happened?" : "What would make it better?"}\n\n\n\n---\n${APP_NAME} ${VERSION} · ${os}${STORE_MODE ? " · Google Play app" : ""}`;
  return `mailto:${PLAN.CONTACT_EMAIL}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
}
function tellUs(kind) {
  const u = tellMail(kind); let left = false; const gone = () => { left = true; };
  window.addEventListener("blur", gone, { once: true }); tellUs.go(u);
  setTimeout(() => { window.removeEventListener("blur", gone); if (!left && !document.hidden) toast(`No email app opened? Write to ${PLAN.CONTACT_EMAIL}`); }, 1800);
}
tellUs.go = u => { location.href = u; };   // one place, so a test can watch it

function drawSettings() {
  document.getElementById("setName").value = S.name;
  document.getElementById("setCity").value = S.city;
  document.getElementById("setPack").closest("label").hidden = TRAVEL;   // v0.45: no profession packs in Cruise Hub
  document.getElementById("setPack").innerHTML = Object.entries(PACKS).map(([k, p]) => `<option value="${k}" ${k === S.pack ? "selected" : ""}>${p.label}</option>`).join("");
  drawCardList();
  let db = document.getElementById("dataBox");
  if (!db) { db = document.createElement("div"); db.id = "dataBox"; document.getElementById("cardList").after(db); }
  drawDataBox();
  let sm = document.getElementById("stmSetBtn");   // v1.67 Share the Magic, first thing in Settings in every Hub
  if (!sm) { sm = document.createElement("button"); sm.id = "stmSetBtn"; sm.className = "stm-setbtn"; sm.dataset.stm = "1"; const hd = document.querySelector("#sheet .sheet-head"); if (hd) hd.after(sm); }
  sm.innerHTML = `<span aria-hidden="true">✨</span><span><b>Share the Magic</b><small>Show friends what makes ${esc(APP_NAME)} special</small></span>`;
  let tb = document.getElementById("tourSetBtn");   // v1.68 How it works: the tour, right under Share the Magic
  if (!tb) { tb = document.createElement("button"); tb.id = "tourSetBtn"; tb.className = "tour-setbtn"; tb.dataset.tour = "1"; sm.after(tb); }
  tb.innerHTML = `<span aria-hidden="true">👋</span><span><b>How it works</b><small>A quick tour of ${esc(APP_NAME)}</small></span><span class="chev" aria-hidden="true">›</span>`;
  if (typeof bxSetBox === "function") bxSetBox(tb);                        // v1.73 Tools: Calendar, Notes, Calculator (basics.js), every Hub
  tipSetBox(document.getElementById("bxSetBox") || tb);                    // v1.74 Tiny Tipster on / off, right under Tools
  mbSetBox(document.getElementById("tipSetBox") || document.getElementById("bxSetBox") || tb);   // v2.09 the Marvel Bar on / off
  dpSetBox(document.getElementById("mbSetBox") || document.getElementById("tipSetBox") || document.getElementById("bxSetBox") || tb);   // 12/22 🛍️ Printables (features.js), the website only
  let ib = document.getElementById("installBox");
  if (!ib) { ib = document.createElement("div"); ib.id = "installBox"; document.getElementById("cardList").before(ib); }
  drawInstallBox();
  let pb = document.getElementById("proBox");
  if (!pb) { pb = document.createElement("div"); pb.id = "proBox"; ib.before(pb); }
  drawProBox();
  let txb = document.getElementById("textBox");                             // 12/16 text size (features.js), every Hub
  if (!txb) { txb = document.createElement("div"); txb.id = "textBox"; document.getElementById("cardList").before(txb); }
  txb.innerHTML = `<h3>Text size</h3><div class="txt-pick" role="group" aria-label="Text size">${TEXT_SIZES.map(([k, l], i) => `<button type="button" class="${k === textSize() ? "on" : ""}" data-textsize="${k}" aria-pressed="${k === textSize()}"><span aria-hidden="true" style="font-size:${[17, 22, 28][i]}px">A</span>${l}</button>`).join("")}</div>`;
  let thb = document.getElementById("themeBox");                            // 12/25 light and dark (features.js), every Hub
  if (!thb) { thb = document.createElement("div"); thb.id = "themeBox"; txb.after(thb); }
  thb.innerHTML = `<h3>Light or dark</h3><div class="txt-pick th-pick" role="group" aria-label="Light or dark">${THEMES.map(([k, l, ic]) => `<button type="button" class="${k === themeChoice() ? "on" : ""}" data-themeset="${k}" aria-pressed="${k === themeChoice()}"><span aria-hidden="true">${ic}</span>${l}</button>`).join("")}</div>
    <p class="fine">Match my phone goes dark when your phone does. Own look is ${APP_NAME}'s own ${themeNative() === "dark" ? "dark" : "light"} look, always. It changes every Hub on this phone.</p>`;
  let smb = document.getElementById("simpleBox");                           // v0.62 simple mode (shell.js)
  if (!smb) { smb = document.createElement("div"); smb.id = "simpleBox"; document.getElementById("cardList").before(smb); }
  if (typeof drawSimpleBox === "function") drawSimpleBox();
  let scb = document.getElementById("sceneBox");                           // v1.10 pick your background (scenes.js)
  if (!scb) { scb = document.createElement("div"); scb.id = "sceneBox"; smb.after(scb); }
  if (typeof drawSceneBox === "function") drawSceneBox();
  let fb = document.getElementById("famBox");
  if (!fb) { fb = document.createElement("div"); fb.id = "famBox"; db.before(fb); }
  drawFamBox();
  let ob = document.getElementById("ownerBox");
  if (!ob) { ob = document.createElement("div"); ob.id = "ownerBox"; db.after(ob); }
  drawOwnerBox();
  let mb = document.getElementById("mailBox");
  if (!mb) { mb = document.createElement("div"); mb.id = "mailBox"; document.getElementById("cardList").before(mb); }
  drawMailBox();
  let rb = document.getElementById("remindBox");
  if (!rb) { rb = document.createElement("div"); rb.id = "remindBox"; document.getElementById("cardList").before(rb); }
  drawRemindBox();
  let sb = document.getElementById("syncBox");
  if (!sb) { sb = document.createElement("div"); sb.id = "syncBox"; document.getElementById("cardList").before(sb); }
  drawSyncBox();
  let gsb = document.getElementById("sheetBox");                           // v2.07 the Google Sheet, next to Backup (sheets.js; the Hubs in SHEET_HUBS)
  if (!gsb && sheetHas()) { gsb = document.createElement("div"); gsb.id = "sheetBox"; sb.after(gsb); }
  if (typeof drawSheetBox === "function") drawSheetBox();
  let alb = document.getElementById("alarmBox");
  if (!alb) { alb = document.createElement("div"); alb.id = "alarmBox"; document.getElementById("cardList").before(alb); }
  drawAlarmBox();
  let ab = document.getElementById("aiBox");
  if (!ab) { ab = document.createElement("div"); ab.id = "aiBox"; document.getElementById("cardList").before(ab); }
  drawAiBox();
  let g = document.getElementById("gcalBox");
  if (!g) { g = document.createElement("div"); g.id = "gcalBox"; document.getElementById("cardList").before(g); }
  drawGcalBox(true);
  document.querySelector("#sheet .sheet-body > h3").style.display = "none";
  let tl = document.getElementById("tellBox");                             // 12/16 (master list 2.17): tell us, right above the version, every Hub
  if (!tl) { tl = document.createElement("div"); tl.id = "tellBox"; document.getElementById("ver").closest("p").before(tl); }
  tl.innerHTML = `<h3>Tell us</h3><div class="foot-actions"><button class="btn sm ghost" data-tell="bug">🛠️ Report a problem</button><button class="btn sm ghost" data-tell="idea">💡 Send an idea</button></div>`;
  verLine();                                                           // v1.58.15 the version + Update now / Check for updates
  let lg = document.getElementById("legalLinks");
  if (!lg) { lg = document.createElement("span"); lg.id = "legalLinks"; document.getElementById("ver").after(lg); }
  // v1.57 (Play review): Privacy opens THIS app's own policy (each hub has its own privacy.html); Terms stay Day Hub's
  lg.innerHTML = ` <a href="${new URL("privacy.html", HOME_URL).href}" target="_blank" rel="noopener">Privacy</a> · <a href="${new URL("terms.html", BASE_URL).href}" target="_blank" rel="noopener">Terms</a> · <a href="mailto:${PLAN.CONTACT_EMAIL}">Contact</a>`;
}

// v2.08 "Your phone calendar": the My Hubs calendar (app.js). Connect asks for that only, and shows no Google warning; their own events here = a separate button, which does.
function drawGcalBox(force) {
  const ac = document.getElementById("aiCalBox"), ah = ac && aiCalHtml(); if (ac && ac._html !== ah) { ac.innerHTML = ah; ac._html = ah; }   // v2.20 comes and goes with "Also show my Google events here"
  const g = document.getElementById("gcalBox"); if (!g) return;
  const html = gcalBoxHtml() + `<h3 id="arrangeHead">Arrange your screen</h3>
     <p class="fine" style="margin-top:0">▲▼ moves a card one spot · ⤒ puts it at the top · the switch shows or hides it.</p>`;
  if (force || g._html !== html) { g.innerHTML = html; g._html = html; }   // a sync finishing behind an open Settings: only when something changed
}
function gcalBoxHtml() {
  const G = S.gcal, send = gGiven().includes(GCAL_SEND), ok = G.connected && !G.needsWrite && (send || gcalOld()), paused = G.connected && !syncOk("gcal");
  const row = (...b) => `<div class="foot-actions" style="flex-wrap:wrap">${b.join("")}</div>`, btn = (at, label, main) => `<button class="btn sm${main ? "" : " ghost"}" ${at}>${label}</button>`;
  const off = btn('data-gdisc="1"', "Disconnect"), head = `<h3>Your phone calendar</h3>`, leg = t => `<div class="leg"><span>${t}</span></div>`, sent = G.pushed ? ` · last sent ${fmtTime(G.pushed)}` : "";
  if (paused) return head + leg(`⏸ Paused — ${STORE_MODE ? "not turned on for this phone" : `part of ${esc(lapsedName(lapsedRec()))}`}. ${APP_NAME} events already on your phone calendar stay there.`) + row(off);   // v1.58b
  if (ok && G.gone) return head + leg(`⚠️ Your <b>My Hubs</b> calendar isn't in Google Calendar any more. It was deleted, or you're signed in to a different Google account. ${APP_NAME} isn't sending anything until you choose.`)
    + row(btn('data-gmake="1"', "Make it again", true), off) + gReadHtml();
  if (ok && send) return head + leg(`✅ Connected — what you add in ${APP_NAME} goes on a calendar called <b>My Hubs</b> in your Google account, and your phone shows it${sent}`)
    + row(btn('data-gsync="1"', "Sync now", true), off)
    + (G.hid ? `<p class="fine">⚠️ My Hubs is hidden in your Google Calendar, so your items may not show. In Google Calendar: Settings → <b>Show in list</b>.</p>` : "")
    + (gGiven().includes(GCAL_LIST) ? "" : `<p class="fine">Google isn't letting ${APP_NAME} look at your list of calendars, so another phone could make a second My Hubs. <button class="add-link" data-gconnect="all">Tap here and tick every box</button></p>`)
    + (G.left === true ? `<p class="fine">Some older ${APP_NAME} items are still on your main Google calendar, so they can show twice. Google doesn't let ${APP_NAME} take them off any more: delete them there, or leave them. <button class="add-link" data-gleft="1">OK</button></p>` : "")
    + `<details class="steps"><summary>Not showing on your phone? Check these</summary>${phoneCalSteps(true)}</details>` + gReadHtml();
  if (ok) return head + leg(`✅ Connected — ${APP_NAME} events, bills and shifts go to your main Google calendar${sent}`) + row(btn('data-gsync="1"', "Sync now", !G.later), off)
    + `<div class="leg"><span>🆕 <b>A calendar just for your Hubs.</b> One tap moves your ${APP_NAME} items to their own calendar, called <b>My Hubs</b>. Your main calendar keeps only your own events, and you can show or hide your Hub items together. Single days you changed in Google Calendar itself go back to what ${APP_NAME} has. Google asks you to tick two boxes.</span></div>`
    + row(btn('data-gconnect="1"', "Move them to My Hubs", true), G.later ? "" : btn('data-glater="1"', "Not now"))
    + `<details class="steps"><summary>Not showing on your phone? Check these</summary>${phoneCalSteps(false)}</details>`;
  return head + `<p class="fine">Puts everything you add in ${APP_NAME} on your phone's own calendar, with alarms that ring even when ${APP_NAME} is closed. It goes on a calendar of its own, called <b>My Hubs</b>, and leaves your other calendars alone.</p>
       <ol class="steps">
         <li>Tap <b>${G.connected ? "Reconnect" : "Connect"}</b> below.</li>
         <li>Pick your Google account.</li>
         <li>Tick <b>both boxes</b>, then tap <b>Continue</b> or <b>Allow</b>.</li>
       </ol>
       ${row(btn('data-gconnect="1"', `🗓️ ${G.connected ? "Reconnect" : "Connect"} Google Calendar`, true), G.connected ? off : "")}
       <details class="steps"><summary>Then, on your phone (one time)</summary>${phoneCalSteps(true)}</details>`;
}
// Their own Google events in the app: optional, its own permission. Google warns about this one ("hasn't verified this app"), so the steps say so before they tap.
function gReadHtml() {
  const G = S.gcal, can = gCan(GCAL_READ) || gCan(GCAL_OLD), on = (label, main) => `<button class="btn sm${main ? "" : " ghost"}" data-gread="1">${label}</button>`;
  const warn = can ? "" : `<p class="fine">Optional. Google may say <i>"Google hasn't verified this app"</i>: tap <b>Continue</b> (or <b>Advanced</b>, then <b>Go to</b>), then tick the box.</p>`;
  if (G.read && G.lost) return `<p class="fine">⚠️ Your Google events stopped showing here: Google ended that permission.</p><div class="foot-actions" style="flex-wrap:wrap">${on("Show them again", true)}<button class="btn sm ghost" data-gread="0">Leave it off</button></div>${warn}`;
  if (G.read) return `<p class="fine">👀 ${MODE === "family" ? "Family Hub reminds you about your Google events too. They stay off the family calendar." : `Your Google events show in ${APP_NAME} too.`} <button class="add-link" data-gread="0">${MODE === "family" ? "Stop" : "Stop showing them"}</button></p>`;
  return `<div class="foot-actions">${on(MODE === "family" ? "👀 Also remind me about my Google events" : "👀 Also show my Google events here")}</div>${warn}`;
}

// v0.40 - Day Hub Pro (shown only while PRO_GATE is on; everything is free while it's off).
// v1.58b PRO LAPSE (Scott 11/01 "Yes, fix it" + his spec; PRO_LAPSE switch): Calendar sync + Drive backup are Pro, so
// they PAUSE when this phone isn't Pro any more. Nothing is deleted, restoring your own backup stays open, AI credits
// still work, and renewing picks up where it left off (Calendar matches events by their Day Hub key, so nothing
// doubles; backup keeps the "changed on another device" choice). The 14-day grace (GRACE_DAYS) is unchanged.
const proUntil = p => { const u = p && p.until; if (u == null || u === "") return 0;
  const n = Number(u), t = Number.isFinite(n) ? (n < 1e12 ? n * 1000 : n) : Date.parse(u); return Number.isFinite(t) ? t : 0; };
const syncPaused = () => (S.gcal.connected && !syncOk("gcal")) || (S.sync.on && !syncOk("sync")) || (sheetOn() && !syncOk("sync"));
// v2.07 what to call the syncing this phone has on: the words stay as they were on a phone without a Google Sheet.
function syncWhat() {
  const other = S.gcal.connected || S.sync.on;
  return !sheetOn() ? { say: "Calendar sync and backup", many: true } : other ? { say: "Calendar sync, backup and Google Sheet", many: true } : { say: "Google Sheet", many: false };
}
const proEndsRec = () => proGood(proState()) ? proState() : proViaDayHub() ? readPro(DAY_PRO_KEY) : null;   // the unlock in use
function proEndsIn() {                  // days left on a plan set NOT to renew (Whop "canceling"), 0-7; else -1
  if (!switchOn("PRO_GATE") || !switchOn("PRO_LAPSE") || ownerPhone()) return -1;
  const p = proEndsRec(), end = proUntil(p);
  if (!p || p.status !== "canceling" || !end || end < Date.now()) return -1;   // past the end: the next check decides
  const d = daysUntil(ymd(new Date(end)));
  return d <= 7 ? Math.max(0, d) : -1;
}
// 12/16 (master list 6.7 + 6.9): the buyer's own plan page, and a card that didn't go through. Never in the Google Play apps.
const proPayBad = () => { if (STORE_MODE || !switchOn("PRO_GATE") || ownerPhone()) return false; const p = proEndsRec(); return !!p && p.status === "past_due"; };
const proManage = (say = "Manage my plan") => STORE_MODE || !PLAN.MANAGE_URL ? "" : `<a class="btn sm ghost" href="${esc(PLAN.MANAGE_URL)}" target="_blank" rel="noopener" data-promanage="1">${say}</a>`;
const proEndsWhen = d => d === 0 ? "today" : d === 1 ? "tomorrow" : `in ${d} days`;
// The unlock the paused line talks about: this hub's own, or (hubs Day Hub Pro covers) the Day Hub one.
const lapsedRec = () => { const own = proState(), day = readPro(DAY_PRO_KEY); return own.buyer || !dayRides() || !day.buyer ? own : day; };
const lapsedName = r => r && r.product === "dayhub" ? PLAN.NAME : proName();
function pausedLine() {                 // the home-screen chip while paused (Play app: no Pro wording)
  const w = syncWhat(), are = w.many ? "are" : "is";
  if (STORE_MODE) return `Your info is safe · ${w.say} ${are} off on this phone`;
  const r = lapsedRec();
  // never Pro on this phone: sync turned on before Pro existed, or a backup file from another phone
  if (!r.buyer) return `${w.say} ${are} part of ${proName()} · your info is safe`;
  const why = r.ok ? "needs a quick check" : /not found|no .*purchase/i.test(r.status || "") ? "ended" : "is off on this phone";
  return `Your info is safe · ${w.say} paused (${lapsedName(r)} ${why})`;
}
let PRO_BACK = "";                      // set by verifyPro: "back" = Pro returned on a phone that had it, "new" = first unlock
function proWelcomeBack() {             // -> true when it said welcome back (the caller then skips its "unlocked" toast)
  const how = PRO_BACK; if (!how) return false;
  PRO_BACK = "";
  const on = [S.gcal.connected && "Calendar sync", S.sync.on && "backup", sheetOn() && "Google Sheet"].filter(Boolean);
  const what = (on.length > 2 ? `${on[0]}, ${on[1]} and ${on[2]}` : on.join(" and ")) || "sync";
  if (how === "back") toast("👋 Welcome back!");
  syncOnOpen(true).finally(() => { if (how === "back") toast(needTap().length   // Google's sign-in ran out during the pause
    ? `👋 Welcome back! Tap 🔄 Tap to sync to turn your ${what} back on` : `👋 Welcome back! Your ${what} ${what.includes(" and ") ? "are" : "is"} on again`); });
  return how === "back";
}
let PRO_MSG = "";
// v2.12 Job and Collection Hub's Home has no row of chips, so a sheet that waits for an answer, or for Google's sign-in, says so here.
function sheetNote() {
  if ((MODE !== "job" && MODE !== "collection") || !sheetOn()) return "";
  const ask = sheetAsks(), out = !ask && needTap().includes("sheet"); if (!ask && !out) return "";
  return `<div class="chips" style="margin:0 0 12px">${ask ? `<button class="chip warn" data-cloudask="sheet">📊 ${sheetAskSay()}</button>`
    : `<button class="chip" data-syncall="1">🔄 Tap to sync${sheetRead().dirty ? " · changes waiting" : ""}</button>`}</div>`;
}
// Free and paid side by side (Scott's master list 12/16, 6.5): what is free on the left, what the plan adds on the right. The paid rows are the list the
// plan's own words already had, so the two can never say different things. Plans that start with a free month of everything keep their own words.
const PRO_FREE = { day: ["Your day, lists and bills", "Reminders", "Budget and trips"], cruise: ["Countdown and payments", "Ports and all-aboard alarms", "Onboard spending, perks, lists, tips"], trip: ["Bookings, map and leave times", "Fix my trip", "Packing, diary, split the cost"],
  auto: ["Service, fuel and recalls", "Papers, journal and the build sheet"], money: ["Bills, budget and debt payoff", "Subscriptions and the payday planner"], home: ["Every room and outdoor space", "Systems, tasks and projects", "Reminders"],
  health: ["Meds, readings and appointments", "Steps, sleep and water", "Reminders"], pet: ["Every pet and its care", "The vet, shots and memories", "Reminders"] };
const PRO_MORE = { auto: [["Cars", "1", "All of them"]], money: [["Accounts", "3", "All of them"]] };
function proCompare(what) {
  const free = familyPass() || collectionPass() || jobPass() || cookingPass() || newHubPass() ? null : PRO_FREE[MODE], li = [...what.matchAll(/<li>([\s\S]*?)<\/li>/g)].map(m => m[1]).filter(t => !/^\S+ Unlimited/.test(t)); if (!free || !li.length) return what;
  const yes = `<td class="y"><span aria-label="yes">✓</span></td>`, no = `<td class="n"><span aria-label="no">–</span></td>`, row = (t, a, b) => `<tr><th scope="row">${t}</th>${a}${b}</tr>`;
  return what.replace(/<ul class="pro-list">[\s\S]*?<\/ul>/, `<table class="pro-cmp"><thead><tr><th scope="col">What you get</th><th scope="col">Free</th><th scope="col">${esc(proName())}</th></tr></thead><tbody>${free.map(t => row(t, yes, yes)).join("")}${(PRO_MORE[MODE] || []).map(([t, a, b]) => row(t, `<td>${a}</td>`, `<td>${b}</td>`)).join("")}${li.map(t => row(t, no, yes)).join("")}</tbody></table>`);
}
function drawProBox() {
  const g = document.getElementById("proBox"); if (!g) return;
  g.hidden = !switchOn("PRO_GATE"); if (g.hidden) { g.innerHTML = ""; return; }
  const p = proState(), who = p.buyer ? esc(p.buyer) : "";
  // v0.45: Cruise Hub lists only what Cruise Hub has; it is included with Day Hub Pro (one Whop purchase).
  // v0.48: with CRUISE_PASS on, Cruise Hub sells its own Cruise Hub Pass ($9.99/year, every cruise that year).
  // v0.97: Trip Hub has no product of its own yet - Day Hub Pro unlocks it (the relay checks Day Hub Pro for any app but Cruise Hub).
  const famNote = familyPass() && typeof fhProNote === "function" ? fhProNote() : "";   // v1.59.1: a phone the family's purchase already covers, or someone else's to make
  if (famNote) { g.innerHTML = `<h3>⭐ ${proName()}</h3>` + famNote; return; }
  const sheetLi = sheetHas() ? `<li>📊 ${{ day: "Your bills, spending and lists", money: "Your bills, budget and spending", home: "Your bills and home projects", auto: "Your cars and their records", trip: "Your trips and what they cost",
    collection: "Your collection and what it's worth", job: "Your saved jobs and their dates" }[MODE]} in your own Google Sheet</li>` : "";   // v2.07, v2.12
  const what = proCompare(familyPass()
    ? `<p class="fine" style="margin-top:0"><b>One purchase, your whole family.</b> Everyone you invite uses it free. Nothing to renew.</p>
       <ul class="pro-list"><li>🤖 The AI helper — on the phones you unlock with your email</li></ul>
       <p class="fine" style="margin-top:4px">No ads, ever. No location tracking.</p>`
    : collectionPass()
    ? `<p class="fine" style="margin-top:0"><b>Every piece you collect, tracked and valued.</b> Free for your first 30 days. Already have ${PLAN.NAME}? It includes Collection Hub: enter that email below.</p>
       <ul class="pro-list"><li>📷 ${PLAN.COLLECTION_AI_CREDITS} AI credits a month - Snap &amp; Value and value refreshes</li><li>📈 Your collection's value, gains and history</li><li>🛡️ Insurance report and spreadsheet export</li><li>☁️ ${PLAN.COLLECTION_CLOUD_GB} GB cloud photo backup</li><li>💾 Backup of your list to your own Google Drive</li>${sheetLi}</ul>
       <p class="fine" style="margin-top:4px">No ads, ever. Every value is labeled - yours, a real sale, or the AI helper's guess.</p>`
    : newHubPass()
    ? `<p class="fine" style="margin-top:0"><b>All of ${esc(npHub().name)}, on this phone.</b> Free for your first 30 days. Already have ${PLAN.NAME}? It includes ${esc(npHub().name)}: enter that email below.</p>
       <p class="fine" style="margin-top:4px">No ads, ever. Everything you add stays on this phone.</p>`
    : jobPass()
    ? `<p class="fine" style="margin-top:0"><b>Your whole job search in one place.</b> Free for your first 30 days. Already have ${PLAN.NAME}? It includes Job Hub: enter that email below.</p>
       <ul class="pro-list"><li>🔭 Today's openings matched to you, every morning</li><li>🎯 Career Fit, Resume Studio and Tailor To a Job</li><li>📊 Your pipeline with interview and follow-up reminders</li><li>🤖 The AI helper - Ask Job Hub</li><li>☁️ Backup to your own Google Drive</li>${sheetLi}</ul>
       <p class="fine" style="margin-top:4px">No ads, ever. Job Hub never applies for you or signs in to job sites.</p>`
    : moneyPass()
    ? `<p class="fine" style="margin-top:0"><b>All your money in one place.</b> Free Money Hub keeps 3 accounts with bills, budget, debt payoff, subscriptions and the payday planner. Already have ${PLAN.NAME}? It includes Money Hub: enter that email below.</p>
       <ul class="pro-list"><li>🏦 Unlimited accounts</li><li>📥 Import your bank's CSV - duplicates skipped</li><li>📊 Reports - this month vs the last 3</li><li>🤖 The AI helper - Ask and Add by Photo</li><li>☁️ Backup to your own Google Drive</li>${sheetLi}</ul>
       <p class="fine" style="margin-top:4px">No ads, ever. Money Hub never asks for a bank password.</p>`
    : autoPass()
    ? `<p class="fine" style="margin-top:0"><b>Every car you own, looked after.</b> Free Auto Hub keeps 1 car with everything in it. Already have ${PLAN.NAME}? It includes Auto Hub: enter that email below.</p>
       <ul class="pro-list"><li>🚗 Unlimited cars - the whole family's, plus the truck and the boat trailer</li><li>🤖 The AI helper - AI Mechanic and Smart Scan</li><li>☁️ Backup to your own Google Drive</li>${sheetLi}</ul>
       <p class="fine" style="margin-top:4px">Service, fuel, recalls, papers, extras, journal and the build sheet are free on your first car. No ads, ever.</p>`
    : tripPass()
    ? `<p class="fine" style="margin-top:0"><b>One price for the whole year — plan as many trips as you like.</b> Already have ${PLAN.NAME}? It includes Trip Hub: enter that email below.</p>
       <ul class="pro-list"><li>🤖 Trip Hub AI — things to do, plan tonight, ask about your trip</li><li>🗓️ Your trip, flights, hotels and plans on your phone's calendar</li><li>☁️ Backup to your own Google Drive</li>${sheetLi}</ul>
       <p class="fine" style="margin-top:4px">Everything else — bookings, map, Fix my trip, leave times, split the cost, packing, diary — is free forever. No ads, ever.</p>`
    : MODE === "trip"
    ? `<p class="fine" style="margin-top:0">Trip Hub's extras come with ${PLAN.NAME} — one purchase unlocks Day Hub, Cruise Hub and Trip Hub.</p>
       <ul class="pro-list"><li>🤖 Trip Hub AI — things to do, plan tonight, ask about your trip</li><li>🗓️ Your trip and plans on your phone's calendar</li>
       <li>☁️ Backup to your own Google Drive</li>${sheetLi}</ul>
       <p class="fine" style="margin-top:4px">Everything else — countdown, timeline, payments, packing and documents lists, reservations — is free forever. No ads, ever.</p>`
    : TRAVEL
    ? (cruisePass() ? `<p class="fine" style="margin-top:0"><b>One price for the whole year — plan as many cruises as you like.</b> Already have ${PLAN.NAME}? It includes Cruise Hub: enter that email below.</p>`
      : `<p class="fine" style="margin-top:0">Cruise Hub's extras come with ${PLAN.NAME} — one purchase unlocks Day Hub and Cruise Hub.</p>`) + `
       <ul class="pro-list"><li>🤖 Cruise Hub AI — ask about your cruise, ports and days at sea</li><li>🗓️ Your trip, payments and port days on your phone's calendar</li>
       ${switchOn("GMAIL") ? "<li>📬 Your cruise booking found in your email</li>" : ""}<li>☁️ Backup to your own Google Drive</li></ul>
       <p class="fine" style="margin-top:4px">Everything else — countdown, payments, ports and all-aboard alarms, onboard spending, perks, lists, tips — is free forever. No ads, ever.</p>`
    : `<ul class="pro-list"><li>🤖 AI helper — Brain dump, Ask Day Hub, Top 3</li><li>🗓️ Two-way Google Calendar sync</li>
    ${switchOn("GMAIL") ? "<li>📬 Plans found in your email</li>" : ""}<li>☁️ Backup to your own Google Drive</li>${sheetLi}</ul>
    <p class="fine" style="margin-top:4px">${MODE === "day" ? "Everything else — every card, reminders, budget, lists, trips — is" : "Everything marked Free is"} free forever. No ads, ever.</p>`);
  const price = familyPass() ? `<p class="fine"><b>${PLAN.FAMILY_PRICE}</b> for your whole family — renews once a year, cancel any time on Whop.</p>`
    : cookingPass() ? `<p class="fine"><b>${PLAN.COOKING_MONTHLY}</b> or <b>${PLAN.COOKING_YEARLY}</b> after your 2 free weeks — cancel any time on Whop.</p>`
    : jobPass() ? `<p class="fine"><b>${PLAN.JOB_MONTHLY}</b> after your free month — cancel any time on Whop.</p>`
    : collectionPass() ? (PLAN.COLLECTION_MONTHLY ? `<p class="fine"><b>${PLAN.COLLECTION_MONTHLY}</b> after your free month — cancel any time on Whop.</p>` : `<p class="fine">Collection Hub's own plan opens soon.</p>`)
    : newHubPass() ? (npHub().url ? `<p class="fine"><b>${esc(npHub().price)}</b> after your free month${npHub().once ? " — pay once, it's yours" : " — cancel any time on Whop"}.</p>` : `<p class="fine">${esc(npHub().name)}'s own plan opens soon.</p>`)
    : moneyPass() ? `<p class="fine"><b>${PLAN.MONEY_MONTHLY}</b> — 30 days free, cancel any time on Whop.</p>`
    : autoPass() ? `<p class="fine"><b>${PLAN.AUTO_MONTHLY}</b> — 30 days free, cancel any time on Whop.</p>`
    : cruisePass() ? `<p class="fine"><b>${PLAN.CRUISE_YEARLY}</b> — every cruise you take that year.</p>`
    : tripPass() ? `<p class="fine"><b>${PLAN.TRIP_YEARLY}</b> — every trip you take that year.</p>` : `<p class="fine"><b>${PLAN.MONTHLY}</b> or <b>${PLAN.YEARLY}</b>.</p>`;
  const buyUrl = STORE_MODE ? "" : familyPass() ? PLAN.FAMILY_CHECKOUT_URL : cookingPass() ? PLAN.COOKING_CHECKOUT_URL : jobPass() ? PLAN.JOB_CHECKOUT_URL : collectionPass() ? PLAN.COLLECTION_CHECKOUT_URL : newHubPass() ? npHub().url : moneyPass() ? PLAN.MONEY_CHECKOUT_URL : autoPass() ? PLAN.AUTO_CHECKOUT_URL : cruisePass() ? PLAN.CRUISE_CHECKOUT_URL : tripPass() ? PLAN.TRIP_CHECKOUT_URL : PLAN.WHOP_CHECKOUT_URL;
  // v1.58b: where Calendar sync / backup stand - paused (this phone isn't Pro now) or ending soon (plan set not to renew)
  const ends = proEndsIn(), uses = S.gcal.connected || S.sync.on || sheetOn(), r = lapsedRec(), w = syncWhat();
  const syncLine = syncPaused() ? `<p class="fine" style="margin-top:0">⏸ <b>${w.say} ${w.many ? "are" : "is"} paused.</b> Your info is safe — on this phone${w.many ? " and in your Google Drive, and restoring a backup still works" : ", and the sheet stays in your Google Drive"}. ${!STORE_MODE && r.buyer && !r.ok ? `Renew ${esc(lapsedName(r))}, then tap Unlock below` : "Tap Unlock below"} and ${w.many ? "they pick up where they left off" : "it picks up where it left off"}.</p>`
    : ends < 0 ? "" : STORE_MODE ? (uses ? `<p class="fine" style="margin-top:0">⏳ ${w.say} ${w.many ? "end" : "ends"} ${proEndsWhen(ends)} on this phone.</p>` : "")
    : `<p class="fine" style="margin-top:0">⏳ <b>Ends ${proEndsWhen(ends)}</b> — it's set not to renew. Renew on Whop to keep ${uses ? (w.many ? `automatic ${w.say}` : "your Google Sheet up to date") : "it"}.</p>`;
  const payLine = proPayBad() ? `<p class="fine" style="margin-top:0">💳 <b>Your last payment didn't go through.</b> Update your card on Whop to keep ${esc(lapsedName(proEndsRec()))} on. Your info is safe.</p><div class="foot-actions">${proManage("Update my card")}</div>` : "";
  g.innerHTML = `<h3>⭐ ${proName()}</h3>` + payLine + syncLine + (ownerPhone()
    ? `<div class="leg"><span>✅ Pro — this is the owner's phone</span></div>`
    : proViaDayHub() || proCopyOfDay()
    ? `<div class="leg"><span>✅ Included with your ${PLAN.NAME} on this phone</span></div>
       <div class="foot-actions"><button class="btn sm ghost" data-pro="check">Check now</button></div>
       <p class="fine" style="margin-top:6px">To take it off this phone, use Remove in Day Hub: ⚙ → ${PLAN.NAME}.</p>`
    : (familyPass() ? typeof fhBought === "function" && fhBought() : isPro())
    ? `<div class="leg"><span>✅ ${p.product === "dayhub" && hubPass() && !familyPass() ? `Included with ${PLAN.NAME}` : `${proName()} is on`} · ${who} · checked ${prettyDate(ymd(new Date(p.checked)))}</span></div>
       <div class="foot-actions"><button class="btn sm ghost" data-pro="check">Check now</button>${p.status === "friend" ? "" : proManage()}<button class="btn sm ghost" data-pro="remove">Remove from this phone</button></div>
       <p class="fine" style="margin-top:6px">${familyPass() ? `Your whole family is covered. Your own purchase can sit on up to ${PLAN.MAX_PHONES} of your phones.` : `One purchase works on up to ${PLAN.MAX_PHONES} phones.`} Removing it here frees this phone's spot${iosAlone() ? "" : " and takes it off every Hub on this phone"}.</p>`
    : STORE_MODE                                                    // v1.50 Play Store app: no price, no buy, no Whop
    ? what + `<p class="fine">Already have ${proName()}? Enter your email to unlock it on this phone.</p>
       <form class="inline-add" data-proform="1"><input name="key" type="text" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="Your email" value="${who}" autocomplete="email" required><button class="btn sm">Unlock</button></form>`
    : what + price +
      (buyUrl ? `<a class="btn sm" href="${esc(buyUrl)}" target="_blank" rel="noopener">Get ${proName()}</a>`
        : `<p class="fine">Coming soon.</p>`) +
      `<ol class="steps"><li>Buy ${proName()} on Whop.</li><li>Enter the <b>email you used on Whop</b> below and tap <b>Unlock</b>.</li></ol>
       <form class="inline-add" data-proform="1"><input name="key" type="text" inputmode="email" autocapitalize="off" spellcheck="false" placeholder="Email you used on Whop" value="${who}" autocomplete="email" required><button class="btn sm">Unlock</button></form>
       <p class="fine" style="margin-top:6px">Bought with a different sign-in? Your Whop membership id (starts with <b>mem_</b>, on your Whop purchase page) works too. ${familyPass() ? "You only do this on your own phone; everyone you invite is covered." : `Works on up to ${PLAN.MAX_PHONES} phones.`}</p>`) +
    (PRO_MSG ? `<p class="fine" style="margin-top:6px">${esc(PRO_MSG)}</p>` : "") + codeHtml("pro");
}
function unlockPro(buyer) {
  PRO_MSG = "Checking…"; drawProBox();
  verifyPro(buyer).then(ok => { const st = proState().status || "";
      if (!ok && st === "needs code") { PRO_MSG = ""; askCode(buyer, "pro"); return; }   // v1.27
      PRO_MSG = ok ? "" : /phones/.test(st) ? `It's already on ${PLAN.MAX_PHONES} phones — tap Remove from this phone on one of them, then try again.`
        : proViaDayHub() || proCopyOfDay() ? "That didn't check out here. Open Day Hub and tap Check now there."          // this box has no email to change
        : `No active ${familyPass() ? `${proName()} purchase` : hubPass() ? `${proName()} or ${PLAN.NAME}` : PLAN.NAME} found for that — use the email you bought with${STORE_MODE ? "" : " on Whop"} (or your mem_ membership id).`;
      if (ok && familyPass() && typeof fhBought === "function" && !fhBought()) PRO_MSG = `That email has ${PLAN.NAME}, which doesn't include ${proName()}. Use the email you bought ${proName()} with.`;
      if (ok && familyPass() && typeof fhsPaidNow === "function") fhsPaidNow();          // v1.59.1 Family Hub: the whole family is covered
      drawProBox(); drawAiBox(); render();
      if (ok && !proWelcomeBack()) toast(STORE_MODE ? "⭐ Unlocked on this phone" : `⭐ ${lapsedName(proState())} unlocked`); })
    .catch(e => { PRO_MSG = "Couldn't reach the check — try again in a minute. (" + e.message + ")"; drawProBox(); });
}

// v0.40 - Owner switches: tap the version line 7 times. Flips a switch on THIS
// phone only, to try a feature before it goes on for everyone (features.js).
let OWNER_OPEN = false, VER_TAPS = [];
const OWNER_ROWS = [["PRO_GATE", "Pro gate — free vs Pro"], ["AI_PUBLIC", "AI for Whop-key holders"], ["GMAIL", "Gmail → plans"],
  ["STORE", "Google Play link"], ["CRUISE_PASS", "Cruise Hub Pass ($9.99/yr)"], ["TRIP_PASS", "Trip Hub Pass ($9.99/yr)"], ["AI_CREDITS", "Hub AI Credits (packs)"], ["HOME_VALUE", "Home Hub: Hub Predicted Value"], ["AUTO_PASS", "Auto Hub Pro ($2.99/mo)"], ["MONEY_PASS", "Money Hub Pro ($2.99/mo)"], ["CHALLENGES", "Health Hub: friend step challenges"], ["FAMILY_SYNC", "Family Hub: sharing between phones"], ["FAMILY_PASS", "Family Hub: $25 purchase + trial pause"], ["OWNER", "Count this phone as Pro"]];
// v0.46 HUB FAMILY (Scott 10/4): separate apps that work together. The steps
// are in the box (Scott 10/2: every setting carries its own easy setup).
// The switch for another Hub's trips, and how to link two phones that keep apps apart.
const FAM_TRIPS = (state, sd) => `<ul class="card-list"><li><span>See my ${SIB.name} trips here</span><input type="checkbox" data-fam="1" ${S.family ? "checked" : ""} aria-label="Link with ${SIB.name}"></li></ul>
    <p class="fine" style="margin-top:6px"><b>${state}</b> ${APP_NAME} and ${SIB.name} are separate apps that work together: a trip planned in one shows in the other's schedule, morning brief, reminders and bills. Each app keeps its own data — ${APP_NAME} never changes ${SIB.name}'s.${STORE_MODE ? "" : " One Pro purchase unlocks both."}</p>
    ${S.family && !(sd && sd.src === "phone") ? `<p class="fine"><b>Phone that keeps each app apart (iPhone)? Link through backup${STORE_MODE ? "" : " (Pro)"}:</b></p>
      <ol class="steps"><li>Here in ${APP_NAME}: ⚙ → <b>Backup & sync</b> → <b>Back up to my Google Drive</b>.</li>
      <li>Open ${SIB.name} → ⚙ → <b>Backup & sync</b> → the same button, the <b>same Google account</b>.</li>
      <li>Done — each app shows the other's trips after its next backup.</li></ol>` : ""}`;
function drawFamBox() {
  const g = document.getElementById("famBox"); if (!g) return;
  const sd = S.family ? sibData() : null, n = sd ? sd.trips.length : 0;
  const state = !S.family ? `Off — ${APP_NAME} keeps to itself.`
    : sd && sd.src === "phone" ? `✓ Linked — ${SIB.name} is on this phone${n ? ` (${n} trip${n === 1 ? "" : "s"})` : ""}.`
    : sd ? `✓ Linked through your Google Drive backup${n ? ` (${n} trip${n === 1 ? "" : "s"} from ${SIB.name})` : ""}.`
    : `Waiting for ${SIB.name}.`;
  const famLink = MODE !== "money" ? FAM_TRIPS(state, sd) : `<ul class="card-list"><li><span>Count my other Hubs here</span><input type="checkbox" data-fam="1" ${S.family ? "checked" : ""} aria-label="Count my other Hubs"></li></ul>
    <p class="fine" style="margin-top:6px">Money Hub reads Auto Hub and Home Hub costs and Day Hub trip payments from this phone. It never changes them.</p>`;
  g.innerHTML = `<h3>${SIB.icon} Hub family</h3>
    ${famLink}${typeof hlSettingsHtml === "function" ? hlSettingsHtml() : ""}
    <a class="btn sm ghost" href="${esc(hubHref(SIB.url))}" data-famopen="1">Open ${SIB.name}</a>
    ${typeof hcShow !== "function" ? "" : MODE === "auto" ? `<button class="btn sm" data-hcopen="1" style="margin-left:6px">🔗 Hub Connections</button>`
      : `<p class="fine" style="margin-top:6px">On this phone the switch above also lets ${APP_NAME} read your car records from Auto Hub.</p>`}
    <h3 style="margin-top:14px">More from the Hub family</h3>${hubRows()}`;
}
function drawOwnerBox() {
  const g = document.getElementById("ownerBox"); if (!g) return;
  g.hidden = !OWNER_OPEN; if (g.hidden) { g.innerHTML = ""; return; }
  const o = ownerSwitches();
  g.innerHTML = `<h3>🔧 Owner switches</h3><p class="fine" style="margin-top:0">This phone only. Turning one on for everyone is a change in features.js.</p>
    <ul class="card-list">${OWNER_ROWS.map(([k, l]) => `<li><span>${l}${SWITCHES[k] ? " <span class=\"tag\">on for everyone</span>" : ""}</span>
      <input type="checkbox" data-owner="${k}" ${SWITCHES[k] || o[k] ? "checked" : ""} ${SWITCHES[k] ? "disabled" : ""} aria-label="${l}"></li>`).join("")}</ul>`;
}

// Setup steps for the PHONE side (Scott 10/2: settings make setup as easy as
// possible). Shows this phone's steps first; the other kind is one tap away.
function phoneCalSteps(own) {                              // own = the items are on My Hubs (v2.08), not on their main calendar
  const tick = own ? "make sure <b>My Hubs</b> is ticked" : "make sure your Google calendar is ticked";
  const samsung = `<b>Samsung / Android</b><ol>
    <li>Open your phone's <b>Settings</b> → <b>Accounts and backup</b> → <b>Manage accounts</b>.</li>
    <li>Tap your Google account → <b>Sync account</b> → turn <b>Calendar</b> on.</li>
    <li><b>Samsung Calendar:</b> ☰ menu → <b>Manage calendars</b> → ${tick}.</li>
    <li><b>Google Calendar app:</b> ☰ menu → under your account, ${tick}.</li></ol>`;
  const iphone = `<b>iPhone</b><ol>
    <li>Open <b>Settings</b> → <b>Calendar</b> → <b>Accounts</b> → <b>Add Account</b> → <b>Google</b>.</li>
    <li>Sign in, then turn <b>Calendars</b> on → <b>Save</b>.</li>
    <li>Open the <b>Calendar</b> app → <b>Calendars</b> at the bottom → ${tick}.</li></ol>`;
  return `${isIOS() ? iphone + samsung : samsung + iphone}
    ${own ? `<p class="fine"><b>Something shows twice?</b> Before December 2026 the Hubs put their items on your main calendar. If any are still there, you can delete those.</p>` : ""}
    <p class="fine">Test it: add any event in ${APP_NAME} — within a minute it's in your phone's calendar.
    Google lets ${APP_NAME} stay signed in for about an hour; after that, changes wait for one tap on <b>🔄 Sync Google Calendar</b>.</p>`;
}
function drawCardList() {
  document.getElementById("cardList").innerHTML = cardOrder().map(k => `<li><span>${CARDS[k].icon} ${CARDS[k].title}</span>
    <button class="x" data-move="${k}" data-dir="top" aria-label="Move to top">⤒</button>
    <button class="x" data-move="${k}" data-dir="-1" aria-label="Move up">▲</button>
    <button class="x" data-move="${k}" data-dir="1" aria-label="Move down">▼</button>
    <input type="checkbox" data-show="${k}" ${S.hidden.includes(k) ? "" : "checked"} aria-label="Show ${CARDS[k].title}"></li>`).join("") +
    (S.order ? `<li class="reset-order"><button class="btn sm ghost" data-orderreset="1">Back to the standard order</button></li>` : "");
}
function moveCard(k, dir) {
  const o = cardOrder(); const i = o.indexOf(k);
  if (dir === "top") { o.splice(i, 1); o.unshift(k); }
  else { const j = i + Number(dir); if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; }
  S.order = o; save(); drawCardList(); render();
}
function closeSettings() {
  const city = document.getElementById("setCity").value.trim();
  const pack = document.getElementById("setPack").value;
  const changed = city !== S.city || pack !== S.pack;
  S.name = document.getElementById("setName").value.trim();
  S.city = city; S.pack = pack; save();
  document.getElementById("sheet").classList.add("hidden");
  if (changed) WXDATA = null;
  render();
  if (changed) loadWeather();
}

// --------------------------------------------------------------- start
S = load();
loadTokens();
takeRedirectToken();
const RENEWING = autoRenew();                                   // hops to Google and straight back
// HUB CONNECTIONS (v1.58.10, Scott's 11/04 Auto Hub list; 11/05 "cont"): Day Hub and Trip Hub READ Auto Hub's records on this
// phone and show them; nothing is copied or written. The code is hubconnect.js (+ auto.js's math where it isn't loaded), fetched only
// when it's on. v1.58.11: ON for every phone (Scott 11/06: "go"); Day and Trip Hub fetch it only where Auto Hub's records are
// on this phone, so a phone without Auto Hub downloads nothing new. HC_ON = false would put it back to owner phones only.
// Each Hub's own Settings -> Hub family (S.family) turns it off there.
const HC_ON = true;                  // THE SWITCH: ON for every phone (Scott 11/06: "go"); false = only a phone holding Scott Hub or the owner mark
function hcOn() {
  try { return !!S && S.family !== false && (HC_ON || !!localStorage.getItem("scotthub.k") || localStorage.getItem("dayhub.ownerok") === "1"); } catch (e) { return false; }
}
// v1.79 ✨ PAGE HELPERS (Scott 11/27: "should be a staple of what we do better", "yup and just make pages use it in cool helpful way"):
// hubai.js - the ✨ buttons on the paid Hubs' pages - fetched once, like tour.js, so no Hub's own site files change. Pages draw their
// buttons once it's here (render runs again when it arrives). Free and trial phones see the buttons too; tapping says where AI comes from.
const HX_HUBS = ["auto", "money", "cooking", "job", "cruise", "trip", "family"];
let HX_LOAD = null;
function hxLoad() {
  if (HX_LOAD || typeof document === "undefined" || !HX_HUBS.includes(MODE)) return;
  HX_LOAD = new Promise(ok => { const s = document.createElement("script"); s.src = new URL("hubai.js?v=" + VERSION, BASE_URL).href; s.onload = s.onerror = () => ok(); document.head.appendChild(s); })
    .then(() => { if (typeof hxBlock !== "function") { HX_LOAD = null; return; } try { render(); } catch (e) { /* the next draw shows them */ } });
}
let HC_LOAD = null;
function hcLoad() {
  if (HC_LOAD || !["day", "trip", "auto"].includes(MODE) || !hcOn()) return;
  try { if (MODE !== "auto" && !localStorage.getItem("autohub.v1")) return; } catch (e) { return; }   // no Auto Hub here: nothing to read, nothing downloaded
  const add = f => new Promise(ok => { const s = document.createElement("script"); s.src = new URL(f, BASE_URL).href; s.onload = s.onerror = () => ok(); document.head.appendChild(s); });
  // hubconnect.js only once auto.js's math is really here: without it every car would read as "nothing due"
  HC_LOAD = (typeof carDue === "function" ? Promise.resolve() : add("auto.js")).then(() => typeof carDue === "function" ? add("hubconnect.js") : null)
    .then(() => { if (typeof hcShow !== "function") HC_LOAD = null; try { render(); } catch (e) { /* the next draw shows it */ } });   // a failed load tries again next time
}
// v2.14 LINKS BETWEEN THE HUBS (hublinks.js, Scott 12/13 "build both of those plans too"): a Hub that can show another Hub's dates fetches it,
// and only where one of those Hubs has been used on this phone. HL_KEYS = which records each Hub can read.
const HL_KEYS = { day: ["triphub.v1", "jobhub.v1", "familyhub.v1", "pethub.v1", "dayhub.wait.v1"], money: ["triphub.v1", "cruisehub.v1", "homehub.v1", "collectionhub.v1"],
  trip: ["autohub.v1"], pet: ["triphub.v1", "cruisehub.v1"], cooking: ["familyhub.v1", "dayhub.v1"], universe: ["pethub.v1", "cookinghub.v1", "collectionhub.v1"],   // v2.16
  family: ["familyhub.wait.v1"] };                                            // groceries sent from Cooking Hub (Day Hub's: dayhub.wait.v1)
let HL_LOAD = null;
const HL_OPEN = Date.now();                                             // when this window opened (hublinks.js may come much later)
function hlLoad() {
  if (typeof hlPickup === "function") hlPickup();                              // v2.16 groceries waiting from Cooking Hub
  if (HL_LOAD || !HL_KEYS[MODE] || !S || S.family === false) return;
  try { if (!HL_KEYS[MODE].some(k => localStorage.getItem(k))) return; } catch (e) { return; }
  HL_LOAD = new Promise(ok => { const s = document.createElement("script"); s.src = new URL("hublinks.js?v=" + VERSION, BASE_URL).href; s.onload = s.onerror = () => ok(); document.head.appendChild(s); })
    .then(() => { if (typeof hlOn !== "function") { HL_LOAD = null; return; } const a = document.activeElement;
      if (a && a.closest && a.closest("#cards") && a.matches("input, textarea, select")) return;                       // never empty a half-filled form: the next draw shows it
      try { render(); const g = document.getElementById("sheet"); if (g && !g.classList.contains("hidden")) drawFamBox(); } catch (e) { /* the next draw shows it */ } });   // a failed load tries again next time
}
// What's new, then (once that is put away) the question about another Hub on this phone.
const homeNews = () => { const n = whatsNewHtml(); return (n || (typeof hlAskHtml === "function" ? hlAskHtml() : "")) + (typeof hlHomeHtml === "function" ? hlHomeHtml() : ""); };   // v2.16 + the car before a road trip, the sitter sheet
// v1.62 NEW ON TV - FROM MARVEL MAGIC (Scott 11/14: shows plugged in any of our apps come from Marvel Magic): magicfeed.js, fetched for
// Day, Family and Money Hub only and never in the Google Play apps (store mode: Marvel Magic has its own membership).
let MF_LOAD = null;
function mfLoad() {
  if (MF_LOAD || STORE_MODE || !["day", "family", "money"].includes(MODE)) return;
  MF_LOAD = new Promise(ok => { const s = document.createElement("script"); s.src = new URL("magicfeed.js", BASE_URL).href; s.onload = s.onerror = () => ok(); document.head.appendChild(s); })
    .then(() => { if (typeof mfShows !== "function") { MF_LOAD = null; return; }   // a failed load tries again on the next open
      try { if (!mfTyping(document.getElementById("cards"))) render(); } catch (e) { /* the next draw shows it */ } });   // never empty a half-filled form
}
// If saved data still breaks the first draw, never leave a blank screen with
// the Erase button out of reach: offer to save the raw data, then start fresh.
try { render(); }
catch (e) {
  console.warn("Day Hub could not draw saved data", e);
  document.getElementById("cards").innerHTML = `<section class="card"><h3>Something in your saved data won't open</h3><div class="body">
    <p>Save a copy first, then start fresh. Nothing is erased until you tap Start fresh.</p>
    <div class="foot-actions"><button class="btn sm" id="bootSave">Save a copy</button><button class="btn sm ghost" id="bootReset">Start fresh</button></div></div></section>`;
  document.getElementById("bootSave").onclick = () => { const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([localStorage.getItem(STORE) || ""], { type: "application/json" }));
    a.download = `${APP_ID}-saved-data.json`; document.body.appendChild(a); a.click(); };
  document.getElementById("bootReset").onclick = () => { S = blank(); SAVED_RAW = null; saveLocal(); if (sheetOn()) sheetSet({ hold: 1, sent: "" }); location.reload(); };   // v2.12: the Google Sheet may be the only copy left
}
hcLoad();
hlLoad();                                                              // v2.14 the links between the Hubs (hublinks.js)
mfLoad();
mbLoad();                                                              // v2.09 the Marvel Bar's own file (marvelbar.js)
loadWeather();
recheckPro();
// v1.31 (store audit S6): the 7 taps open Owner switches only on the owner's phone - one that has checked the
// relay passphrase (dayhub.ownerok is set when it does) - so a customer can't stumble on "Count this phone as Pro".
const ownerOk = () => { try { return !!aiPass() || localStorage.getItem("dayhub.ownerok") === "1"; } catch (e) { return false; } };
document.getElementById("ver").addEventListener("click", () => {
  if (!ownerOk()) return;
  const now = Date.now(); VER_TAPS = VER_TAPS.filter(x => now - x < 4000).concat(now);
  if (VER_TAPS.length >= 7) { VER_TAPS = []; OWNER_OPEN = !OWNER_OPEN; drawOwnerBox();
    if (OWNER_OPEN) document.getElementById("ownerBox").scrollIntoView({ behavior: "smooth", block: "center" }); }
});
setInterval(tick, 10000);
// v0.61: show / clear the Offline pill the moment the connection changes
window.addEventListener("online", () => { render(); loadWeather(); });
window.addEventListener("offline", () => render());
// Once a minute: move the NOW line and the chips - unless someone is typing.
setInterval(() => { const a = document.activeElement;
  if (!a || !/INPUT|SELECT|TEXTAREA/.test(a.tagName)) render(); }, 60000);
setInterval(loadWeather, 30 * 60000);
setInterval(checkReminders, 30000);
updDone();                                                            // v1.58.15 just updated: say so
checkUpdate();
setInterval(checkUpdate, 30 * 60000);
setInterval(() => { if (S.mail.on && mReady()) scanMail(); }, 20 * 60000);
checkReminders();
if (!RENEWING) { syncOnOpen(true); if (MODE !== "senior" && MODE !== "grant" && MODE !== "legacy" && MODE !== "tool" && MODE !== "savings" && MODE !== "emergency" && MODE !== "repair") { maybeBrief(); hubPanOpen(); tourMaybe(); } }     // v1.59.2 opens on the art, then glides to the useful part; v1.68 a Hub's first open: the tour
document.addEventListener("visibilitychange", () => { if (!document.hidden) { if (typeof hlPickup === "function") hlPickup(); loadTokens(); if (autoRenew()) return; recheckPro(); VIEW = today(); render(); checkReminders(); syncOnOpen(); if (MODE !== "senior" && MODE !== "grant" && MODE !== "legacy" && MODE !== "tool" && MODE !== "savings" && MODE !== "emergency" && MODE !== "repair") maybeBrief(); hcLoad(); hlLoad(); mfLoad(); if (Date.now() - UPD_ASKED > 60000) checkUpdate(); } });   // v1.59.4 an app reopened from memory asks too (Scott 11/08: "dont see updates coming across all my apps")
if ("serviceWorker" in navigator) navigator.serviceWorker.register(new URL("sw.js", HOME_URL)).catch(() => {});

// VOICE FILL (Scott 11/24: "all aps must have microphone to right on any box for use to voice fill any input box all apps old and new";
// switch VOICE_FILL): voicefill.js puts a mic at the right end of every typing box. Loaded here, so no Hub's index.html or sw.js needs it -
// the offline worker keeps a copy after the first open with a connection, like tour.js. The same file serves the non-Hub apps.
// SEND AN APP (same night: "all apps at bottom of app list need to be able to forward app install to anyone but sending them to app on whop";
// switch APP_SEND): appsend.js fills the last row of the Hub family list (appSendSlot in hubRows), shared with the other apps' lists too.
(function voiceFillLoad() {
  try {
    for (const [sw, file, ready] of [["VOICE_FILL", "voicefill.js", "__voiceFill"], ["APP_SEND", "appsend.js", "appSend"], ["GOOGLE_SHEET", "sheets.js", "__sheets"], ["DOWNLOAD_COUNT", "downloads.js", "__downloads"]]) {
      if (typeof switchOn !== "function" || !switchOn(sw) || window[ready] || (file === "sheets.js" && !sheetHas())) continue;   // v2.07 the Google Sheet: only in the Hubs that have one (SHEET_HUBS)
      const s = document.createElement("script"); s.src = new URL(file + "?v=" + VERSION, BASE_URL).href; s.async = true;
      document.head.appendChild(s);
    }
  } catch (e) { /* never in the way */ }
})();

// WEB VISIT COUNT (Scott 11/21: "like to know how popular all our stuff is"; switch WEB_VISIT_COUNT). A Hub WEBSITE open in a browser
// adds one to UseMart's privacy-first visit counter (usemart.net/api/visit: no cookies, no IP kept, no account - only the site name,
// the page path and where the visitor came from). NEVER inside an installed app: the Play apps say "MarvelHubApp" in their user agent,
// and a Hub added to a home screen runs as "standalone" - both skip it, so the apps' "no analytics in the app" promise stays true.
// Only on the real github.io site (never a local copy or test page). Fire and forget - a failure is silent and never in the way.
(function webVisit() {
  try {
    if (typeof switchOn !== "function" || !switchOn("WEB_VISIT_COUNT")) return;
    if (!/\.github\.io$/.test(location.hostname)) return;
    if (/MarvelHubApp|; wv\)/.test(navigator.userAgent || "")) return;
    if ((window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true) return;
    const send = () => fetch("https://usemart.net/api/visit", { method: "POST", mode: "cors", credentials: "omit", keepalive: true,
      headers: { "content-type": "text/plain" },
      body: JSON.stringify({ site: location.pathname.split("/")[1] || "hubs", path: location.pathname, ref: document.referrer }) }).catch(() => {});
    if (document.readyState === "complete") send(); else window.addEventListener("load", send, { once: true });
  } catch (e) { /* never in the way */ }
})();
