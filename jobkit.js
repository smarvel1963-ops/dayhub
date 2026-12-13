/* SAVE AS: jobkit.js · LOCATION: C:/MarvelApps/dayhub/jobkit.js
 * JOB HUB - SHARE A JOB IN, AND FASTER APPLYING (12/13, steps 3 and 4 of the matching plan Scott approved 12/12). Loaded after job.js.
 *  1. SHARE IN: on Android, Share on LinkedIn, Indeed or any site -> Job Hub (share_target in jobhub/manifest.json) opens "Check a Job I
 *     Found" already filled in. Only what the person shared is read; the job's page is never opened or copied by Job Hub. jobhub/sw.js
 *     answers that opening from the phone, so the shared words aren't part of a web address sent to any site.
 *  2. MY USUAL ANSWERS: the questions every application asks, typed once (S.jh.ans), then one-tap copy boxes in the Application Kit.
 *     Never sent to Ask or the AI letter.
 *  3. SEND LETTER + RESUME: both as PDF files to the phone's own Share list. A phone won't share a Word file from a web app (Word is not on
 *     the browsers' list of shareable files - developer.mozilla.org, Navigator.share, read 12/13/2026), so the PDF is made here on the
 *     phone. A name a plain PDF font can't write goes as a text file instead of being changed. Job Hub never sends or submits anything:
 *     the person picks the app, reads it over and taps Send. Emailing from the posting's own address (job.js) stays as the other way.
 * Every top-level name is jk / JK.
 */
"use strict";

