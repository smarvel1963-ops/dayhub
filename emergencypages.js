/* SAVE AS: emergencypages.js · LOCATION: C:/MarvelApps/dayhub/emergencypages.js
 * EMERGENCY HUB - every page and popup (emergency.js has the data and what the buttons do). The look and the words follow Scott's 12/21 design
 * package "Rescue Red" (28 screens: C:/MarvelApps/docs/new_apps/from_scott_2026-12-21/emergency_hub/), with the person's own records in place of
 * the made-up examples. A page is EM_P.<name>(arg) -> its html. data-emgo="page:arg" goes to a page, data-emact="name:arg" does something (EM_ACT).
 * Every status is a color AND words. Never a percent, a score, or "ready" / "safe". The 911 line is information, never a button that dials. */
"use strict";
const EM_I = {
  home: '<path d="M3.5 11 12 3.5l8.5 7.5M6 9.5V20h4.5v-5.5h3V20H18V9.5"/>', check: '<circle cx="12" cy="12" r="8.5"/><path d="m8.2 12.3 2.6 2.6 5-5.4"/>', tick: '<path d="m4.5 12.5 5 5 10-11"/>',
  plus: '<path d="M12 4.5v15M4.5 12h15"/>', person: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c0-4.2 3.4-6.7 7.5-6.7s7.5 2.5 7.5 6.7"/>', log: '<path d="M6 3h12v18H6z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>', plan: '<path d="M6 3h8.5L19 7.5V21H6z"/><path d="M14 3v5h5M9 12.5h7M9 16.5h7"/>',
  cart: '<path d="M3 4h2.5l2 11h10l2-8H6.5"/><circle cx="9" cy="19" r="1.3"/><circle cx="17" cy="19" r="1.3"/>', doc: '<path d="M7 3h10v18H7z"/><path d="M10 8h4M10 12h4M10 16h2"/>',
  med: '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M12 8v8M8 12h8"/>', cloud: '<path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/>',
  paw: '<circle cx="7" cy="9.5" r="1.7"/><circle cx="10.8" cy="6.3" r="1.7"/><circle cx="15.2" cy="6.8" r="1.7"/><circle cx="18" cy="10.8" r="1.7"/><path d="M7.8 17.2c0-2.9 2-5 4.6-5s4.6 2.1 4.6 4.6c0 1.8-1.3 2.9-2.8 2.9-1 0-1.4-.5-2.3-.5s-1.4.6-2.3.6c-1.1 0-1.8-.8-1.8-2.6z"/>',
  car: '<path d="M4 16v-4l2-5h12l2 5v4zM4 16v2.5h3V16M17 16v2.5h3V16M4 12h16"/>', down: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4"/>',
  gear: '<path d="M10.3 2.8h3.4l.5 2.7 1.9 1.1 2.6-.9 1.7 2.9-2.1 1.8v2.2l2.1 1.8-1.7 2.9-2.6-.9-1.9 1.1-.5 2.7h-3.4l-.5-2.7-1.9-1.1-2.6.9-1.7-2.9 2.1-1.8v-2.2L3.6 8.6l1.7-2.9 2.6.9 1.9-1.1z"/><circle cx="12" cy="11.5" r="2.8"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>', back: '<path d="M19.5 12h-15M10.5 5.5 4 12l6.5 6.5"/>', chev: '<path d="m9 5 7 7-7 7"/>', out: '<path d="M10 4.5H4.5v15H19V14M13 4h7v7M20 4l-9.5 9.5"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>', warn: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.3v.1"/>',
  shield: '<path d="M12 3 4.5 6v6c0 4.5 3.2 7.5 7.5 9 4.3-1.5 7.5-4.5 7.5-9V6z"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .8-1 1.5v.5M12 16.8v.1"/>',
  star: '<path d="m12 3.5 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.9l-5.3 3 1.2-6L3.4 9.8l6-.7z"/>', send: '<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 13v7h14v-7"/>', flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  idea: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>', moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  trash: '<path d="M4.5 7h15M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>', pen: '<path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z"/>', print: '<path d="M7 8V3.5h10V8M7 17H4V8.5h16V17h-3M7 14h10v6.5H7z"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 2.8V7M16 2.8V7"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.8V12l3.8 2.4"/>',
  chat: '<path d="M3.5 5h17v11H11l-4.5 4v-4h-3z"/>', calc: '<path d="M5 2.8h14v18.4H5zM8.3 6h7.4v3.5H8.3z"/><path d="M8.6 13.3h.1M12 13.3h.1M15.4 13.3h.1M8.6 17.3h.1M12 17.3h.1M15.4 17.3h.1" stroke-width="2.8"/>',
  note: '<path d="M4.5 3.5h15v11l-5 6h-10zM14.5 20.5v-6h5M8 8h8M8 12h5"/>', people: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c0-3.4 2.7-5.5 6-5.5s6 2.1 6 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14c2.6.2 4.5 2 4.5 4.8"/>',
  phone: '<path d="M8 3.5h8v17H8z"/><path d="M11 17.5h2"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>', grid: '<path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z"/>',
  big: '<path d="M3 19 8.5 5 14 19M5 14.5h7M15 19l3-7.5L21 19M16 16.5h4"/>', refresh: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4v5h-5"/>', box: '<rect x="5" y="5" width="14" height="14" rx="2.5"/>'
};
// ------------------------------------------------------------ the pieces every page is made of
const emIc = (n, s = 22, w = 1.9) => `<svg class="em-i" style="width:${s / 16}rem;height:${s / 16}rem" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EM_I[n] || EM_I.star}</svg>`;
const emAt = o => `${o.go ? ` data-emgo="${esc(o.go)}"` : ""}${o.act ? ` data-emact="${esc(o.act)}"` : ""}${o.x ? " " + o.x : ""}`;
const EM_911 = "https://www.911.gov/calling-911/";
const em911 = () => `<section class="em-911" role="note"><div><b>Immediate emergency in the U.S.? Call 911 from your phone.</b><p>This organizer does not contact responders or monitor safety.</p></div><a href="${EM_911}" target="_blank" rel="noopener">911.gov (official) ${emIc("out", 16)}</a></section>`;
const emHead = (t, sub = "", add = null) => `<div class="em-hd"><div><p class="em-eye">Emergency Hub</p><h1>${esc(t)}</h1>${sub ? `<p class="em-sub">${esc(sub)}</p>` : ""}</div>${add ? `<button type="button" class="em-btn add"${emAt(add)}>${emIc("plus", 20, 2.2)}<span>${esc(add.t)}</span></button>` : ""}</div>`;
const emStat = (icon, n, label, tone = "") => `<div class="em-stat ${tone}">${emIc(icon, 22)}<b>${esc(String(n))}</b><span>${esc(label)}</span></div>`;
const emStats = (...s) => `<div class="em-stats">${s.join("")}</div>`;
const emCard = (inner, c = "") => `<section class="em-card ${c}">${inner}</section>`;
const emNote = (t, p, c = "") => `<section class="em-note ${c}"><b>${esc(t)}</b><p>${p}</p></section>`;
const emBtn = (icon, t, o = {}) => `<button type="button" class="em-btn ${o.c || ""}"${emAt(o)}>${icon ? emIc(icon, 22) : ""}<span>${esc(t)}</span></button>`;
const emB = (t, c = "") => `<span class="em-b ${c}">${esc(t)}</span>`;
const emLink = (icon, t, href, sub = "") => `<a class="em-row" href="${esc(href)}" target="_blank" rel="noopener">${emIc(icon, 22)}<span class="t">${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ""}</span>${emB("Official site")}${emIc("out", 18)}</a>`;
// A row: the main part opens it; an optional small button on the right does one thing (Mark reviewed, Mark done)
const emRow = (icon, t, o = {}) => { const main = o.go || o.act, tag = main ? "button" : "div";
  return `<div class="em-rw"><${tag}${tag === "button" ? ' type="button"' : ""} class="em-row"${emAt(o)}>${icon ? emIc(icon, 22) : ""}<span class="t">${esc(t)}${o.sub ? `<small>${esc(o.sub)}</small>` : ""}</span>${o.right || ""}${main && o.chev !== false ? `<span class="chev">${emIc("chev", 18)}</span>` : ""}</${tag}>${o.side || ""}</div>`; };
