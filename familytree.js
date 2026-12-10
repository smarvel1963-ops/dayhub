/* SAVE AS: familytree.js · LOCATION: C:/MarvelApps/dayhub/familytree.js
 * FAMILY HUB - FAMILY TREE, PROFILES AND SHARING (Scott 11/07, the list he called CORE: ancestry / family tree with parent, child and
 * grandparent links, birthplaces, life facts, stories, photos, living or passed, heritage notes; and "What each member wants to
 * share": every profile field set to Whole family / Parents only / Picked people / Only me). Loaded after family.js (fhMod).
 * People = the family's members plus relatives who don't use the app (grandparents, relatives who have passed).
 * Tree links and life facts live in S.fh.tree[personId]; who sees each field lives in S.fh.share[memberId] and is decided by
 * fhAudOk / fhSees in family.js, the same rule every screen uses. Parents always see a child's profile (kids are profiles a parent
 * manages). Members fill in their own profile; parents fill in a child's; any adult keeps relatives and the tree's links.
 */
"use strict";
let FHT_PROF = "", FHT_SHARE = "";
const FHT_TEXT = [["interests", "⭐", "Interests", 200, "e.g. Soccer, drawing, dinosaurs"], ["bio", "📝", "About me", 300, ""], ["school", "🎒", "School or work", 80, "e.g. Lincoln Elementary, 3rd grade"],
  ["phone", "📞", "Phone", 30, ""], ["place", "📍", "Born in", 80, "e.g. Little Rock, Arkansas"], ["heritage", "🌍", "Heritage", 200, "e.g. Irish and Mexican; Grandpa's family came over in 1952"]];
const FHT_LONG = [["facts", "📜", "Life facts", 600, "Jobs, places lived, the war they served in, their hobbies"], ["story", "📖", "Stories", 1500, "The stories the family tells about them"]];
const FHT_PETS_OK = ["🐶", "🐱"];

const fhtP = id => { const T = fh().tree; if (!T[id] || typeof T[id] !== "object") T[id] = {}; if (!Array.isArray(T[id].parents)) T[id].parents = []; return T[id]; };
const fhtRel = id => fh().relatives.find(r => r.id === id) || null;
const fhtPerson = id => { const m = fhMem(id); if (m) return { ...m, kind: "member" }; const r = fhtRel(id); return r ? { ...r, kind: "rel" } : null; };
const fhtPeople = () => fhMembers().map(m => ({ ...m, kind: "member" })).concat(fh().relatives.map(r => ({ ...r, kind: "rel" })));
const fhtName = id => (fhtPerson(id) || {}).name || "";
// A member's field shows when their sharing allows the person using the phone; a relative's facts are the family's to see.
const fhtVis = (p, f) => p.kind !== "member" || fhSees(p, f);
const fhtCanEdit = p => p.kind === "rel" ? fhAdult() : (fhMe() && fhMe().id === p.id) || (fhAdult() && p.role === "child");
const fhtCanShare = m => !!m && ((fhMe() && fhMe().id === m.id) || (fhAdult() && m.role === "child"));
function fhtKids(id) { return fhtPeople().filter(p => fhtP(p.id).parents.includes(id)); }
function fhtDesc(id) { const out = new Set(), walk = x => fhtKids(x).forEach(k => { if (!out.has(k.id)) { out.add(k.id); walk(k.id); } }); walk(id); return out; }
// v1.98: the year is read out of whatever the Born box says ("12 Mar 1941", "about 1890", "1941") - a file brought in writes dates that way
const fhtYears = p => { const T = fhtP(p.id), by = p.kind === "member" ? (fhtVis(p, "bday") && fhIsD(p.bday) ? p.bday.slice(0, 4) : "") : fhtYr(T.born);
  const dy = T.passed ? fhtYr(T.died) : ""; return T.passed ? `${by || "?"} - ${dy || "?"}` : by ? `born ${by}` : ""; };

// Generations from the parent links: a person sits one row below their deepest parent and level with their partner.
// Unlinked children start one row below the grown-ups, so a family that hasn't drawn its tree yet still reads right.
function fhtGens() {
  const P = fhtPeople(), ids = new Set(P.map(p => p.id)), g = {};
  P.forEach(p => { g[p.id] = p.role === "child" ? 1 : 0; });
  for (let pass = 0; pass < P.length + 2; pass++) {
    let moved = false;
    P.forEach(p => { const T = fhtP(p.id), ps = T.parents.filter(x => ids.has(x) && x !== p.id);
      let want = ps.length ? Math.max(...ps.map(x => g[x])) + 1 : g[p.id];
      if (T.spouse && ids.has(T.spouse)) want = Math.max(want, g[T.spouse]);
      if (want > g[p.id] && want < 40) { g[p.id] = want; moved = true; } });
    if (!moved) break;
  }
  return g;
}
function fhtRowOrder(row) {
  const out = [], put = new Set();
  row.forEach(p => { if (put.has(p.id)) return; out.push(p); put.add(p.id);
    const s = fhtP(p.id).spouse, sp = s && row.find(x => x.id === s); if (sp && !put.has(sp.id)) { out.push("♥"); out.push(sp); put.add(sp.id); } });
  return out;
}
const fhtFace = p => `<span class="fht-face" aria-hidden="true">${p.face || "🙂"}</span>`;
function fhtTreeHtml() {
  const P = fhtPeople(), G = fhtGens(), rows = [...new Set(P.map(p => G[p.id]))].sort((a, b) => a - b);
  return `${fhFamSeg("tree")}
    <div class="fht-tree">${rows.map(r => `<div class="fht-row">${fhtRowOrder(P.filter(p => G[p.id] === r)).map(p => p === "♥" ? `<span class="fht-love" aria-hidden="true">❤</span>`
      : `<button class="fht-node${fhtP(p.id).passed ? " passed" : ""}" data-fhprof="${p.id}" style="--tone:${p.color || "#a29bfe"}">${fhtFace(p)}<b>${esc(p.name)}</b>${fhtYears(p) ? `<small>${esc(fhtYears(p))}</small>` : ""}</button>`).join("")}</div>`).join("")}</div>
    ${fhAdult() ? `<div class="fh-btns"><button class="btn fh-go" data-fhtrel="new">＋ Add a relative</button><button class="btn sm ghost" data-fhmemnew="1">＋ Family member</button></div>` : ""}
    <p class="fine">Tap anyone to open their profile${fhAdult() ? ", set who their parents are" : ""} and keep their life facts, stories and heritage. Grandparents and relatives who have passed belong here too - they don't need the app.</p>`;
}