// ------------------------------------------------------------ 1. a job shared from another app
let JK_IN = null;                   // { t, co, loc, url, text } waiting for Check a Job I Found
// What other apps hand over: usually the page's title, and the link inside the text. Read plainly; the person checks it before saving.
function jkShareRead(title, text, url) {
  const one = v => String(v || "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim(), all = one(text), m = (one(url) + " " + all + " " + one(title)).match(/https?:\/\/[^\s<>"']+/i);
  const link = m ? m[0].replace(/[).,;!?\]]+$/, "").slice(0, 500) : "", noLink = v => one(v).replace(/https?:\/\/[^\s<>"']+/gi, " ").replace(/[ \t]+/g, " ").trim();
  const site = /\s*[|\-–—·:]\s*(linkedin|indeed(?:\.com)?|glassdoor|ziprecruiter|monster(?:\.com)?|simplyhired|careerbuilder|dice(?:\.com)?|usajobs(?:\.gov)?|google(?: search)?|jobs?)\s*$/i;
  let body = noLink(text).slice(0, 6000), t = noLink(title).replace(/\s+/g, " ").slice(0, 200), co = "", loc = "", r;
  if (!t && body && body.length <= 160) { t = body.replace(/\s+/g, " "); body = ""; }
  if (body.replace(/\s+/g, " ") === t) body = "";
  while (site.test(t)) t = t.replace(site, "").trim();
  const place = v => /,\s*[A-Z]{2}(?:\s+\d{5})?$|\b(?:remote|anywhere)\b/i.test(v) && v.length <= 60;
  if ((r = t.match(/^(.{2,60}?) (?:is )?hiring (?:an? )?(.{2,120}?)(?: in (.{2,60}))?$/i))) { co = r[1]; t = r[2]; loc = r[3] || ""; }          // LinkedIn's page title
  else if ((r = t.match(/^(?:check out|see|look at) this job(?: posting)?(?: at (.{2,60}?))?(?: on linkedin)?[:.!]*$/i))) { co = r[1] || ""; t = ""; }     // LinkedIn's share line: no title in it
  else { const p = t.split(/\s+[|\-–—·]\s+/).map(x => x.trim()).filter(Boolean);
    if (p.length > 1) { t = p[0]; p.slice(1).forEach(x => { if (!loc && place(x)) loc = x; else if (!co) co = x; }); }
    else if ((r = t.match(/^(.{3,80}?) at ([A-Z0-9].{1,59})$/))) { t = r[1]; co = r[2]; } }
  const c = (v, n) => v.replace(/\s+/g, " ").trim().slice(0, n);
  return link || t || body ? { t: c(t, 120), co: c(co, 80), loc: c(loc, 80), url: link, text: body } : null;
}
function jkShareTake() {             // once, as the page opens; the address is cleaned right away
  if (typeof location === "undefined" || typeof MODE === "undefined" || MODE !== "job") return;
  let q; try { q = new URLSearchParams(location.search); } catch (e) { return; }
  const keys = ["sh_title", "sh_text", "sh_url"], h = /^#sh_/.test(location.hash) ? new URLSearchParams(location.hash.slice(1)) : null;   // the worker moves it behind the "#", which no request ever carries
  if (h) q = h; else if (!keys.some(k => q.has(k))) return;
  JK_IN = jkShareRead(q.get("sh_title"), q.get("sh_text"), q.get("sh_url"));
  try { history.replaceState(null, "", location.pathname + (h ? "" : location.hash)); } catch (e) { /* the address stays as it is */ }
}
function jkShareOpen() {             // after the app has drawn itself, and again right after the Welcome when that comes first
  if (!JK_IN || !jhSet() || jhPaused()) return false;
  const J = jh(), had = JK_IN.url && J.mine.find(x => x.url === JK_IN.url);
  if (had) { JK_IN = null; JH_CUR = had.id; JH_JTAB = "over"; JH_STACK = []; showJh("job", false); jhNavEnsure(); toast("You already have this job - here it is"); return true; }
  JH_STACK = []; jhReset(); showJh("paste", false); jhNavEnsure(); return true;
}
const jkShareHtml = () => JK_IN ? `<p class="jh-shared"><b>Shared into Job Hub.</b> Check what's filled in${JK_IN.text.length < 200 ? `, and paste the job's wording if you can - the app you shared from sent ${JK_IN.url && !JK_IN.t ? "only a link" : "just the basics"}` : ""}. <button type="button" class="jh-link" data-jkclear="1">Start empty</button></p>` : "";
if (typeof window !== "undefined") { jkShareTake(); window.addEventListener("load", () => setTimeout(() => { if (JK_IN) jkShareOpen(); }, 60)); }

// ------------------------------------------------------------ 2. my usual answers
const JK_ASK = [["auth", "Are you allowed to work in the U.S.?", "e.g. Yes"], ["spons", "Will you need a visa sponsor?", "e.g. No"], ["start", "When can you start?", "e.g. Two weeks after an offer"],
  ["pay", "What pay are you looking for?", "e.g. $70,000 to $80,000"], ["hours", "Days and hours you can work", "e.g. Monday to Friday, days"], ["move", "Would you move for the job?", "e.g. Yes, within Arkansas"],
  ["lic", "Licenses and certificates", "e.g. CDL Class A, OSHA 10"], ["refs", "References", "Name, how you know them, phone or email - one per line"]];
const JK_OWN = 6;                   // how many questions of their own they can add
function jkAns() {                   // outside data (a backup) is checked here too
  const J = jh(), A = J.ans && typeof J.ans === "object" && !Array.isArray(J.ans) ? J.ans : {}, long = v => (typeof v === "string" || typeof v === "number" ? String(v) : "").replace(/\r/g, "").trim().slice(0, 1200);
  const out = { own: Array.isArray(A.own) ? A.own.filter(x => x && typeof x === "object").map(x => ({ q: long(x.q).replace(/\s+/g, " ").slice(0, 120), a: long(x.a) })).filter(x => x.q || x.a).slice(0, JK_OWN) : [] };
  JK_ASK.forEach(([k]) => { out[k] = long(A[k]); }); J.ans = out; return out;
}
const jkAnsFields = () => { const A = jkAns(); return [...JK_ASK.map(([k, q]) => [q, A[k]]), ...A.own.map(x => [x.q || "My answer", x.a])].filter(x => x[1]); };   // [question, answer] copy boxes
function jkAnsHtml() {
  const A = jkAns(), own = [...A.own, ...(A.own.length < JK_OWN ? [{ q: "", a: "" }] : [])];
  return `${jhHero("doc", "My Usual", "Answers", "The questions every application asks. Type them once, then copy each one with a tap.", { brk: true })}
    <form class="jh-panel jh-form" data-jkans="1"><div class="jh-ans">
      ${JK_ASK.map(([k, q, ph]) => `<label><small>${esc(q)}</small>${k === "refs" ? `<textarea name="a_${k}" rows="4" maxlength="1200" placeholder="${esc(ph)}">${esc(A[k])}</textarea>` : `<input name="a_${k}" maxlength="300" value="${esc(A[k])}" placeholder="${esc(ph)}" autocomplete="off">`}</label>`).join("")}
      <h3 class="jh-h3">Questions of Your Own</h3>
      ${own.map((x, i) => `<label><small>Question</small><input name="q_${i}" maxlength="120" value="${esc(x.q)}" placeholder="e.g. Why do you want to work here?" autocomplete="off"></label>
        <label><small>Your answer</small><textarea name="o_${i}" rows="3" maxlength="1200">${esc(x.a)}</textarea></label>`).join("")}</div>
      <p class="fine">Kept with your other Job Hub data on this phone, and in your own backup if you make one. Never sent to Ask or the AI letter. Don't put your Social Security number, bank details or passwords here.</p>
      <button class="jh-cta">Save My Answers</button></form>`;
}
function jkAnsSave(data) {
  const A = { own: [] }; JK_ASK.forEach(([k]) => { A[k] = String(data["a_" + k] || ""); });
  for (let i = 0; i < JK_OWN; i++) { const q = jhTxt(data["q_" + i], 120), a = String(data["o_" + i] || "").trim(); if (q || a) A.own.push({ q, a }); }
  jh().ans = A; jkAns(); save();
}

// ------------------------------------------------------------ 3. the letter and the resume, together, through the phone's Share list
// A small PDF made on the phone (letter size, the standard Helvetica every PDF reader has). paras = the same list the Word file is made of.
const JK_W = [[278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584],
  [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584]];
const JK_CP = { "€": 128, "‚": 130, "„": 132, "…": 133, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151, "™": 153, "Š": 138, "š": 154, "Ž": 142, "ž": 158, "Œ": 140, "œ": 156, "Ÿ": 159 };
const JK_CPW = { 133: 1000, 145: 222, 146: 222, 147: 333, 148: 333, 149: 350, 150: 556, 151: 1000, 153: 1000, 160: 278, 183: 278 };
const jkTidy = t => String(t == null ? "" : t).normalize("NFC").replace(/\t/g, "    ").replace(/[\u2010\u2011\u2212]/g, "-").replace(/[\u25cf\u25aa\u25ab\u25e6\u25cb\u25a0\u2023\u2043\u2219\uf0b7\uf0a7]/g, "\u2022").replace(/\u2032/g, "'").replace(/\u2033/g, '"').replace(/[\u2192\u27a2\u27a4]/g, ">").replace(/[\u2713\u2714]/g, "\u2022").replace(/[\u2000-\u200a\u202f\u205f]/g, " ").replace(/[\u200b-\u200f\u2060\ufeff\ufe0e\ufe0f]/g, "").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/g, "");
const jkCode = ch => { const c = ch.codePointAt(0); return (c >= 32 && c <= 126) || (c >= 160 && c <= 255) ? c : JK_CP[ch] || 0; };
const jkPdfCan = paras => paras.every(p => [...jkTidy(p.t)].every(ch => ch === "\n" || jkCode(ch)));   // can the plain font write every letter as it is?
function jkPdf(paras, title) {
  const W = 612, H = 792, MX = 54, MY = 50, pages = []; let cur = null, y = 0;
  const cw = (ch, b) => { const c = jkCode(ch); if (c >= 32 && c <= 126) return JK_W[b][c - 32]; if (JK_CPW[c]) return JK_CPW[c]; const d = ch.normalize("NFD").charCodeAt(0); return d >= 32 && d <= 126 ? JK_W[b][d - 32] : 600; };
  const wide = (t, b, z) => [...t].reduce((a, ch) => a + cw(ch, b), 0) * z / 1000;
  const lit = t => "(" + [...t].map(ch => { const c = jkCode(ch) || 63; return c === 40 || c === 41 || c === 92 ? "\\" + String.fromCharCode(c) : String.fromCharCode(c); }).join("") + ")";
  const page = () => { cur = []; pages.push(cur); y = H - MY; };
  const wrap = (t, b, z, w0, w1) => { const out = []; let ln = "";
    const room = () => out.length ? w1 : w0;
    t.split(" ").forEach(word => { let wd = word; const tryL = ln ? ln + " " + wd : wd; if (wide(tryL, b, z) <= room()) { ln = tryL; return; }
      if (ln) { out.push(ln); ln = ""; }
      while (wide(wd, b, z) > room()) { let n = 1; while (n < wd.length && wide(wd.slice(0, n + 1), b, z) <= room()) n++; out.push(wd.slice(0, n)); wd = wd.slice(n); }   // one very long word (a web address)
      ln = wd; });
    out.push(ln); return out; };
  page();
  paras.forEach((p, i) => {
    const b = p.b ? 1 : 0, z = p.size || 11, lh = z * 1.25, left = MX + (p.ind ? 18 : 0), hang = p.ind ? 11 : 0; let first = true;
    const lines = jkTidy(p.t).split("\n").flatMap(t => wrap(t, b, z, W - MX - left + (hang && first ? hang : 0), W - MX - left));
    if (cur.length) y -= (p.gap || 0) / 20;
    if (y - lh * Math.min(lines.length, 2) - (p.b && i < paras.length - 1 ? 30 : 0) < MY && cur.length) page();   // a heading never sits alone at the bottom
    lines.forEach(ln => { if (y - lh < MY) page(); y -= lh; const x = left - (first ? hang : 0); first = false;
      if (ln) cur.push(`BT /F${b + 1} ${z} Tf ${p.soft ? "0.33 g" : "0 g"} ${x.toFixed(2)} ${(y + lh * 0.25).toFixed(2)} Td ${lit(ln)} Tj ET`); });
    y -= (p.after == null ? 60 : p.after) / 20;
  });
  const obj = [], add = t => { obj.push(t); return obj.length; };
  add("<< /Type /Catalog /Pages 2 0 R >>"); add(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${6 + i * 2} 0 R`).join(" ")}] >>`);
  add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"); add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  add(`<< /Title <FEFF${[...String(title || "").slice(0, 100)].flatMap(ch => [...Array(ch.length).keys()].map(i => ch.charCodeAt(i).toString(16).toUpperCase().padStart(4, "0"))).join("")}> /Producer (Job Hub) >>`);
  pages.forEach((c, i) => { const st = c.join("\n"); add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`); add(`<< /Length ${st.length} >>\nstream\n${st}\nendstream`); });
  let out = "%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n"; const at = [];
  obj.forEach((t, i) => { at.push(out.length); out += `${i + 1} 0 obj\n${t}\nendobj\n`; });
  const x0 = out.length; out += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${at.map(n => String(n).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x0}\n%%EOF\n`;
  const u8 = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) u8[i] = out.charCodeAt(i);
  return u8;
}
// One file to share or save: a PDF, or plain text when the PDF's font can't write every letter in it.
function jkFile(paras, name) {
  const nm = String(name).replace(/[^\p{L}\p{N} .()-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 100) || "Job Hub";
  return jkPdfCan(paras) ? new File([jkPdf(paras, nm)], nm + ".pdf", { type: "application/pdf" }) : new File([paras.map(p => p.t).join("\n")], nm + ".txt", { type: "text/plain" });
}
function jkFiles(id) {
  const J = jh(), V = J.cv, x = J.jobs[id], l = jhLetterFor(id), who = (V.name || S.name || "My").trim(), out = [];
  if (l && l.text.trim()) out.push(jkFile(jhLetterParas(l), `${who} cover letter${x && x.co ? " - " + x.co : ""}`));
  if (V.exp.length || V.sum || V.skills.length) out.push(jkFile(jhResumeParas(), `${who} resume`));
  return out;
}
const jkPdfs = (id, l) => jkPdfCan(jhResumeParas()) && (!l || !l.text.trim() || jkPdfCan(jhLetterParas(l)));   // will every file be a PDF?
let JK_CAN = null, JK_SENT = "";
function jkCanShare() {              // does this phone share PDF files? (asked once, with an empty one)
  if (JK_CAN === null) { try { JK_CAN = !!(navigator.share && navigator.canShare && navigator.canShare({ files: [new File([new Uint8Array(1)], "a.pdf", { type: "application/pdf" })] })); } catch (e) { JK_CAN = false; } }
  return JK_CAN;
}
function jkSendHtml(x, mail) {       // in the Application Kit, above the email and the employer's site
  const V = jh().cv, res = !!(V.exp.length || V.sum || V.skills.length), l = jhLetterFor(x.id); if (!res) return ""; const two = !!(l && l.text.trim()), pdf = jkPdfs(x.id, l);
  const plain = pdf ? "" : `<p class="fine">Some letters in it can't go in a simple PDF, so ${two ? "they go as plain text files" : "it goes as a plain text file"}. The Word file above keeps the look.</p>`;
  if (!jkCanShare()) return `<div class="jh-actions"><button class="jh-btn line" data-jksave="${esc(x.id)}">${jhIco("download")} Save as ${pdf ? "PDF" : "Text"}</button></div>${plain}`;
  return `<button class="jh-btn gold" data-jksend="${esc(x.id)}">${jhIco("share")} Send ${two ? "Letter + Resume" : "My Resume"}</button>
    <p class="fine">Opens your phone's Share list with ${two ? "both files" : "the file"}${pdf ? (two ? " as PDFs" : " as a PDF") : ""}. Pick your email app, read it over, then tap Send.${mail ? ` Send it to <b>${esc(mail)}</b> - we try to copy that for you to paste.` : ""}</p>${plain}
    ${JK_SENT === x.id && x.st === "saved" ? `<div class="jh-actions"><button class="jh-btn line" data-jhstage="applied" data-jhid="${esc(x.id)}">${jhIco("check")} I sent it - mark it Applied</button></div>` : ""}
    <button class="jh-link" data-jksave="${esc(x.id)}">Save the file${two ? "s" : ""} on my phone instead</button>`;
}
async function jkSend(id) {
  const x = jh().jobs[id]; if (!x) return;
  const files = jkFiles(id), to = jhApplyEmail(id), V = jh().cv; if (!files.length) return;
  if (!navigator.canShare || !navigator.canShare({ files })) { jkSave(id); return; }
  if (to && navigator.clipboard) { try { navigator.clipboard.writeText(to).then(() => toast(`📋 ${to} copied - paste it in To`)).catch(() => {}); } catch (e) { /* they can read it on the page */ } }
  try { await navigator.share({ files, title: `Application: ${x.t}${V.name ? " - " + V.name : ""}` }); JK_SENT = id; if (JH_OPEN && JH_TAB === "apply") showJh(); }
  catch (e) { if (!e || e.name !== "AbortError") { toast("This phone wouldn't share the files - saving them instead"); jkSave(id); } }   // AbortError = they closed the Share list
}
function jkSave(id) { const f = jkFiles(id); f.forEach((x, i) => setTimeout(() => jhSaveBlob(x, x.name, f.length > 1 ? "⬇ Letter and resume saved (in Downloads)" : "⬇ Saved (in Downloads)"), i * 700)); }

// ------------------------------------------------------------ taps and forms (asked by job.js)
function jkClick(ds) {
  if (ds.jkclear) { JK_IN = null; showJh(); return true; }
  if (ds.jksend) { jkSend(ds.jksend); return true; }
  if (ds.jksave) { jkSave(ds.jksave); return true; }
  return false;
}
function jkSubmit(f, data) {
  if (!f.dataset.jkans) return false;
  jkAnsSave(data); toast("Saved ✓ - they're copy boxes in every Application Kit now"); jhBack(); return true;
}
if (typeof module !== "undefined" && module.exports) module.exports = { jkShareRead, jkPdf, jkPdfCan, jkTidy };