const emSide = (t, act, on = false) => `<button type="button" class="em-mini${on ? " on" : ""}" data-emact="${esc(act)}">${esc(t)}</button>`;
const emList = (...rows) => { const r = rows.filter(Boolean).join(""); return r ? `<div class="em-list">${r}</div>` : ""; };
const emSw = (t, on, act, sub = "") => `<button type="button" class="em-sw" role="switch" aria-checked="${!!on}" data-emact="${esc(act)}"><span class="t">${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ""}</span><u>${on ? "On" : "Off"}</u><em></em></button>`;
const emChips = (key, opts, cur, label) => `<div class="em-chips" role="group" aria-label="${esc(label)}">${opts.map(([v, t]) => `<button type="button" aria-pressed="${cur === v}" class="${cur === v ? "on" : ""}" data-emact="flt:${key}|${esc(v)}">${esc(t)}</button>`).join("")}</div>`;
const emFacts = kv => `<dl class="em-facts">${kv.filter(x => x && x[1]).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
const emEmpty = (t, add) => emCard(`<p>${esc(t)}</p>${add ? emBtn("plus", add.t, add) : ""}`, "empty");
const emRevd = r => r.rev ? (r.rev === today() ? "Reviewed today" : `Reviewed ${emDay(r.rev)}`) : "Not reviewed yet";
const emRevBtn = (kind, r) => emSide(r.rev === today() ? "Undo review" : "Mark reviewed", `rev:${kind}|${r.id}`, r.rev === today());
const emFieldH = x => {
  const id = "em_" + x.k, D = em(); let inp;
  if (x.t === "sel") inp = `<select id="${id}" data-emf="${x.k}">${x.o().map(o => { const [v, l] = emOpt(o); return `<option value="${esc(v)}">${esc(l)}</option>`; }).join("")}</select>`;
  else if (x.t === "who") return `<label for="${id}">${esc(x.l)}</label><div class="em-field"><select id="${id}" data-emf="who"><option value="">${D.people.length ? "Pick a person" : "No one yet: type a name below"}</option>${D.people.map(p => `<option value="${esc(p.id)}">${esc(p.n)}</option>`).join("")}</select></div>`
    + `<label for="em_nwho">Or type a new name</label><div class="em-field"><input id="em_nwho" data-emf="nwho" type="text" maxlength="40" autocomplete="off" placeholder="A first name is enough"></div>`;
  else if (x.t === "area") inp = `<textarea id="${id}" data-emf="${x.k}" rows="4" maxlength="${x.max || 400}"${x.ph ? ` placeholder="${esc(x.ph)}"` : ""} autocomplete="off"></textarea>`;
  else inp = `<input id="${id}" data-emf="${x.k}" type="${x.t === "date" ? "date" : "text"}"${x.t === "int" ? ' inputmode="numeric" maxlength="5"' : ` maxlength="${x.max || 120}"`}${x.past ? ` max="${today()}"` : ""}${x.ph ? ` placeholder="${esc(x.ph)}"` : ""}${x.list ? ' list="emPeople"' : ""} autocomplete="off">`;
  return `<label for="${id}">${esc(x.l)}</label><div class="em-field">${inp}</div>`;
};
const emPeopleList = () => `<datalist id="emPeople">${em().people.map(p => `<option value="${esc(p.n)}"></option>`).join("")}</datalist>`;
const emSearchBox = (k = "q", label = "Search checklist, contacts, supplies") => `<div class="em-search" role="search"><div class="em-field"><span class="lead">${emIc("search", 20)}</span><input id="em_${k}" data-emf="${k}" type="search" data-emhint data-ementer="find:${k}" placeholder="${esc(label)}" aria-label="Search" autocomplete="off" enterkeyhint="search"></div><ul class="em-hints"></ul></div>`;
const emBar = (done, all) => `<div class="em-prog" role="img" aria-label="${done} of ${all} done"><i style="width:${all ? Math.round(done / all * 100) : 0}%"></i></div>`;
const EM_TERMS = "Emergency Hub is a household planning organizer. It is not an emergency service: it never calls, texts or alerts anyone, has no live weather or alerts, never tracks a location and never says anyone is safe.";

// ------------------------------------------------------------ the frame: the side menu (computers), the top bar, the bottom bar (phones)
const EM_NAV = () => [[["home", "home", "Overview"], ["checklist", "check", "Readiness Checklist"]], [["contacts", "person", "Emergency Contacts"], ["checkins", "log", "Family Check-Ins"], ["places", "pin", "Meeting Places"], ["plans", "plan", "Emergency Plans"]],
  [["supplies", "cart", "Supply Inventory"], ["docs", "doc", "Document References"], ...(emMedOn() ? [["meds", "med", "Medical References"]] : [])], [["weather", "cloud", "Weather Resources"], ["pets", "paw", "Pet Plans"], ["cars", "car", "Vehicle Kits"]],
  [["offline", "down", "Offline Access"], ["reminders", "bell", "Reminders"], ["my-settings", "gear", "Settings"], ["more", "more", "More"]]];
const EM_TABS = [["home", "home", "Home"], ["checklist", "check", "Checklist"], ["supplies", "cart", "Supplies"], ["plans", "plan", "Plans"], ["more", "more", "More"]];
const EM_TAB_OF = { task: "checklist", supply: "supplies", plan: "plans" };
const emTabOf = p => p === "edit" ? (EM_TAB_OF[EM.arg.split(":")[0]] || "more") : ({ checklist: "checklist", supplies: "supplies", supply: "supplies", plans: "plans", plan: "plans", home: "home" })[p] || "more";
const emSideOf = p => p === "edit" ? ({ task: "checklist", contact: "contacts", checkin: "checkins", place: "places", plan: "plans", supply: "supplies", doc: "docs", med: "meds", pet: "pets", car: "cars", rem: "reminders", person: "my-settings" })[EM.arg.split(":")[0]] || ""
  : ({ plan: "plans", supply: "supplies", pet: "pets", car: "cars", household: "my-settings", review: "reminders" })[p] || p;
const EM_TITLE = { home: "Overview", checklist: "Readiness Checklist", contacts: "Emergency Contacts", checkins: "Family Check-Ins", places: "Meeting Places", plans: "Emergency Plans", plan: "Plan", supplies: "Supply Inventory", supply: "Supply",
  docs: "Document References", meds: "Medical References", weather: "Weather Resources", pets: "Pet Plans", pet: "Pet plan", cars: "Vehicle Kits", car: "Vehicle kit", offline: "Offline Access", reminders: "Reminders", review: "Review alerts",
  "my-settings": "Settings", search: "Search", more: "More", help: "Help", new: "What’s new", "send-app": "Send an app", ask: "Ask", household: "Household", edit: "Emergency Hub", welcome: "Emergency Hub" };
function emFrame(p, body) {
  const hi = em().set.hi, inert = EM.pop ? ' inert aria-hidden="true"' : "", side = emSideOf(p), tab = emTabOf(p);
  const nav = hi ? `<aside class="em-side"${inert}><div class="em-brand"><b>Emergency Hub</b><small>Marvel Corp</small></div><nav aria-label="Menu">${EM_NAV().map(g => `<div class="em-grp">${g.map(([k, i, t]) => `<button type="button" data-emgo="${k}"${side === k ? ' class="on" aria-current="page"' : ""}>${emIc(i, 20)}<span>${esc(t)}</span></button>`).join("")}</div>`).join("")}</nav><p class="em-own">On this phone</p></aside>` : "";
  const bar = `<header class="em-top">${!EM_TOP.test(p) ? `<button type="button" class="em-rd" data-emgo="back" aria-label="Go back">${emIc("back", 24, 2.2)}</button>` : "<span class=\"em-sp\"></span>"}<div class="em-logo"><b>Emergency Hub</b><small>Marvel Corp</small></div><p class="em-pt">${esc(EM_TITLE[p] || "Emergency Hub")}</p>`
    + (hi ? `<div class="em-topsearch">${emSearchBox("hq")}</div><button type="button" class="em-rd em-sbtn" data-emgo="search" aria-label="Search">${emIc("search", 24, 2.2)}</button>` : "<span class=\"em-sp\"></span>") + "</header>";
  const tabs = hi ? `<nav class="em-tabs" aria-label="Menu"${EM.pop ? " inert" : ""}><div class="em-in">${EM_TABS.map(([k, i, t]) => `<button type="button" data-emgo="${k}"${tab === k ? ' class="on" aria-current="page"' : ""}>${emIc(i, 24)}<span>${t}</span></button>`).join("")}</div></nav>` : "";
  return `<div class="em-wrap${hi ? "" : " solo"}">${nav}<main class="em-main"${inert}>${bar}<section class="em-s em-p-${p}">${body}</section>${emPeopleList()}</main></div>${tabs}`
    + (EM.pop ? `<section class="em-pop"><div class="em-sheet" role="dialog" aria-modal="true" aria-label="${esc(emPopName(EM.pop.k))}">${emPopHtml(EM.pop)}</div></section>` : "");
}

// ------------------------------------------------------------ every page
const EM_P = {
  welcome: () => `<div class="em-welcome"><p class="em-eye">Household preparedness</p><h1>Emergency Hub</h1><p class="em-sub">Be ready. Stay organized. Your household plan, contacts and supplies in one place.</p>`
    + em911() + `<img class="em-heroimg" src="kit.jpg" alt="An emergency kit on a counter: water, a flashlight, a phone charger, a rain jacket and a red first aid bag" width="1000" height="618">`
    + emCard("<h2>What it keeps for you</h2>" + emList(...[["check", "Your readiness checklist"], ["person", "Contacts, and where their numbers are kept"], ["cart", "Supplies, counted against your own targets"], ["plan", "Plans, meeting places and review days"], ["log", "Check-in notes you write yourself"]].map(([i, t]) => emRow(i, t))))
    + emNote("What it never does", "It never calls, texts or alerts anyone. It has no live weather and no alerts. It never tracks a location, and it never says anyone is safe.")
    + `<p class="em-fine em-ctr">Everything stays on this phone unless you turn on backup.</p>`
    + emBtn("check", "Start with 12 common planning tasks", { act: "start:starter" }) + emBtn("", "Start with an empty checklist", { act: "start", c: "ghost" }) + "</div>",
  // ---------------------------------------------------------- 1. overview
  home: () => { const D = em(), c = emDone(), below = D.supplies.filter(emBelow).length, open = D.tasks.filter(t => !t.done).slice(0, 3), med = emMedOn();
    return em911() + (typeof npTrialHtml === "function" ? npTrialHtml() : "") + `<section class="em-hero"><img src="hero.jpg" alt="" width="1600" height="533"><div class="em-hero-in"><p class="em-eye">Household preparedness</p><h1>Be ready. Stay organized.</h1><p>Review your household plan, essential contacts and supplies in one place.</p>${emBtn("", "Review checklist", { go: "checklist" })}</div></section>`
      + emStats(emStat("check", `${c.done} / ${c.all}`, "Checklist items completed"), emStat("person", D.contacts.length, "Contact references"), emStat("cart", below, "Supplies below your target", below ? "amber" : ""), emStat("bell", emOpenRems().length, "Open review reminders"))
      + `<div class="em-two">` + emCard(`<div class="em-ch"><h2>Readiness checklist</h2><button type="button" class="em-a" data-emgo="checklist">All tasks ${emIc("chev", 16)}</button></div>`
        + (c.all ? emBar(c.done, c.all) + `<p class="em-split"><span>Completed planning tasks</span><b>${c.done} of ${c.all}</b></p>` + (open.length ? emList(...open.map(t => emTaskRow(t))) : `<p>Every task on your list is done. Review it again when things change.</p>`)
          : `<p>Your checklist is empty.</p>` + emBtn("check", "Add 12 common planning tasks", { act: "starter" }) + emBtn("plus", "Add my own task", { go: "edit:task", c: "ghost" })))
      + emCard(`<div class="em-ch"><h2>Family check-in log</h2><button type="button" class="em-a" data-emgo="checkins">Open log ${emIc("chev", 16)}</button></div>`
        + (D.people.length ? emList(...D.people.slice(0, 4).map(p => { const L = emLast(p.id); return emRow("person", p.n, { go: "checkins", sub: L ? `${emStName(L.st)} · ${emDay(L.d)}` : "No note written yet", right: emB(L ? "Your note" : "No note", L ? "" : "dim") }); }))
          : `<p>Add the people in your household to keep check-in notes.</p>` + emBtn("plus", "Add a person", { go: "edit:person", c: "ghost" }))
        + emNote("Not live monitoring", "No location, no confirmation that anyone is safe, and no automatic updates. These are notes you write."), "") + "</div>"
      + `<div class="em-tools">${[["contacts", "person", "Contacts", "Who to reach"], ["places", "pin", "Meeting places", "Where to meet"], ["supplies", "cart", "Supplies", "Review quantities"], ["docs", "doc", "Documents", "Where papers are kept"],
        ["weather", "cloud", "Weather resources", "Official links"], ["pets", "paw", "Pet plans", "Care and carriers"], ["cars", "car", "Vehicle kits", "Kit checklists"], ["offline", "down", "Offline copy", "Print or keep a summary"], ...(med ? [["meds", "med", "Medical references", "Where cards are kept"]] : []), ["reminders", "bell", "Reminders", "Review days"]]
        .map(([go, i, t, s]) => `<button type="button" class="em-tool" data-emgo="${go}">${emIc(i, 24)}<span><b>${esc(t)}</b><small>${esc(s)}</small></span></button>`).join("")}</div>`
      + emNote("Checklist completion is not a safety rating", "It counts your own tasks. Make the list fit your household, and use official guidance from Ready.gov."); },
  // ---------------------------------------------------------- 2-3. checklist
  checklist: () => { const D = em(), c = emDone(), f = EM.flt.checklist, L = D.tasks.filter(t => f === "all" || (f === "open" ? !t.done : f === "done" ? !!t.done : t.cat === f));
    return emHead("Readiness checklist", "Track your own household planning tasks. Not a guarantee of safety.", { t: "Add task", go: "edit:task" })
      + emStats(emStat("check", c.done, "Completed"), emStat("box", c.all - c.done, "Open planning tasks"), emStat("log", c.all, "Total checklist items"))
      + (c.all ? emCard("<h2>Your checklist</h2>" + emBar(c.done, c.all) + emChips("checklist", [["all", "All"], ["open", "Open"], ["done", "Completed"], ...EM_CATS.map(x => [x, x])], f, "Show")
          + (L.length ? emList(...L.map(t => emTaskRow(t, true))) : "<p>None here right now.</p>"))
        : emEmpty("Your checklist is empty. Start with common planning tasks, or add your own.", { act: "starter", t: "Add 12 common planning tasks" }) + emBtn("plus", "Add my own task", { go: "edit:task", c: "ghost" }))
      + emNote("Make it yours", `Change any task to fit your household. Ready.gov has official lists to start from: <a href="https://www.ready.gov/plan" target="_blank" rel="noopener">ready.gov/plan</a>.`); },
  // ---------------------------------------------------------- 4-5. contacts
  contacts: () => { const C = em().contacts;
    return emHead("Emergency contacts", "Who to reach, and where their number is kept. Nothing here calls or texts anyone.", { t: "Add contact", go: "edit:contact" }) + em911()
      + emStats(emStat("person", C.length, "Contact references"), emStat("home", C.filter(x => x.role === "Household").length, "Household"), emStat("people", C.filter(x => x.role === "Out-of-area contact").length, "Out-of-area"))
      + (C.length ? emList(...C.map(x => emRow("person", x.n, { go: `edit:contact:${x.id}`, sub: [x.role, x.ref, emRevd(x)].filter(Boolean).join(" · "), side: emRevBtn("contact", x) })))
        : emEmpty("No contacts yet. Add who to reach: family, an out-of-area contact, the utility company, the vet.", { go: "edit:contact", t: "Add a contact" }))
      + emNote("Your own list", "Check each number on its own source now and then, and keep a paper copy. Emergency Hub never dials or messages anyone."); },
  // ---------------------------------------------------------- 6-7. check-ins
  checkins: () => { const D = em(), H = D.checkins.slice().sort((a, b) => (a.d + (a.at || 0)) < (b.d + (b.at || 0)) ? 1 : -1).slice(0, 40);
    return emHead("Family check-in log", "Write down a message you got, or a follow-up to do. Not a live safety or location service.", { t: "Log check-in", go: "edit:checkin" })
      + (D.people.length ? `<div class="em-people">${D.people.map(p => { const L = emLast(p.id); return emCard(`<h3>${esc(p.n)}</h3><p class="em-fine">${L ? `${esc(emStName(L.st))} · ${esc(emDay(L.d))}` : "No note written yet"}</p>${emB(L ? "Your note" : "No note", L ? "" : "dim")}` + emBtn("pen", "Log update", { act: `logfor:${p.id}`, c: "ghost" }), "em-pcard"); }).join("")}</div>`
        : emEmpty("Add the people in your household first. A first name is enough.", { go: "edit:person", t: "Add a person" }))
      + (D.people.length ? emBtn("people", "Household names", { go: "household", c: "ghost" }) : "")
      + (H.length ? `<h2 class="em-h2">Notes you wrote</h2>` + emList(...H.map(c => { const p = emPerson(c.who); return emRow("log", `${p ? p.n : "Someone"}: ${emStName(c.st)}`, { go: `edit:checkin:${c.id}`, sub: [emDay(c.d), c.note].filter(Boolean).join(" · ") }); })) : "")
      + emNote("No note doesn’t mean danger, or safety", "Emergency Hub can’t reach anyone, confirm a check-in or find a location. In an emergency in the U.S., call 911 from your phone."); },
  // ---------------------------------------------------------- 8-9. meeting places
  places: () => { const P = em().places;
    return emHead("Meeting places", "Plan where your household meets, ahead of time.", { t: "Add meeting place", go: "edit:place" })
      + (P.length ? emList(...P.map(x => emRow("pin", x.n, { go: `edit:place:${x.id}`, sub: [x.kind, x.ref, emRevd(x)].filter(Boolean).join(" · "), side: emRevBtn("place", x) })))
        : emEmpty("No meeting places yet. Most households pick one near home and one outside the neighborhood.", { go: "edit:place", t: "Add a meeting place" }))
      + emNote("No maps, routes or tracking", "Follow current instructions from local officials in a real emergency. These are your own notes, not shelters, directions or places checked to be safe."); },
  // ---------------------------------------------------------- 10-12. plans
  plans: () => { const P = em().plans;
    return emHead("Emergency plans", "Write your household plans down, and review them on a day you pick.", { t: "Create plan", go: "edit:plan" })
      + (P.length ? emList(...P.map(p => emRow("plan", p.n, { go: `plan:${p.id}`, sub: [p.owner ? `Looked after by ${p.owner}` : "", emIsD(p.next) ? `Review ${emDay(p.next)}` : "No review day yet"].filter(Boolean).join(" · "), right: emIsD(p.next) && p.next <= today() ? emB("Review due", "amber") : "" })))
        : emEmpty("No plans yet. Start with how your household will reach each other.", { go: "edit:plan", t: "Create a plan" }))
      + emNote("Official guidance comes first", "Your notes never replace emergency responders, official warnings or evacuation orders."); },
  plan: id => { const p = em().plans.find(x => x.id === id); if (!p) return emHead("Plan") + emEmpty("That plan is gone.", { go: "plans", t: "All plans" });
    return emHead(p.n, "A planning record, not emergency instructions.") + emStats(emStat("person", p.owner || "Not set", "Looked after by"), emStat("check", p.last ? emDay(p.last) : "Not yet", "Last reviewed"), emStat("cal", emIsD(p.next) ? emDay(p.next) : "Not set", "Next review", emIsD(p.next) && p.next <= today() ? "amber" : ""))
      + emCard(`<h2>Plan notes</h2><p class="em-pre">${p.note ? esc(p.note) : "No notes yet."}</p>`)
      + emNote("For planning only", "Follow local officials and official guidance. This plan doesn’t predict emergencies or tell anyone where to go.")
      + emCard("<h2>Record a review</h2><p>When you have gone over the plan together, record it and pick the next day.</p>" + emFieldH({ k: "next", l: "Next review", t: "date" }) + emBtn("check", "Record review", { act: `planrev:${p.id}` }))
      + `<h2 class="em-h2">Related</h2>` + emList(emRow("person", "Contacts", { go: "contacts", sub: "Who to reach" }), emRow("pin", "Meeting places", { go: "places", sub: "Where to meet" }), emRow("down", "Offline copy", { go: "offline", sub: "Print or keep a summary" }))
      + emBtn("pen", "Edit this plan", { go: `edit:plan:${p.id}`, c: "ghost" }); },
  // ---------------------------------------------------------- 13-15. supplies
  supplies: () => { const S_ = em().supplies, f = EM.flt.supplies, L = S_.filter(s => f === "all" || (f === "below" ? emBelow(s) : s.kit === f)), below = S_.filter(emBelow).length;
    return emHead("Supply inventory", "Count what you have against your own targets. Targets are yours, not official advice.", { t: "Add supply", go: "edit:supply" })
      + emStats(emStat("cart", S_.length, "Supply records"), emStat("check", S_.length - below, "Meet your target"), emStat("box", below, "Below your target", below ? "amber" : ""), emStat("grid", new Set(S_.map(s => s.kit)).size, "Kits used"))
      + (S_.length ? emChips("supplies", [["all", "All"], ...EM_KITS.map(k => [k, k]), ["below", "Below target"]], f, "Show")
          + (L.length ? emList(...L.map(s => emRow("cart", s.n, { go: `supply:${s.id}`, sub: `${s.kit} · ${s.qty} of ${s.target} ${s.unit || "items"}${emIsD(s.rev) ? ` · Review ${emDay(s.rev)}` : ""}`, right: emBelow(s) ? emB("Below your target", "amber") : emB("Meets your target", "green") }))) : emCard("<p>None here right now.</p>", "empty"))
        : emEmpty("No supplies yet. Add what you keep, how many you have, and how many you want.", { go: "edit:supply", t: "Add a supply" }))
      + emNote("No safety guarantee", `Your targets are numbers you choose. Ready.gov has an official starting list: <a href="https://www.ready.gov/kit" target="_blank" rel="noopener">ready.gov/kit</a>.`); },
  supply: id => { const s = em().supplies.find(x => x.id === id); if (!s) return emHead("Supply") + emEmpty("That supply is gone.", { go: "supplies", t: "All supplies" });
    const u = s.unit || "items";
    return emHead(s.n, `${s.kit} kit`) + emStats(emStat("cart", `${s.qty} ${u}`, "You have"), emStat("check", `${s.target} ${u}`, "Your own target"), emStat("box", Math.max(0, s.target - s.qty), "Short of your target", emBelow(s) ? "amber" : ""), emStat("cal", emIsD(s.rev) ? emDay(s.rev) : "Not set", "Review date"))
      + emCard("<h2>Where it is</h2>" + emFacts([["Kept", s.where || "Not written"], ["Kit", s.kit]]))
      + emNote("Your own target", "The count doesn’t prove you are prepared. It is only compared with the target you set.")
      + emCard("<h2>Update the count</h2>" + emFieldH({ k: "qty", l: "How many you have", t: "int" }) + emFieldH({ k: "target", l: "Your own target", t: "int" }) + emFieldH({ k: "rev", l: "Review date", t: "date" }) + emBtn("check", "Save", { act: `supsave:${s.id}` }))
      + emBtn("pen", "Edit this supply", { go: `edit:supply:${s.id}`, c: "ghost" }); },
  // ---------------------------------------------------------- 16-18. documents, medical references
  docs: () => { const L = em().docs;
    return emHead("Document references", "Only a document’s name and where it is kept. No file is uploaded.", { t: "Add reference", go: "edit:doc" })
      + (L.length ? emList(...L.map(x => emRow("doc", x.n, { go: `edit:doc:${x.id}`, sub: [x.cat, x.where, emRevd(x)].filter(Boolean).join(" · "), side: emRevBtn("doc", x) })))
        : emEmpty("No documents yet. Write where the insurance policy, IDs and a copy of your plan are kept.", { go: "edit:doc", t: "Add a document reference" }))
      + emNote("Nothing is uploaded", "Emergency Hub keeps names and places only, on this phone. Keep copies of important papers somewhere safe."); },
  meds: () => { const L = em().meds;
    return emHead("Medical references", "Only what something is and where it is kept. No health details, medicines or treatment advice.", { t: "Add reference", go: "edit:med" }) + em911()
      + (L.length ? emList(...L.map(x => emRow("med", x.n, { go: `edit:med:${x.id}`, sub: [x.who, x.where, emRevd(x)].filter(Boolean).join(" · "), side: emRevBtn("med", x) })))
        : emEmpty("No references yet. For example: where each insurance card or the medicine list is kept.", { go: "edit:med", t: "Add a medical reference" }))
      + emNote("Privacy and accuracy", "Don’t type health details here. This organizer is not medical advice and never replaces emergency services."); },
  // ---------------------------------------------------------- 19. weather and official resources
  weather: () => { const P = em().plans;
    return emHead("Weather and official resources", "Go straight to the official sites. This page has no weather feed and no alerts.") + em911()
      + emStats(emStat("cloud", "Not connected", "Live weather feed"), emStat("bell", "Not watched", "Current alerts"), emStat("plan", "Yours", "Planning records"), emStat("out", "Official", "Links below"))
      + `<h2 class="em-h2">Official U.S. sources</h2>` + `<div class="em-list">${emLink("cloud", "National Weather Service", "https://www.weather.gov/", "Forecasts and active weather hazards")}${emLink("shield", "Ready.gov", "https://www.ready.gov/", "Emergency preparedness")}${emLink("phone", "911.gov", EM_911, "Emergency calling information")}</div>`
      + `<h2 class="em-h2">Your planning records</h2>` + emList(...P.slice(0, 4).map(p => emRow("plan", p.n, { go: `plan:${p.id}`, sub: emIsD(p.next) ? `Review ${emDay(p.next)}` : "No review day yet" })), emRow("cart", "Supply inventory", { go: "supplies", sub: "Review quantities" }))
      + emNote("No alert feed here", "Don’t read missing alerts here as clear weather. Check official warnings and follow local officials."); },
  // ---------------------------------------------------------- 20-21. pets
  pets: () => { const L = em().pets;
    return emHead("Pet plans", "Care, carrier and stay references for your pets. No veterinary advice.", { t: "Add pet plan", go: "edit:pet" })
      + (L.length ? emList(...L.map(x => emRow("paw", x.n, { go: `pet:${x.id}`, sub: [x.kind, x.care].filter(Boolean).join(" · "), right: emB(x.rev ? "Reviewed" : "Review needed", x.rev ? "green" : "amber") })))
        : emEmpty("No pet plans yet. Write who cares for them and where their carrier is.", { go: "edit:pet", t: "Add a pet plan" }))
      + emNote("Confirm arrangements", "Talk through your pets’ needs with their care provider, and check official preparedness guidance."); },
  pet: id => { const x = em().pets.find(p => p.id === id); if (!x) return emHead("Pet plan") + emEmpty("That pet plan is gone.", { go: "pets", t: "All pets" });
    const C = em().contacts.filter(c => c.role === "Pet care"), P = em().supplies.filter(s => s.kit === "Pet");
    return emHead(x.n, `${x.kind} · your pet plan`) + emCard("<h2>Pet plan</h2>" + emFacts([["Kind", x.kind], ["Care contact", x.care || "Not written"], ["Carrier and stay", x.stay || "Not written"], ["Review", emRevd(x)]]) + emRevBtnWide("pet", x))
      + `<h2 class="em-h2">Related records</h2>` + emList(emRow("person", "Pet care contacts", { go: "contacts", sub: C.length ? C.map(c => c.n).join(", ") : "None with the role Pet care yet" }), emRow("cart", "Pet supplies", { go: "supplies", sub: P.length ? P.map(s => `${s.n} ${s.qty} of ${s.target}`).join(", ") : "None in the Pet kit yet" }))
      + emBtn("pen", "Edit this pet plan", { go: `edit:pet:${x.id}`, c: "ghost" }); },
  // ---------------------------------------------------------- 22-23. vehicles
  cars: () => { const L = em().cars;
    return emHead("Vehicle emergency kits", "A checklist for the kit in each vehicle.", { t: "Add vehicle kit", go: "edit:car" })
      + (L.length ? emList(...L.map(v => emRow("car", v.n, { go: `car:${v.id}`, sub: `${v.items.filter(i => i.done).length} of ${v.items.length} checked`, right: emB(v.items.every(i => i.done) && v.items.length ? "All checked" : "Checks open", v.items.every(i => i.done) && v.items.length ? "green" : "amber") })))
        : emEmpty("No vehicle kits yet. Add a vehicle to get a short checklist for its kit.", { go: "edit:car", t: "Add a vehicle kit" }))
      + emNote("A planning aid", "Not a roadside service, and not a promise that a vehicle is ready."); },
  car: id => { const v = em().cars.find(x => x.id === id); if (!v) return emHead("Vehicle kit") + emEmpty("That vehicle kit is gone.", { go: "cars", t: "All vehicle kits" });
    const done = v.items.filter(i => i.done).length, P = em().supplies.filter(s => s.kit === "Vehicle");
    return emHead(v.n, "Vehicle kit checklist, on this phone.") + emStats(emStat("check", done, "Checked"), emStat("box", v.items.length - done, "To check"), emStat("cart", P.length, "Vehicle supplies"))
      + emCard("<h2>Kit checklist</h2>" + (v.items.length ? emList(...v.items.map(i => `<div class="em-rw"><button type="button" class="em-row em-task${i.done ? " y" : ""}" role="checkbox" aria-checked="${!!i.done}" data-emact="citem:${esc(v.id)}|${esc(i.id)}"><span class="box">${i.done ? emIc("tick", 18, 3) : ""}</span><span class="t">${esc(i.t)}<small>${i.done ? "Checked" : "Not checked yet"}</small></span></button>${emSide("Remove", `cdel:${v.id}|${i.id}`)}</div>`)) : "<p>No checks yet.</p>")
        + emFieldH({ k: "citem", l: "Add a check", max: 100 }) + emBtn("plus", "Add the check", { act: `cadd:${v.id}`, c: "ghost" }))
      + `<h2 class="em-h2">Vehicle supplies</h2>` + (P.length ? emList(...P.map(s => emRow("cart", s.n, { go: `supply:${s.id}`, sub: `${s.qty} of ${s.target} ${s.unit || "items"}`, right: emBelow(s) ? emB("Below your target", "amber") : emB("Meets your target", "green") }))) : emCard("<p>No supplies in the Vehicle kit yet.</p>", "empty"))
      + emBtn("pen", "Edit or delete this vehicle", { go: `edit:car:${v.id}`, c: "ghost" }); },
  // ---------------------------------------------------------- 24. offline copy
  offline: () => { const D = em(), c = emDone(), can = typeof CAN_PRINT !== "undefined" && CAN_PRINT;
    return emHead("Offline copy", "Make a plain summary to print or keep, for when there is no internet.")
      + emStats(emStat("check", `${c.done} / ${c.all}`, "Checklist done"), emStat("plan", D.plans.length, "Plan names"), emStat("cart", D.supplies.length, "Supplies"), emStat("phone", "On this phone", "Made here, no cloud"))
      + emCard("<h2>What is in it</h2>" + emFacts([["Checklist", `${c.done} of ${c.all} done, every task`], ["Plans", `${D.plans.length} names and review days`], ["Supplies", `${D.supplies.length} with your own targets`], ["Private details", "Left out"], ["Format", "Plain words, not locked"]])
        + emBtn("note", "See it first", { act: "pop:summary", c: "ghost" }) + (can ? emBtn("print", "Print or save as PDF", { act: "sumprint" }) : emBtn("down", "Save as PDF", { act: "sumpdf" })) + emBtn("send", "Share it", { act: "sumshare", c: "ghost" }) + emBtn("down", "Save as a text file", { act: "sumtext", c: "ghost" }))
      + emNote("Not a locked vault", `It leaves out ${esc(EM_LEFT_OUT)}. Anyone holding the copy can read it. Don’t rely on it as your only copy.`)
      + emNote("This app works offline too", "Once Emergency Hub has opened on this phone, it opens again without the internet. It does not update by itself.", "plain")
      + `<h2 class="em-h2">Official planning sheet</h2><div class="em-list">${emLink("plan", "Family emergency communication plan", "https://www.ready.gov/sites/default/files/2020-03/family-emergency-communication-planning-document.pdf", "FEMA, Ready.gov (PDF)")}</div>`; },
  // ---------------------------------------------------------- 25-26. reminders, review alerts
  reminders: () => { const R = em().rems.slice().sort((a, b) => a.d < b.d ? -1 : 1), open = R.filter(r => !r.done).length, on = typeof S !== "undefined" && S.remind && S.remind.on;
    return emHead("Preparedness reminders", "Plan your reviews. Your phone can remind you on the day. No texts or emails are sent.")
      + emStats(emStat("bell", open, "Open reviews"), emStat("check", R.length - open, "Completed reviews"), emStat("log", R.length, "Review records"))
      + emCard("<h2>Add a review reminder</h2>" + emFieldH({ k: "t", l: "What to review", max: 100, ph: "For example, check the go bag" }) + emFieldH({ k: "d", l: "Day", t: "date" }) + emBtn("plus", "Add reminder", { act: "radd" }))
      + (R.length ? emList(...R.map(r => emRow("bell", r.t, { go: `edit:rem:${r.id}`, sub: `${emDay(r.d)} · ${r.done ? "Done" : "Open"}`, side: emSide(r.done ? "Open again" : "Mark done", `rdone:${r.id}`, !!r.done) }))) : "")
      + emCard(`<p>${on ? "Reminders are on for this phone. It rings at 9 in the morning on each day." : "Reminders are off on this phone. Turn them on to be reminded on the day."}</p>` + emBtn("bell", "Reminders on this phone", { act: "engine", c: "ghost" }) + emBtn("cal", "Put review days in my phone’s calendar", { act: "ics", c: "ghost" }), "flat")
      + `<p class="em-fine">Review days of your plans, supplies and documents are reminded too.</p>` + emBtn("warn", "Review alerts", { go: "review", c: "ghost" })
      + emNote("Not emergency alerts", "These are your own review days. Check official alerts yourself."); },
  review: () => { const D = em(), B = D.supplies.filter(emBelow), due = emDue(), R = emOpenRems().filter(r => r.d <= addDays(today(), 14)).sort((a, b) => a.d < b.d ? -1 : 1);
    return emHead("Review alerts", "Made from your own records. Not weather warnings, and not emergencies.") + em911()
      + `<h2 class="em-h2">Supplies below your target</h2>` + (B.length ? emList(...B.map(s => emRow("cart", s.n, { go: `supply:${s.id}`, sub: `${s.kit} · ${s.qty} of ${s.target} ${s.unit || "items"}`, right: emB("Below your target", "amber") }))) : emCard("<p>None below the targets you set.</p>", "empty"))
      + `<h2 class="em-h2">Reviews due in the next 2 weeks</h2>` + (due.length ? emList(...due.map(x => emRow("cal", x.t, { go: x.go, sub: `${x.sub} · ${emDay(x.d)}`, right: x.d < today() ? emB("Past its day", "amber") : "" }))) : emCard("<p>No review days coming up.</p>", "empty"))
      + `<h2 class="em-h2">Open reminders</h2>` + (R.length ? emList(...R.map(r => emRow("bell", r.t, { go: "reminders", sub: emDay(r.d) }))) : emCard("<p>No open reminders in the next 2 weeks.</p>", "empty"))
      + emNote("No live emergency alerts", "This list is not a sign that things are safe. See Weather resources for the official sources."); },
  // ---------------------------------------------------------- 27-28. settings, search
  "my-settings": () => { const k = textSize();
    return emHead("Settings and privacy", "How Emergency Hub looks, and what stays on this phone.")
      + emCard(`<h2>Word size</h2><div class="em-three">${[["1", "Normal", ""], ["2", "Bigger", "big"], ["3", "Biggest", "max"]].map(([n, w, v]) => `<button type="button" class="em-ans${k === v ? " on" : ""}" aria-pressed="${k === v}" data-emact="size:${n}">${w}</button>`).join("")}</div>`)
      + emList(emSw("Dark screen", themeIsDark(em().set.dark), "dark"), emRow("people", "Household", { go: "household", sub: `${em().people.length} ${em().people.length === 1 ? "name" : "names"}, for check-ins` }), emRow("bell", "Reminders on this phone", { act: "engine", sub: S.remind && S.remind.on ? "On" : "Off" }),
        emRow("shield", "Region", { sub: "United States. Emergency number 911.", chev: false }), emRow("refresh", "Back up", { act: "backup", sub: S.sync && S.sync.on ? "On, to your own Google account" : "Off. Turn on to keep a copy in your own Google account" }),
        emRow("flag", "Report a problem", { act: "tell:bug", chev: false }), emRow("idea", "Send an idea", { act: "tell:idea", chev: false }))
      + emList(emRow("send", "Share this app", { act: "share", sub: "Send Emergency Hub to someone", chev: false }), emRow("send", "Send an app to someone", { go: "send-app", sub: "All of our apps" }), emRow("gear", "More settings", { act: "engine", sub: "Your name, reminders, backup, the AI helper" }), emRow("copy", "Export everything", { act: "export", sub: "One file you keep" }))
      + `<button type="button" class="em-alink" data-emact="update">${typeof verSay === "function" ? verSay() : `Version ${esc(VERSION)}`}. Check for updates</button>`
      + emNote("Stays on this phone", "Everything you type is kept on this phone unless you turn on backup to your own Google account. No ads. Nothing sold. Don’t type health details, ID numbers or passwords.")
      + emBtn("trash", "Erase everything", { act: "erase", c: "ghost" }); },
  search: q => { const L = emFind(q || EM.f.q || "");
    return emHead("Search records", q ? `Matches for “${q}”` : "Your checklist, contacts, supplies, plans and pages.") + emSearchBox("q")
      + (q ? (L.length ? emList(...L.slice(0, 60).map(x => emRow(x.kind === "Page" ? "grid" : "search", x.t, { go: x.go, right: emB(x.kind, "dim") }))) : emCard(`<p>Nothing matches “${esc(q)}”. Try fewer letters or other words.</p>`, "empty")) : ""); },
  // ---------------------------------------------------------- the rest every Hub has
  more: () => emHead("More", "Every part of Emergency Hub.")
    + emList(emRow("person", "Emergency contacts", { go: "contacts" }), emRow("log", "Family check-ins", { go: "checkins" }), emRow("pin", "Meeting places", { go: "places" }), emRow("doc", "Document references", { go: "docs" }),
      emMedOn() ? emRow("med", "Medical references", { go: "meds" }) : "", emRow("cloud", "Weather resources", { go: "weather" }), emRow("paw", "Pet plans", { go: "pets" }), emRow("car", "Vehicle kits", { go: "cars" }))
    + emList(emRow("down", "Offline copy", { go: "offline" }), emRow("bell", "Reminders", { go: "reminders" }), emRow("warn", "Review alerts", { go: "review" }), emRow("people", "Household", { go: "household" }), emRow("search", "Search", { go: "search" }), emRow("chat", "Ask", { go: "ask", sub: "Questions about your checklist and supplies" }))
    + emList(emRow("cal", "Calendar", { act: "tool:cal", chev: false }), emRow("note", "Notes", { act: "tool:notes", chev: false }), emRow("calc", "Calculator", { act: "tool:calc", chev: false }))
    + emList(emRow("gear", "Settings", { go: "my-settings" }), emRow("help", "Help", { go: "help" }), emRow("star", "What’s new", { go: "new" }), emRow("send", "Send an app to someone", { go: "send-app" })),
  household: () => { const P = em().people;
    return emHead("Household", "First names for the check-in log. A first name is enough.", { t: "Add a person", go: "edit:person" })
      + (P.length ? emList(...P.map(p => emRow("person", p.n, { go: `edit:person:${p.id}`, sub: `${em().checkins.filter(c => c.who === p.id).length} check-in notes` }))) : emEmpty("No one yet.", { go: "edit:person", t: "Add a person" }))
      + emNote("Only names", "No phone numbers, no locations and no accounts. Nobody is notified when you add them."); },
  help: () => emHead("Help", "Plain answers.") + em911()
    + `<div class="em-list">${[["Is this an emergency service?", "No. Emergency Hub is a planning organizer. It never calls, texts or alerts anyone, and nobody watches it. In an emergency in the U.S., call 911 from your phone."],
      ["Does it show weather or alerts?", "No. It links to the official sites: the National Weather Service, Ready.gov and 911.gov. Check their warnings and follow local officials."],
      ["Does my checklist mean we are ready?", "No. It counts your own tasks. It is not a safety rating. Use official guidance to make it fit your household."],
      ["Are check-ins sent to anyone?", "No. A check-in is a note you write: a message you got, or a follow-up to do. It never locates anyone or confirms they are safe."],
      ["What is left out of the offline copy?", `It leaves out ${EM_LEFT_OUT}.`], ["Where is my information kept?", "On this phone, unless you turn on backup to your own Google account."],
      ["Can my phone remind me?", "Yes. Turn on reminders in Settings. It reminds you on your review days, at 9 in the morning. Nothing goes to anyone else."]]
      .map(([q, a]) => `<details class="em-q"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>`
    + emList(emRow("flag", "Report a problem", { act: "tell:bug", chev: false }), emRow("idea", "Send an idea", { act: "tell:idea", chev: false }), emRow("star", "What’s new", { go: "new" }))
    + `<div class="em-list">${emLink("shield", "Ready.gov", "https://www.ready.gov/", "Official preparedness guidance")}${emLink("cloud", "National Weather Service", "https://www.weather.gov/", "Official forecasts and hazards")}</div>` + `<p class="em-fine">${esc(EM_TERMS)}</p>`,
  new: () => { const L = Object.entries(typeof NOTES !== "undefined" && NOTES || {}).flatMap(([v, n]) => (Array.isArray(n) ? n : [n]).map(x => String(x)).filter(x => /Emergency Hub:/.test(x) && (typeof playOk !== "function" || playOk(x))).map(x => [v, x.replace(/^.*?Emergency Hub:\s*/, "")])).slice(0, 12);
    return emHead("What’s new") + (typeof UPDATE !== "undefined" && UPDATE ? emBtn("refresh", "Get the new one", { act: "update" }) : emCard(`<p>${emB(`Version ${typeof VERSION !== "undefined" ? VERSION : ""}`)} You have the newest one.</p>`, "flat"))
      + (L.length ? emList(...L.map(([, x]) => emRow("check", x))) : emCard("<p>This is the first one. New things will show here.</p>", "empty")) + emBtn("home", "Back to the overview", { go: "home", c: "ghost" }); },
  "send-app": () => { const L = emApps(); return emHead("Send an app", "Send one of our apps to someone, or the whole list.") + emBtn("send", "Send the whole list", { act: "sendall" })
    + `<div class="em-list">${L.map(a => `<div class="em-rw"><button type="button" class="em-row app" data-emact="sendapp:${esc(a.id)}"><img class="em-ap" src="${esc(a.pic)}" alt="" loading="lazy"><span class="t">${esc(a.name)}<small>${esc(a.line)}</small></span><em class="send">Send</em></button></div>`).join("")}</div>`
    + (L.length ? "" : emCard("<p>The list needs the internet. Try again in a minute.</p>", "empty")); },
  ask: () => { const on = typeof aiOn === "function" && aiOn();
    return emHead("Ask", "Ask in plain words about your own checklist, supplies and plans.") + em911()
      + `<div class="em-chips">${["What is still open on my checklist?", "Which supplies are below my target?", "When is my next plan review?"].map(q => `<button type="button" data-emact="askq:${esc(q)}">${esc(q)}</button>`).join("")}</div>`
      + emCard(emFieldH({ k: "ask", l: "Your question", t: "area", max: 300, ph: "Type or say a question" }) + emBtn("send", "Ask", { act: "ask" }))
      + (on ? "" : emNote("The AI helper is off on this phone", "Turn it on in Settings, AI helper.") + emBtn("gear", "Open Settings", { act: "engine", c: "ghost" }))
      + `<p class="em-fine">It sends your checklist, supply counts, plan names and review days. Never your contacts, check-in notes, names, meeting places, documents or medical references. It never gives emergency, medical or route advice. Answers can be wrong.</p>`; },
  // ---------------------------------------------------------- every add and edit form (EM_K in emergency.js)
  edit: arg => { const { kind, K, id, rec } = emKindRec(arg); if (!K) return emHead("Emergency Hub") + emEmpty("That page is gone.", { go: "home", t: "Overview" });
    if (id && !rec) return emHead(K.edit) + emEmpty("That one is gone.", { go: K.back, t: "Back to the list" });
    return emHead(rec ? K.edit : K.add, K.sub) + emCard(K.f.map(emFieldH).join("")) + emBtn("check", rec ? "Save" : K.btn, { act: `save:${kind}|${rec ? rec.id : "new"}` })
      + (rec ? emBtn("trash", "Delete", { act: `pop:sure|${kind}|${rec.id}`, c: "ghost" }) : emBtn("", "Cancel", { go: "back", c: "ghost" }))
      + emNote(kind === "med" ? "No health details" : "Stays on this phone", kind === "med" ? "Only what it is and where it is kept. Don’t type conditions, medicines or doses."
        : kind === "checkin" ? "This is a note, not a message. Nothing is sent, and no location is shared." : "Don’t type ID numbers, passwords or health details. Everything here stays on this phone unless you turn on backup.", "plain"); },
};
const emTaskRow = (t, edit) => `<div class="em-rw"><button type="button" class="em-row em-task${t.done ? " y" : ""}" role="checkbox" aria-checked="${!!t.done}" data-emact="tick:${esc(t.id)}"><span class="box">${t.done ? emIc("tick", 18, 3) : ""}</span><span class="t">${esc(t.t)}<small>${esc(t.cat)}${t.done ? ` · Done ${esc(emWhen(t.done))}` : ""}</small></span><span class="em-b ${t.done ? "green" : ""}">${t.done ? "Done" : "Mark done"}</span></button>${edit ? `<button type="button" class="em-mini" data-emgo="edit:task:${esc(t.id)}" aria-label="Edit ${esc(t.t)}">Edit</button>` : ""}</div>`;
const emRevBtnWide = (kind, r) => emBtn("check", r.rev === today() ? "Undo review" : "Mark reviewed", { act: `rev:${kind}|${r.id}`, c: "ghost" });

// ------------------------------------------------------------ the popups
const EM_POPS = { sure: "Delete this?", summary: "Your offline copy" };
const emPopName = k => EM_POPS[k] || "Emergency Hub";
function emPopHtml(P) {
  const no = emBtn("", "No, go back", { act: "close", c: "ghost" });
  if (P.k === "sure") { const [kind] = String(P.v).split("|"); return `<h2>Delete this?</h2><p>${kind === "person" ? "Their check-in notes go too." : kind === "car" ? "Its checklist goes too." : "It is gone from this phone."}</p>` + emBtn("trash", "Yes, delete it", { act: `del:${P.v}`, c: "red" }) + no; }
  if (P.k === "summary") { const can = typeof CAN_PRINT !== "undefined" && CAN_PRINT;
    return `<h2>Your offline copy</h2><pre class="em-pv">${esc(emSummary())}</pre>` + (can ? emBtn("print", "Print or save as PDF", { act: "sumprint" }) : emBtn("down", "Save as PDF", { act: "sumpdf" })) + emBtn("send", "Share it", { act: "sumshare", c: "ghost" }) + emBtn("", "Close", { act: "close", c: "ghost" }); }
  return emBtn("", "OK", { act: "close", c: "ghost" });
}