// ------------------------------------------------------------ a person's profile
function fhtProfHtml() {
  if (FH_EDIT && FH_EDIT.startsWith("prof:")) return fhtProfForm();
  const p = fhtPerson(FHT_PROF); if (!p) { FHT_PROF = ""; return fhtTreeHtml(); }
  const T = fhtP(p.id), mem = p.kind === "member", R = mem ? FH_ROLES[p.role] || FH_ROLES.child : null, me = fhMe();
  let hidden = 0;
  const show = (f, v) => { if (!v) return false; if (!fhtVis(p, f)) { hidden++; return false; } return true; };
  const link = id => fhtPerson(id) ? `<button class="mv-linkb fh-link" data-fhprof="${id}">${esc(fhtName(id))}</button>` : "";
  const rows = [];
  const b = mem ? (show("bday", p.bday) ? prettyDate(p.bday) + (fhIsD(p.bday) && p.bday.slice(0, 4) > "1900" ? `, ${p.bday.slice(0, 4)}` : "") : "") : (T.born ? String(T.born) : "");
  if (b) rows.push(["🎂", "Born", esc(b)]);
  if (show("place", T.place)) rows.push(["📍", "Born in", esc(T.place)]);
  if (T.passed) rows.push(["🕊️", "Passed", esc(T.died ? String(T.died) : "")]);
  const par = T.parents.map(link).filter(Boolean), kids = fhtKids(p.id).map(k => link(k.id));
  if (par.length) rows.push(["👪", "Parents", par.join(", ")]);
  if (T.spouse && fhtPerson(T.spouse)) rows.push(["❤️", "Partner", link(T.spouse)]);
  if (kids.length) rows.push(["🧒", "Children", kids.join(", ")]);
  FHT_TEXT.forEach(([f, i, l]) => { if (show(f, T[f])) rows.push([i, l, f === "phone" ? `<a href="tel:${esc(String(T.phone).replace(/[^\d+]/g, ""))}">${esc(T.phone)}</a>` : esc(T[f])]); });
  const longs = FHT_LONG.filter(([f]) => show(f, T[f]));
  const pic = T.pic && show("photo", T.pic);
  return `<div class="fht-prof" style="--tone:${p.color || "#a29bfe"}">
      <div class="fht-pic">${pic ? `<img data-fhpimg="${esc(T.pic)}" alt="${esc(p.name)}">` : `<span aria-hidden="true">${p.face || "🙂"}</span>`}</div>
      <h3>${esc(p.name)}${T.passed ? " 🕊️" : ""}</h3><small>${mem ? `${R[0]} ${R[1]}${me && me.id === p.id ? " · that's you" : ""}` : "Relative"}</small></div>
    ${rows.length ? `<div class="fht-facts">${rows.map(([i, l, v]) => `<p><span aria-hidden="true">${i}</span><b>${l}</b><span>${v}</span></p>`).join("")}</div>` : ""}
    ${longs.map(([f, i, l]) => `<div class="fht-long"><h4>${i} ${l}</h4><p>${esc(T[f])}</p></div>`).join("")}
    ${hidden ? `<p class="fine">🔒 ${esc(p.name)} keeps ${hidden === 1 ? "one part" : hidden + " parts"} of their profile private from you.</p>` : ""}
    ${!rows.length && !longs.length && !hidden ? `<p class="hos-hint">Nothing here yet.</p>` : ""}
    <div class="fh-btns">${fhtCanEdit(p) || fhAdult() ? `<button class="btn fh-go" data-fhtedit="${p.id}">✎ Edit ${fhtCanEdit(p) ? "profile" : "tree links"}</button>` : ""}
      ${mem && fhtCanShare(p) ? `<button class="btn sm ghost" data-fhtsharefor="${p.id}">🔐 Who sees what</button>` : ""}
      ${mem ? `<button class="btn sm ghost" data-fhmem="${p.id}">📅 ${esc(p.name)}'s calendar</button>` : ""}</div>
    ${p.kind === "rel" && fhAdult() ? `<div class="fh-btns fh-danger"><button class="btn sm ghost" data-fhtreldel="${p.id}">Remove ${esc(p.name)} from the tree</button></div>` : ""}`;
}
function fhtProfForm() {
  const id = FH_EDIT.slice(5), isNew = id === "new", p = isNew ? { id: "", name: "", face: "👵", kind: "rel" } : fhtPerson(id);
  if (!p) { FH_EDIT = null; return fhtTreeHtml(); }
  const T = isNew ? { parents: [] } : fhtP(p.id), canEdit = isNew || fhtCanEdit(p), links = fhAdult();
  const no = isNew ? new Set() : fhtDesc(p.id), pick = fhtPeople().filter(x => x.id !== p.id && !no.has(x.id));
  const opt = (sel, list) => `<option value="">-</option>${list.map(x => `<option value="${x.id}"${sel === x.id ? " selected" : ""}>${x.face || "🙂"} ${esc(x.name)}</option>`).join("")}`;
  return `<form class="qa-form fh-form" data-fhtprof="${isNew ? "new" : p.id}">
    ${p.kind === "rel" ? `<label class="field">Name<input name="name" value="${esc(p.name)}" maxlength="40" required placeholder="e.g. Grandma Rose"></label>
      <fieldset class="fh-faces"><legend>Face</legend>${FH_FACES.filter(f => !FHT_PETS_OK.includes(f)).map(f => `<label><input type="radio" name="face" value="${f}"${p.face === f ? " checked" : ""}><span>${f}</span></label>`).join("")}</fieldset>
      <div class="fh-two"><label class="field">Born (year or date)<input name="born" value="${esc(T.born || "")}" maxlength="20" placeholder="e.g. 1941"></label>
        <label class="fh-check"><input type="checkbox" name="passed" value="1"${T.passed ? " checked" : ""}> 🕊️ Has passed</label></div>
      <label class="field">Passed (year or date, optional)<input name="died" value="${esc(T.died || "")}" maxlength="20"></label>` : `<h3 class="fh-listh">${p.face} ${esc(p.name)}</h3>`}
    ${links ? `<div class="fh-two"><label class="field">Parent<select name="par1">${opt(T.parents[0], pick)}</select></label><label class="field">Parent<select name="par2">${opt(T.parents[1], pick)}</select></label></div>
      <label class="field">Partner<select name="spouse">${opt(T.spouse, pick)}</select></label>` : ""}
    ${canEdit ? FHT_TEXT.map(([f, i, l, n, ph]) => `<label class="field">${i} ${l}<input name="${f}" value="${esc(T[f] || "")}" maxlength="${n}"${ph ? ` placeholder="${esc(ph)}"` : ""}${f === "phone" ? ' type="tel"' : ""}></label>`).join("")
      + FHT_LONG.map(([f, i, l, n, ph]) => `<label class="field">${i} ${l}<textarea name="${f}" rows="3" maxlength="${n}" placeholder="${esc(ph)}">${esc(T[f] || "")}</textarea></label>`).join("")
      + (isNew ? "" : `<label class="btn sm ghost fht-picbtn">🖼️ ${T.pic ? "Change" : "Add"} a photo<input type="file" accept="image/*" data-fhtpic="${p.id}" hidden></label>${T.pic ? `<button type="button" class="btn sm ghost" data-fhtpicdel="${p.id}">Remove photo</button>` : ""}`) : ""}
    <div class="fh-btns"><button class="btn fh-go">Save</button><button type="button" class="btn sm ghost" data-fhcancel="1">Cancel</button></div>
    <p class="fine">${p.kind === "member" ? "Who sees each part is up to them - 🔐 Who sees what on the profile." : "Relatives are part of the tree only; they don't use the app."} Everything stays on this phone.</p></form>`;
}

// ------------------------------------------------------------ SHARING: who sees each part of a profile
function fhtShareHtml() {
  const me = fhMe(), mine = fhMembers().filter(fhtCanShare);
  if (!mine.some(m => m.id === FHT_SHARE)) FHT_SHARE = me && fhtCanShare(me) ? me.id : (mine[0] || {}).id || "";
  const m = fhMem(FHT_SHARE);
  if (!m) return `${fhFamSeg("sharing")}<p class="hos-hint">Pick who's using this phone first.</p>`;
  const others = fhMembers().filter(x => x.id !== m.id);
  return `${fhFamSeg("sharing")}
    <div class="fht-promise"><b>Nothing is forced public.</b><span>Each person decides who in the family sees each part of their profile. ${m.role === "child" ? "Parents always see a child's profile, because kids are profiles a parent manages." : ""}</span></div>
    ${mine.length > 1 ? `<div class="fh-chips" role="group" aria-label="Whose sharing">${mine.map(x => `<button class="fh-chip${x.id === m.id ? " on" : ""}" data-fhtsharefor="${x.id}" style="--tone:${x.color}">${x.face} ${esc(x.name)}</button>`).join("")}</div>` : ""}
    <form class="qa-form fh-form fht-share" data-fhtshare="${m.id}">${FH_FIELDS.map(([f, i, l]) => { const s = fhShareOf(m.id, f);
      return `<div class="fht-srow"><span class="fht-sl">${i} ${l}</span><select name="to_${f}" aria-label="${l}: who sees it">${FH_AUD.map(([k, ai, al]) => `<option value="${k}"${s.to === k ? " selected" : ""}>${ai} ${al}</option>`).join("")}</select>
        ${others.length ? `<div class="fht-some"><small>Picked people:</small>${others.map(o => `<label class="fh-chip" style="--tone:${o.color}"><input type="checkbox" name="s_${f}_${o.id}" value="1"${(s.ids || []).includes(o.id) ? " checked" : ""}><span>${o.face} ${esc(o.name)}</span></label>`).join("")}</div>` : ""}</div>`; }).join("")}
      <div class="fh-btns"><button class="btn fh-go">Save ${esc(m.name)}'s sharing</button></div></form>
    <p class="fine">The same rules decide every screen: the calendar's birthdays, the tree, profiles, photos and what Ask Family Hub reads. When sharing between phones turns on, they decide what leaves this phone too.</p>`;
}

// ------------------------------------------------------------ ANCESTRY: a family tree file in and out (v1.98, AI Projects 6f4319ed)
// GEDCOM (.ged) is the file Ancestry, FamilySearch, MyHeritage and most family tree sites save a tree as. Bring one in: Family Hub
// reads it ON THIS PHONE (nothing is sent anywhere), shows what it will add first, and changes nothing until "Bring them in".
// New people come in as relatives (the family's to see, like any relative); someone already here only gets the parts that are EMPTY,
// and a member's own profile only when the person using the phone may edit it (fhtCanEdit) - their "who sees what" stays as it is.
// Save the tree as a GEDCOM file: only what the person using the phone may see goes in (fhtVis = fhSees for a member's parts);
// phone numbers, photos, interests, "about me" and school never do.
const FHT_GED_MAX = 300, FHT_REL_MAX = 600;      // people from one file; relatives in all
let FHT_GED = null;                               // the file read, waiting for "Bring them in": { file, I, F, order, start }
const FHT_MON = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const fhtYr = v => (String(v || "").match(/\b(1[0-9]{3}|20[0-9]{2})\b/) || [])[1] || "";
const fhtNorm = s => String(s || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

// The file's bytes -> text: UTF-8 (most sites), UTF-16 with its mark, or an older 8-bit file.
function fhtGedText(buf) {
  const u = new Uint8Array(buf);
  if (u[0] === 0xFF && u[1] === 0xFE) return new TextDecoder("utf-16le").decode(u.subarray(2));
  if (u[0] === 0xFE && u[1] === 0xFF) return new TextDecoder("utf-16be").decode(u.subarray(2));
  try { return new TextDecoder("utf-8", { fatal: true }).decode(u).replace(/^\uFEFF/, ""); } catch (e) { return new TextDecoder("windows-1252").decode(u); }
}
// "12 MAR 1941" -> "12 Mar 1941"; "ABT 1890" -> "about 1890"; "BET 1880 AND 1885" -> "1880-1885". Max 20 letters (the Born box).
function fhtGedDate(v) {
  let s = String(v || "").toUpperCase().replace(/[()]/g, " ").replace(/\s+/g, " ").trim(); if (!s) return "";
  const one = x => { const m = String(x).match(/(?:(\d{1,2}) )?(?:([A-Z]{3})[A-Z]* )?(\d{3,4})\b/); if (!m) return "";
    const mon = FHT_MON.indexOf(m[2]); return [m[1] && mon >= 0 ? String(Number(m[1])) : "", mon >= 0 ? m[2][0] + m[2].slice(1).toLowerCase() : "", m[3]].filter(Boolean).join(" "); };
  const r = s.match(/^(?:BET|FROM) (.+?) (?:AND|TO) (.+)$/); if (r) { const a = fhtYr(r[1]), b = fhtYr(r[2]); return a && b ? `${a}-${b}` : one(r[1]) || one(r[2]); }
  const q = s.match(/^(ABT|ABOUT|EST|CAL|CIRCA|C\.|BEF|BEFORE|AFT|AFTER|INT)\.? (.+)$/);
  const w = q ? ({ BEF: "before", BEFORE: "before", AFT: "after", AFTER: "after", INT: "" }[q[1]] ?? "about") : "";
  const d = one(q ? q[2] : s); return d ? (w ? `${w} ${d}` : d).slice(0, 20) : "";
}
// The lines -> records. Each line is "level [@id@] TAG [value]"; CONT starts a new line of the value above, CONC carries it on.
function fhtGedParse(text) {
  const root = { kids: [] }, stack = [root], recs = {}; let n = 0;
  for (const raw of String(text).split(/\r\n|\r|\n/)) {
    const m = raw.match(/^\s*(\d{1,2})\s+(?:(@[^@\s]+@)\s+)?([A-Za-z0-9_]+)(?: (.*))?$/); if (!m) continue;
    const lvl = Number(m[1]), tag = m[3].toUpperCase(), val = m[4] == null ? "" : m[4];
    while (stack.length > lvl + 1) stack.pop();
    const up = stack[stack.length - 1]; if (!up) continue;
    if (tag === "CONT" || tag === "CONC") { up.val = (up.val || "") + (tag === "CONT" ? "\n" : "") + val; continue; }
    const node = { tag, val, id: m[2] || "", kids: [] }; up.kids.push(node); stack.length = lvl + 1; stack.push(node);
    if (lvl === 0 && node.id) recs[node.id] = node;
    if (++n > 400000) break;                                                  // a runaway file stops here
  }
  const kid = (x, t) => x.kids.find(k => k.tag === t), kidsOf = (x, t) => x.kids.filter(k => k.tag === t);
  const note = x => { const v = String(x.val || "").trim(); return /^@[^@]+@$/.test(v) ? String((recs[v] || {}).val || "").trim() : v; };
  const ev = (x, tags) => { for (const t of tags) { const e = kid(x, t); if (e) return { on: true, date: fhtGedDate((kid(e, "DATE") || {}).val), place: String((kid(e, "PLAC") || {}).val || "").trim() }; } return { on: false, date: "", place: "" }; };
  const I = {}, F = {}, order = [];
  root.kids.forEach(r => {
    if (r.tag === "INDI" && r.id) {
      const nm = kid(r, "NAME"), raw = String(nm ? nm.val : "").trim(), sur = (raw.match(/\/([^/]*)\//) || [])[1] || (nm && kid(nm, "SURN") || {}).val || "";
      let name = raw.replace(/\//g, " ").replace(/\s+/g, " ").trim();
      if (!name && nm) name = [(kid(nm, "GIVN") || {}).val, sur].filter(Boolean).join(" ").trim();
      const b = ev(r, ["BIRT", "CHR", "BAPM"]), d = ev(r, ["DEAT", "BURI", "CREM"]);
      const facts = [...kidsOf(r, "OCCU").map(o => o.val && `Worked as ${String(o.val).trim()}`), ...kidsOf(r, "RESI").map(o => { const p = (kid(o, "PLAC") || {}).val; return p && `Lived in ${String(p).trim()}`; }),
        d.place && `Died in ${d.place}`].filter(Boolean);
      I[r.id] = { id: r.id, name: (name || "Unknown").slice(0, 40), sur: String(sur || "").trim().slice(0, 40), sex: String((kid(r, "SEX") || {}).val || "").trim().toUpperCase().slice(0, 1),
        born: b.date, place: b.place.slice(0, 80), passed: d.on, died: d.date, facts: [...new Set(facts)].join("\n").slice(0, 600),
        story: kidsOf(r, "NOTE").map(note).filter(Boolean).join("\n\n").slice(0, 1500), heritage: kidsOf(r, "NATI").map(o => String(o.val || "").trim()).filter(Boolean).join(", ").slice(0, 200),
        famc: kidsOf(r, "FAMC").map(k => String(k.val).trim()), fams: kidsOf(r, "FAMS").map(k => String(k.val).trim()) };
      order.push(r.id);
    } else if (r.tag === "FAM" && r.id) F[r.id] = { husb: String((kid(r, "HUSB") || {}).val || "").trim(), wife: String((kid(r, "WIFE") || {}).val || "").trim(), chil: kidsOf(r, "CHIL").map(k => String(k.val).trim()) };
  });
  // a family that lists a child or partner the person's own record left out still counts
  Object.entries(F).forEach(([fid, f]) => { [f.husb, f.wife].forEach(p => { if (I[p] && !I[p].fams.includes(fid)) I[p].fams.push(fid); });
    f.chil.forEach(c => { if (I[c] && !I[c].famc.includes(fid)) I[c].famc.push(fid); }); });
  return { I, F, order };
}
// Who in the file is closest to the start person: parents, partners and children first, out to FHT_GED_MAX (and room under FHT_REL_MAX).
function fhtGedPick(G, start) {
  const room = Math.max(0, Math.min(FHT_GED_MAX, FHT_REL_MAX - fh().relatives.length + (start ? 1 : 0))), out = [], seen = new Set();
  const near = id => { const p = G.I[id], L = []; if (!p) return L;
    p.famc.forEach(f => { const x = G.F[f]; if (x) L.push(x.husb, x.wife); });
    p.fams.forEach(f => { const x = G.F[f]; if (x) L.push(x.husb, x.wife, ...x.chil); }); return L.filter(q => q && q !== id && G.I[q]); };
  const seeds = (start && G.I[start] ? [start] : []).concat(G.order);
  for (const s of seeds) { if (out.length >= room) break; if (seen.has(s)) continue;
    const q = [s]; seen.add(s);
    while (q.length && out.length < room) { const id = q.shift(); out.push(id); near(id).forEach(x => { if (!seen.has(x)) { seen.add(x); q.push(x); } }); } }
  return out;
}
// The plan: who is new, who is already here (the same name and birth year - or one of each by that name and no years to disagree),
// and the links it adds.
function fhtGedPlan(G, start) {
  const pick = fhtGedPick(G, start), set = new Set(pick), me = fhMe(), map = {}, here = fhtPeople();
  const yrOf = p => p.kind === "member" ? (fhIsD(p.bday) && p.bday.slice(0, 4) > "1900" ? p.bday.slice(0, 4) : "") : fhtYr(fhtP(p.id).born);
  const byName = {}; pick.forEach(id => { const k = fhtNorm(G.I[id].name); byName[k] = (byName[k] || 0) + 1; });
  pick.forEach(id => {
    if (start && id === start && me) { map[id] = me.id; return; }
    const g = G.I[id], k = fhtNorm(g.name); if (!k) return;
    const used = new Set(Object.values(map)), same = here.filter(p => fhtNorm(p.name) === k && !used.has(p.id)), gy = fhtYr(g.born), yes = gy ? same.filter(p => yrOf(p) === gy) : [];
    if (yes.length === 1) { map[id] = yes[0].id; return; }                                         // the same name and the same birth year
    if (same.length === 1 && byName[k] === 1 && (!gy || !yrOf(same[0]))) map[id] = same[0].id;     // one of each and no years to disagree
  });
  const fresh = pick.filter(id => !map[id]);
  const has = (id, k) => !!(map[id] && (k === "parents" ? fhtP(map[id]).parents.length : fhtP(map[id]).spouse));
  let par = 0; const cpl = new Set();
  pick.forEach(id => { const p = G.I[id], f = G.F[p.famc[0]]; if (f && !has(id, "parents") && [f.husb, f.wife].some(x => x && x !== id && set.has(x))) par++;
    if (!has(id, "spouse")) for (const fid of p.fams) { const x = G.F[fid], o = x && (x.husb === id ? x.wife : x.husb); if (o && o !== id && set.has(o) && !has(o, "spouse")) { cpl.add([id, o].sort().join("+")); break; } } });
  return { pick, map, fresh: fresh.length, known: pick.length - fresh.length, par, sp: cpl.size, over: G.order.length > pick.length };
}
const fhIsGedStart = v => typeof v === "string" && (v === "" || !!(FHT_GED && FHT_GED.I[v]));
function fhtGedApply() {
  const G = FHT_GED; if (!G || !fhAdult()) return;
  if (fhPaused()) { toast(fhPauseWhy()); return; }
  snap();
  const P = fhtGedPlan(G, G.start), F = fh(), id = {}, filled = new Set();
  P.pick.forEach(gid => { const g = G.I[gid];
    if (P.map[gid]) { id[gid] = P.map[gid]; return; }
    const old = g.passed || (fhtYr(g.born) && fhtYr(g.born) < "1960");
    const face = g.sex === "M" ? (old ? "👴" : "👨") : g.sex === "F" ? (old ? "👵" : "👩") : "🧑";
    const r = { id: uid(), name: fhTxt(g.name, 40) || "Unknown", face }; F.relatives.push(r); id[gid] = r.id; });
  // the parts: a relative's empty parts; a member's only when this phone may edit their profile (born / passed belong to relatives)
  P.pick.forEach(gid => { const g = G.I[gid], p = fhtPerson(id[gid]); if (!p) return; const T = fhtP(p.id), mine = p.kind === "rel" || fhtCanEdit(p);
    const put = (k, v, n) => { if (v && !String(T[k] || "").trim()) { T[k] = String(v).slice(0, n); filled.add(p.id); } };
    if (p.kind === "rel") { put("born", g.born, 20); if (g.passed && !T.passed) { T.passed = true; filled.add(p.id); } if (T.passed) put("died", g.died, 20); if (g.sur && !T.sur) T.sur = g.sur; }
    if (mine) { put("place", g.place, 80); put("facts", g.facts, 600); put("story", g.story, 1500); put("heritage", g.heritage, 200); } });
  // the links: only where none is set yet, and never someone as their own ancestor
  const kidsOf = {}; Object.entries(F.tree).forEach(([k, x]) => { if (x && Array.isArray(x.parents)) x.parents.forEach(q => { (kidsOf[q] = kidsOf[q] || new Set()).add(k); }); });
  const below = (a, b) => { const seen = new Set(), st = [a]; while (st.length) { const x = st.pop(); if (x === b) return true; (kidsOf[x] || []).forEach(k => { if (!seen.has(k)) { seen.add(k); st.push(k); } }); } return false; };
  let links = 0;
  P.pick.forEach(gid => { const g = G.I[gid], me2 = id[gid], T = fhtP(me2), f = G.F[g.famc[0]]; if (!f || T.parents.length) return;
    const ps = [f.husb, f.wife].map(x => id[x]).filter(x => x && x !== me2 && !below(me2, x));
    if (ps.length) { T.parents = [...new Set(ps)].slice(0, 2); T.parents.forEach(q => { (kidsOf[q] = kidsOf[q] || new Set()).add(me2); }); links++; } });
  P.pick.forEach(gid => { const g = G.I[gid], a = id[gid], A = fhtP(a); if (A.spouse) return;
    for (const fid of g.fams) { const x = G.F[fid]; if (!x) continue; const o = id[x.husb === gid ? x.wife : x.husb];
      if (o && o !== a && !fhtP(o).spouse) { A.spouse = o; fhtP(o).spouse = a; links++; break; } } });
  const n = P.fresh, k = [...filled].filter(x => Object.values(P.map).includes(x)).length;
  FHT_GED = null; FH_MSG = ""; save(); render(); showFh("tree", true);
  toast(`🧬 ${n} ${n === 1 ? "relative" : "relatives"} brought in${k ? `, ${k} filled in` : ""}`, true);
}
// The tree -> a GEDCOM 5.5.1 file, with only what this phone's person may see.
function fhtGedOut() {
  const P = fhtPeople(), xr = {}, fams = {}, D = d => { const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? `${Number(m[3])} ${FHT_MON[Number(m[2]) - 1]} ${m[1]}` : ""; };
  const sexOf = p => /👨|👴|🧔|👦/.test(p.face || "") ? "M" : /👩|👵|👧|👱‍♀️/.test(p.face || "") ? "F" : "U";
  const clean = s => String(s || "").replace(/[\u0000-\u0009\u000B-\u001F@]/g, " ").trim();
  const ged = s => { let t = clean(s); if (!t) return ""; if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return D(t);    // "12 Mar 1941" -> "12 MAR 1941", "about 1890" -> "ABT 1890"
    t = t.replace(/^(about|abt\.?|circa|c\.) /i, "ABT ").replace(/^before /i, "BEF ").replace(/^after /i, "AFT ").replace(/^(\d{4})\s*-\s*(\d{4})$/, "BET $1 AND $2")
      .replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?(?=\s|$)/gi, m => m.slice(0, 3).toUpperCase());
    return /^((ABT|BEF|AFT) )?((\d{1,2} )?[A-Z]{3} )?\d{3,4}$|^BET \d{4} AND \d{4}$/.test(t) ? t : `(${t.replace(/[()]/g, "")})`; };
  const lines = ["0 HEAD", "1 SOUR FAMILY_HUB", `2 NAME ${APP_NAME}`, `2 VERS ${VERSION}`, `1 DATE ${D(today())}`, "1 GEDC", "2 VERS 5.5.1", "2 FORM LINEAGE-LINKED", "1 CHAR UTF-8"];
  const text = (lvl, tag, v) => { const L = String(v).split("\n"); L.forEach((ln, i) => { let s = clean(ln), first = true;
      do { const piece = s.slice(0, 200); s = s.slice(200); lines.push(`${i === 0 && first ? lvl : lvl + 1} ${i === 0 && first ? tag : first ? "CONT" : "CONC"}${piece ? " " + piece : ""}`); first = false; } while (s); }); };
  P.forEach((p, i) => { xr[p.id] = `@I${i + 1}@`; });
  const famKey = (a, b) => [a || "", b || ""].sort().join("+");
  P.forEach(p => { const T = fhtP(p.id), ps = T.parents.filter(x => xr[x]);
    if (ps.length) { const k = famKey(ps[0], ps[1]); (fams[k] = fams[k] || { a: ps[0], b: ps[1] || "", kids: [] }).kids.push(p.id); }
    if (T.spouse && xr[T.spouse]) { const k = famKey(p.id, T.spouse); fams[k] = fams[k] || { a: p.id, b: T.spouse, kids: [] }; } });
  const F = Object.values(fams); F.forEach((f, i) => { f.x = `@F${i + 1}@`; });
  P.forEach(p => { const T = fhtP(p.id), mem = p.kind === "member", nm = clean(p.name) || "Unknown", sur = clean(T.sur);
    lines.push(`0 ${xr[p.id]} INDI`, `1 NAME ${sur && nm.endsWith(" " + sur) ? `${nm.slice(0, -sur.length - 1)} /${sur}/` : nm}`, `1 SEX ${sexOf(p)}`);
    const born = mem ? (fhtVis(p, "bday") && fhIsD(p.bday) && p.bday.slice(0, 4) > "1900" ? D(p.bday) : "") : ged(T.born), place = fhtVis(p, "place") ? clean(T.place) : "";
    if (born || place) { lines.push("1 BIRT"); if (born) lines.push(`2 DATE ${born}`); if (place) lines.push(`2 PLAC ${place}`); }
    if (T.passed) { const dd = ged(T.died); lines.push(dd ? "1 DEAT" : "1 DEAT Y"); if (dd) lines.push(`2 DATE ${dd}`); }
    if (fhtVis(p, "heritage") && clean(T.heritage)) text(1, "NOTE", "Heritage: " + T.heritage);
    if (fhtVis(p, "facts") && String(T.facts || "").trim()) text(1, "NOTE", T.facts);
    if (fhtVis(p, "story") && String(T.story || "").trim()) text(1, "NOTE", T.story);
    F.forEach(f => { if (f.kids.includes(p.id)) lines.push(`1 FAMC ${f.x}`); if (f.a === p.id || f.b === p.id) lines.push(`1 FAMS ${f.x}`); }); });
  F.forEach(f => { const pa = fhtPerson(f.a), pb = fhtPerson(f.b), ab = [pa, pb].filter(Boolean);
    const h = ab.find(x => sexOf(x) === "M") || ab.find(x => sexOf(x) !== "F") || null, w = ab.find(x => x !== h) || null;
    lines.push(`0 ${f.x} FAM`); if (h) lines.push(`1 HUSB ${xr[h.id]}`); if (w) lines.push(`1 WIFE ${xr[w.id]}`); f.kids.forEach(k => lines.push(`1 CHIL ${xr[k]}`)); });
  lines.push("0 TRLR");
  return lines.join("\r\n") + "\r\n";
}
function fhtGedSave() {
  const txt = fhtGedOut(), name = `${(fh().name || "family").replace(/[^\w -]+/g, "").trim().replace(/\s+/g, "-").slice(0, 40) || "family"}-tree-${today()}.ged`;
  try { const a = document.createElement("a"), u = URL.createObjectURL(new Blob([txt], { type: "text/plain;charset=utf-8" })); a.href = u; a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast(`📤 Saved ${name}`); } catch (e) { toast("This phone couldn't save the file"); }
}
async function fhtGedRead(file) {
  if (!fhAdult()) return;
  if (fhPaused()) { toast(fhPauseWhy()); return; }
  if (!file || file.size > 25 * 1024 * 1024) { FH_MSG = "That file is too big for a phone - over 25 MB."; showFh("ancestry", FH_TAB === "ancestry"); return; }
  let G; try { G = fhtGedParse(fhtGedText(await file.arrayBuffer())); } catch (e) { G = null; }
  if (!G || !G.order.length) { FHT_GED = null; FH_MSG = "That doesn't look like a family tree file (GEDCOM, .ged) - no people in it."; showFh("ancestry", FH_TAB === "ancestry"); return; }
  const me = fhMe(), k = me ? fhtNorm(me.name) : "", first = k.split(" ")[0];
  G.file = String(file.name || "family tree file").slice(0, 60);
  G.start = (k && (G.order.find(id => fhtNorm(G.I[id].name) === k) || (first && G.order.find(id => fhtNorm(G.I[id].name).split(" ")[0] === first)))) || "";
  FHT_GED = G; FH_MSG = ""; showFh("ancestry", FH_TAB === "ancestry");
}
// The Ancestry page: what your tree already says about where the family comes from, then the file in and out.
function fhtAncHtml() {
  const P = fhtPeople(), G = fhtGens(), gens = P.length ? new Set(P.map(p => G[p.id])).size : 0;
  const yrs = P.map(p => p.kind === "member" ? (fhtVis(p, "bday") && fhIsD(p.bday) && p.bday.slice(0, 4) > "1900" ? p.bday.slice(0, 4) : "") : fhtYr(fhtP(p.id).born)).filter(Boolean).sort();
  const places = {}; P.forEach(p => { const T = fhtP(p.id); if (fhtVis(p, "place") && T.place) { const k = String(T.place).split(",").pop().trim(); if (k) places[k] = (places[k] || 0) + 1; } });
  const top = Object.entries(places).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);
  const her = P.filter(p => fhtVis(p, "heritage") && String(fhtP(p.id).heritage || "").trim()).slice(0, 8);
  let imp = "";
  if (FHT_GED && fhAdult()) { const g = FHT_GED, pl = fhtGedPlan(g, g.start), nP = g.order.length, nF = Object.keys(g.F).length;
    const opts = g.order.slice().sort((a, b) => g.I[a].name.localeCompare(g.I[b].name)).map(id => `<option value="${esc(id)}"${id === g.start ? " selected" : ""}>${esc(g.I[id].name)}${g.I[id].born ? ` (${esc(fhtYr(g.I[id].born) || g.I[id].born)})` : ""}</option>`).join("");
    imp = `<div class="fht-ged-plan"><h4>📄 ${esc(g.file)}</h4><p>${nP.toLocaleString()} ${nP === 1 ? "person" : "people"} and ${nF.toLocaleString()} ${nF === 1 ? "family" : "families"} in this file.</p>
      <form class="qa-form fh-form" data-fhtgedgo="1"><label class="field">Which one is you${fhMe() ? ` (${esc(fhMe().name)})` : ""}?<select name="start" data-fhtgedstart="1"><option value="">None of these - add everyone as relatives</option>${opts}</select></label>
      <ul class="fht-ged-list"><li>➕ ${pl.fresh.toLocaleString()} new ${pl.fresh === 1 ? "relative" : "relatives"}</li>${pl.known ? `<li>✏️ ${pl.known} already in your tree - only their empty parts get filled in</li>` : ""}
        <li>👪 Parents for ${pl.par.toLocaleString()} · ❤️ ${pl.sp.toLocaleString()} ${pl.sp === 1 ? "couple" : "couples"} (only where none is set yet)</li>
        ${pl.over ? `<li>🌳 A big tree: Family Hub brings in the ${pl.pick.length.toLocaleString()} closest to ${g.start ? "you" : "the first person in the file"}.</li>` : ""}</ul>
      <div class="fh-btns"><button class="btn fh-go">Bring them in</button><button type="button" class="btn sm ghost" data-fhtgedno="1">Cancel</button></div>
      <p class="fine">Nothing changes until you tap Bring them in, and Undo puts it all back. The file stays on this phone.</p></form></div>`; }
  return `${fhFamSeg("ancestry")}
    <div class="fht-anc"><p><b>${P.length}</b> ${P.length === 1 ? "person" : "people"} · <b>${gens}</b> ${gens === 1 ? "generation" : "generations"}${yrs.length ? ` · earliest born <b>${esc(yrs[0])}</b>` : ""}</p>
      ${top.length ? `<h4>📍 Where the family was born</h4><div class="fh-chips">${top.map(([k, n]) => `<span class="fh-chip">${esc(k)}${n > 1 ? ` · ${n}` : ""}</span>`).join("")}</div>` : ""}
      ${her.length ? `<h4>🌍 Heritage</h4>${her.map(p => `<p class="fht-her"><button class="mv-linkb fh-link" data-fhprof="${p.id}">${esc(p.name)}</button> ${esc(fhtP(p.id).heritage)}</p>`).join("")}` : ""}
      ${!top.length && !her.length ? `<p class="hos-hint">Add where people were born and their heritage on their profiles, or bring in a family tree file below.</p>` : ""}</div>
    ${fhAdult() ? `<h4>📥 Bring in a family tree</h4>${imp || `<p>Ancestry, FamilySearch, MyHeritage and most family tree sites can save your tree as a <b>GEDCOM</b> file (.ged). Bring it in and Family Hub adds the people, who their parents and partners are, when and where they were born, and their notes.</p>
      <label class="btn fh-go fht-gedbtn">📄 Choose a .ged file<input type="file" accept=".ged,.gedcom,.GED,text/plain,application/octet-stream" data-fhtged="1" hidden></label>`}` : ""}
    <h4>📤 Save your tree as a GEDCOM file</h4>
    <div class="fh-btns"><button class="btn sm ghost" data-fhtgedout="1">📤 Save a .ged file</button></div>
    <p class="fine">For a family tree site or a cousin. Only what you're allowed to see goes in - each member's own "who sees what" decides their birthday, birthplace, stories and heritage. Phone numbers and photos never go in. Everything stays on this phone until you send the file somewhere.</p>`;
}

// ------------------------------------------------------------ taps and forms
function fhtClick(ds) {
  const F = fh();
  if (ds.fhprof) { if (!fhtPerson(ds.fhprof)) return true; FHT_PROF = ds.fhprof; FH_EDIT = null; FH_MSG = ""; showFh("profile"); return true; }
  if (ds.fhtrel) { if (!fhAdult()) return true; FHT_PROF = ""; FH_EDIT = "prof:new"; FH_MSG = ""; showFh("profile"); return true; }
  if (ds.fhtedit) { const p = fhtPerson(ds.fhtedit); if (!p || !(fhtCanEdit(p) || fhAdult())) return true; FHT_PROF = p.id; FH_EDIT = "prof:" + p.id; FH_MSG = ""; showFh("profile"); return true; }
  if (ds.fhtsharefor) { const m = fhMem(ds.fhtsharefor); if (!m || !fhtCanShare(m)) return true; FHT_SHARE = m.id; showFh("sharing", FH_TAB === "sharing"); return true; }
  if (ds.fhtreldel) { const r = fhtRel(ds.fhtreldel); if (!r || !fhAdult()) return true; fhtForget(r.id); F.relatives = F.relatives.filter(x => x.id !== r.id);
    FHT_PROF = ""; save(); render(); showFh("tree", true); toast(`${r.name} removed from the tree`); return true; }
  if (ds.fhtpicdel) { const p = fhtPerson(ds.fhtpicdel); if (!p || !fhtCanEdit(p)) return true; const T = fhtP(p.id), old = T.pic; delete T.pic; save();
    if (old && typeof fhpDrop === "function") fhpDrop(old); showFh(); toast("Photo removed"); return true; }
  if (ds.fhtgedno) { FHT_GED = null; FH_MSG = ""; showFh("ancestry", true); return true; }
  if (ds.fhtgedout) { fhtGedSave(); return true; }
  return false;
}
// A person leaving the family or the tree leaves no links behind.
function fhtForget(id) {
  const T = fh().tree; if (T[id] && T[id].pic && typeof fhpDrop === "function") fhpDrop(T[id].pic); delete T[id];
  Object.values(T).forEach(x => { if (!x || typeof x !== "object") return; if (Array.isArray(x.parents)) x.parents = x.parents.filter(p => p !== id); if (x.spouse === id) x.spouse = ""; });
}
function fhtSubmit(f, data) {
  const D = f.dataset, F = fh(), bad = m => { FH_MSG = m; fhMsgShow(); return true; };
  if (D.fhtgedgo) { if (FHT_GED && fhIsGedStart(data.start)) FHT_GED.start = data.start; fhtGedApply(); return true; }
  if (D.fhtprof) {
    const isNew = D.fhtprof === "new"; let p = isNew ? null : fhtPerson(D.fhtprof);
    if (isNew ? !fhAdult() : !p || !(fhtCanEdit(p) || fhAdult())) return true;
    if (isNew || p.kind === "rel") { const name = fhTxt(data.name, 40); if (!name) return bad("Type their name.");
      const face = FH_FACES.includes(data.face) && !FHT_PETS_OK.includes(data.face) ? data.face : "🙂";
      if (isNew) { const r = { id: uid(), name, face }; F.relatives.push(r); p = { ...r, kind: "rel" }; } else Object.assign(fhtRel(p.id), { name, face }); }
    const T = fhtP(p.id);
    if (p.kind === "rel") Object.assign(T, { born: fhTxt(data.born, 20), passed: !!data.passed, died: data.passed ? fhTxt(data.died, 20) : "" });
    if (fhAdult()) { const ok = new Set(fhtPeople().map(x => x.id)), no = fhtDesc(p.id), good = v => ok.has(v) && v !== p.id && !no.has(v) ? v : "";
      T.parents = [...new Set([good(data.par1), good(data.par2)].filter(Boolean))];
      const sp = good(data.spouse), old = T.spouse;
      if (old && old !== sp && fhtP(old).spouse === p.id) fhtP(old).spouse = "";
      T.spouse = sp; if (sp) { const S2 = fhtP(sp); if (S2.spouse && S2.spouse !== p.id && fhtPerson(S2.spouse)) fhtP(S2.spouse).spouse = ""; S2.spouse = p.id; } }
    if (isNew || fhtCanEdit(p)) { FHT_TEXT.forEach(([k, , , n]) => { T[k] = fhTxt(data[k], n); }); FHT_LONG.forEach(([k, , , n]) => { T[k] = String(data[k] == null ? "" : data[k]).trim().slice(0, n); }); }
    FHT_PROF = p.id; FH_EDIT = null; FH_MSG = ""; save(); render(); showFh("profile", true); toast(`${p.face || "🙂"} ${p.name} saved`); return true;
  }
  if (D.fhtshare) {
    const m = fhMem(D.fhtshare); if (!m || !fhtCanShare(m)) return true;
    const S2 = F.share[m.id] && typeof F.share[m.id] === "object" ? F.share[m.id] : (F.share[m.id] = {}), others = fhMembers().filter(x => x.id !== m.id);
    FH_FIELDS.forEach(([k]) => { const to = FH_AUD.some(a => a[0] === data["to_" + k]) ? data["to_" + k] : "all";
      S2[k] = { to, ids: to === "some" ? others.filter(o => data[`s_${k}_${o.id}`]).map(o => o.id) : [] }; });
    save(); render(); showFh("sharing", true); toast(`🔐 ${m.name}'s sharing saved`); return true;
  }
  return false;
}

fhMod({
  id: "tree",
  tabs: [["tree", "🌳", "Family tree"], ["sharing", "🔐", "Who sees what"], ["profile", "👤", "Profile"], ["ancestry", "🧬", "Ancestry"]],
  panes: { tree: fhtTreeHtml, profile: fhtProfHtml, sharing: fhtShareHtml, ancestry: fhtAncHtml },
  click: fhtClick,
  submit: fhtSubmit,
  repair: (F, o) => { if (!Array.isArray(F.relatives)) F.relatives = []; else if (!F.relatives.every(o)) F.relatives = F.relatives.filter(o); if (!o(F.tree)) F.tree = {};
    F.relatives.forEach(r => { r.face = fhOkIc(r.face, "🙂"); }); },
  forget: id => fhtForget(id),
  reset: () => { FHT_GED = null; },
  adds: () => fhAdult() ? [{ icon: "🌳", label: "Relative", attrs: 'data-fhtrel="new"', tone: "#10ac84" }] : [],
  context: () => ({ familyTree: fhtPeople().map(p => { const T = fhtP(p.id);
    return { name: p.name, relative: p.kind === "rel" || undefined, passed: T.passed || undefined, parents: T.parents.map(fhtName).filter(Boolean),
      partner: T.spouse ? fhtName(T.spouse) || undefined : undefined, bornIn: fhtVis(p, "place") && T.place ? T.place : undefined,
      heritage: fhtVis(p, "heritage") && T.heritage ? T.heritage : undefined }; }) })
});

// v1.98 Ancestry: the .ged file picked, and "which one is you" changed (the plan is worked out again).
if (typeof document !== "undefined") document.addEventListener("change", async e => {
  const t = e.target; if (typeof MODE === "undefined" || MODE !== "family" || !t || !t.dataset) return;
  if (t.dataset.fhtged) { const f = t.files && t.files[0]; t.value = ""; if (f) await fhtGedRead(f); return; }
  if (t.dataset.fhtgedstart && FHT_GED) { if (fhIsGedStart(t.value)) FHT_GED.start = t.value; setTimeout(() => showFh("ancestry", true), 0); }
});
