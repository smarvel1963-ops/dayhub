/* SAVE AS: petbook.js · LOCATION: C:/MarvelApps/dayhub/petbook.js
 * PET HUB - THE MEMORY BOOK AND THE REST OF THE 25 IDEAS THAT STAY ON THE PHONE (Scott 12/15: "run projects thru the nite"; the list is
 * C:/MarvelDesktop/docs/FROM_SCOTT_CHATGPT_APPS_2026-11-28.txt). Fetched by pet.js when Pet Hub opens (kept for offline like every other file).
 *  - Memory Book (idea 4): a real book made from the photos and stories already in Pet Hub - cover, all about, the years, Then & Now, the
 *    numbers, a page for your own words. Drawn on the phone and saved as ONE PDF file (ptbPdf writes the file itself), so it works in the
 *    Google Play apps too, where there is no print screen. Any printer or copy shop can print it.
 *  - Lost-pet poster (17): a big picture to post or print + the same words to paste. Only what the owner typed goes on it; never the chip number.
 *  - Health journal (19): eating, energy, what you noticed, your note. Records only. Nothing here reads them, scores them or says what they mean.
 *  - Walk log (20): a start / stop timer or typed minutes and miles. No GPS, no map.
 *  - Costs (11): what you type + the costs already on the vet visits. Supplies (24): what runs out, and when, by the days you typed.
 *  - Shot record (10): one page, from the shots you typed ("not a certificate").   - Tricks (14): short steps, Learning / Knows it.
 *  - Travel checklist (18): what to pack, ticked per pet, and what its own records already say about the trip papers.
 * RULES: nothing here leaves the phone unless the owner taps Share or Save. New lists: S.pt.journal, walks, costs, supplies; on a pet: book, poster,
 * tricks, pack. They stay on this phone (and in its own backup) - the Care Team doesn't carry them. Every top-level name is ptb / PTB.
 */
"use strict";
const PTB_EAT = [["same", "😋", "As usual"], ["less", "🥄", "Less"], ["more", "🍽️", "More"], ["none", "🚫", "Didn't eat"]];
const PTB_EN = [["same", "🙂", "As usual"], ["low", "🪫", "Low"], ["high", "⚡", "High"]];
const PTB_SAW = ["Threw up", "Loose poop", "No poop", "Scratching", "Limping", "Coughing", "Sneezing", "Drinking a lot", "Hiding", "Shaking", "Restless night"];
const PTB_COST = [["food", "🍖", "Food & treats"], ["vet", "🩺", "Vet"], ["med", "💊", "Medicine"], ["groom", "🛁", "Grooming"], ["gear", "🧸", "Toys & gear"], ["ins", "🛡️", "Insurance"], ["sit", "🧳", "Sitter & boarding"], ["other", "✨", "Other"]];
const PTB_SUP = [["food", "🍖", "Food"], ["treat", "🍪", "Treats"], ["litter", "🧹", "Litter / bedding"], ["bags", "🧻", "Bags & pads"], ["med", "🧴", "Flea, tick & meds"], ["other", "📦", "Other"]];
const PTB_LOW = 5;                   // days left when a supply counts as low
const PTB_TRICKS = {
  dog: [["sit", "🪑", "Sit", ["Hold a treat at the nose, then lift it slowly up and back.", "The bottom goes down: say “Sit” and give the treat.", "A few tries, then stop while it's fun."]],
    ["down", "⬇️", "Down", ["Start from Sit, treat at the nose.", "Draw it down to the floor, then a little forward.", "Elbows touch the floor: say “Down” and reward."]],
    ["stay", "✋", "Stay", ["Ask for a Sit. Say “Stay”, wait two seconds, reward.", "Add a second or a step at a time.", "Come back to your dog to give the treat."]],
    ["come", "🏃", "Come", ["Start a few steps away, indoors.", "Say the name and “Come!” in a happy voice.", "Big reward every time. Never call to scold."]],
    ["leave", "🙅", "Leave it", ["Close a treat in your fist and let your dog sniff.", "The moment it backs off, say “Yes” and give a treat from the other hand.", "Later, try it with a treat on the floor under your hand."]],
    ["leash", "🦮", "Walk nicely", ["Reward beside your leg every few steps.", "Leash goes tight: stop and stand still.", "Walk on when it goes loose."]],
    ["paw", "🤝", "Shake", ["Hold a treat in your closed hand at chest height.", "Most dogs paw at it: say “Shake” and open the hand.", "Then offer an empty hand and reward from the other."]],
    ["bed", "🛏️", "Go to bed", ["Toss a treat on the bed and say “Bed”.", "Reward again while it stays there.", "Build up from seconds to minutes."]],
    ["roll", "🔄", "Roll over", ["Start from Down on a soft floor.", "Move the treat from the nose round to the shoulder.", "Reward a half roll first, then the whole roll. Skip it for a sore back."]]],
  cat: [["name", "👂", "Knows its name", ["Say the name once when it's calm.", "It looks at you: treat.", "Ten quick goes a day."]],
    ["sit", "🪑", "Sit", ["Hold a treat over the head and move it slowly back.", "The bottom goes down: treat.", "Add the word once it's easy."]],
    ["five", "🙏", "High five", ["Hold a treat just above the paw's reach.", "It lifts a paw to touch your hand: treat.", "Raise your open hand a little each time."]],
    ["carrier", "🧳", "Happy in the carrier", ["Leave the carrier out with a blanket and treats inside.", "Feed a meal in the doorway, then inside.", "Shut the door for a few seconds and build up."]],
    ["come", "🏃", "Come when called", ["Use the same word before every meal.", "Then call from another room.", "Always a treat at the end."]]],
  bird: [["step", "👆", "Step up", ["Offer a finger or a perch at the lower chest.", "Say “Step up” and reward the first foot.", "Keep it short and calm."]], ["touch", "🎯", "Touch the stick", ["Show the end of a clean stick.", "It touches it with the beak: reward.", "Move the stick a little further each time."]]],
  rabbit: [["come", "🏃", "Come for a treat", ["Shake the treat tub and say the name.", "Reward at your hand, down on the floor.", "Same word every day."]], ["hop", "🚧", "Hop a low bar", ["Lay a soft bar flat on a rug.", "Lead it over with a bit of greens.", "Raise it only a little. Never lift or push."]]],
  horse: [["stand", "🐎", "Stand still", ["Ask it to halt and loosen the rope.", "Count to five, then praise.", "Add a few seconds each day."]], ["back", "↩️", "Back up", ["Stand in front, light pressure on the rope.", "One step back: let go at once.", "Build up step by step."]], ["head", "⬇️", "Lower the head", ["Light hand behind the ears.", "It drops a little: take the hand off.", "Handy for the halter and the vet."]]],
  other: [["hand", "🤲", "Happy to be handled", ["Sit close and let it come to you.", "A calm touch, then a treat if it takes one.", "A minute or two, every day."]]],
};
const PTB_MAX = 80;                  // pages in one book (a phone has to hold them all while it makes the file)
const PTB = { page: 0, n: 0, busy: "", cf: "", made: null };  // page = the book page on screen; n = the newest drawing (an older one is dropped); made = the finished file, until something in it changes

// ------------------------------------------------------------ the records: only known choices and plain short text survive (a backup file is outside data)
function ptbClean(P) {
  const num = (v, lo, hi) => { const n = Number(v); return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : 0; }, r2 = n => Math.round(n * 100) / 100;
  const keep = (k, ok) => { const L = Array.isArray(P[k]) ? P[k] : (P[k] = []), G = L.filter(ok); if (G.length !== L.length) P[k] = G; };   // the same list, unless there is junk to drop: a row being added must not land in an old copy
  ["journal", "walks", "costs", "supplies"].forEach(k => keep(k, x => x && typeof x === "object" && !Array.isArray(x) && /^[\w-]{1,40}$/.test(String(x.id || ""))));
  const pick = (L, v) => L.some(x => x[0] === v) ? v : "";
  keep("journal", j => ptIsD(j.date)); P.journal.forEach(j => { j.eat = pick(PTB_EAT, j.eat); j.en = pick(PTB_EN, j.en); j.saw = Array.isArray(j.saw) ? PTB_SAW.filter(s => j.saw.includes(s)) : []; j.note = ptTxt(typeof j.note === "string" ? j.note : "", 400); });
  keep("walks", w => ptIsD(w.date)); P.walks.forEach(w => { w.min = Math.round(num(w.min, 0, 1440)); w.mi = r2(num(w.mi, 0, 200)); w.where = ptTxt(typeof w.where === "string" ? w.where : "", 50); if (!ptIsT(w.time)) w.time = ""; });
  keep("costs", c => ptIsD(c.date) && Number(c.amt) > 0); P.costs.forEach(c => { c.amt = r2(num(c.amt, 0, 1e6)); c.cat = pick(PTB_COST, c.cat) || "other"; c.what = ptTxt(typeof c.what === "string" ? c.what : "", 50); });
  keep("supplies", s => ptIsD(s.from)); P.supplies.forEach(s => { s.name = ptTxt(typeof s.name === "string" ? s.name : "", 40) || "Supplies"; s.kind = pick(PTB_SUP, s.kind) || "other"; s.days = Math.max(1, Math.round(num(s.days, 1, 730))); });
  if (P.walkOn && !(P.walkOn && typeof P.walkOn === "object" && Number(P.walkOn.at) > 0 && typeof P.walkOn.pet === "string")) delete P.walkOn;
}
const ptbMoney = n => "$" + Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ptbObj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
const ptbRow = (ic, b, small, right) => `<div class="pt-row"><span class="pt-careic">${ic}</span><span class="grow"><b>${b}</b>${small ? `<small>${small}</small>` : ""}</span>${right || ""}</div>`;
const ptbX = (k, id, name) => `<button class="pt-x" data-ptdel="${k}:${esc(id)}" aria-label="Delete ${esc(name)}">✕</button>`;
const ptbChips = (name, L, on, type = "radio") => `<div class="pt-bkchips">${L.map(([k, ic, l]) => `<label><input type="${type}" name="${name}" value="${esc(k)}" ${(Array.isArray(on) ? on.includes(k) : on === k) ? "checked" : ""}><span>${ic ? ic + " " : ""}${esc(l)}</span></label>`).join("")}</div>`;
const ptbWho = id => id && ptPet(id) ? ptPet(id).name : "Everyone";
const ptbDays = iso => Math.round((parseDay(today()) - parseDay(iso)) / 86400000);

// ------------------------------------------------------------ saving a file / sharing words (the same two ways the Card Studio uses)
async function ptbFile(blob, name, title, done, shareFirst) {
  const safe = name.replace(/[^\w.-]+/g, "-"), file = typeof File !== "undefined" ? new File([blob], safe, { type: blob.type }) : null;
  if (shareFirst && file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); toast(done); return true; } catch (e) { if (e && e.name === "AbortError") return false; } }
  const a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = safe; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000);
  toast(done); return true;
}
async function ptbWords(title, text, done) {
  if (navigator.share) { try { await navigator.share({ title, text }); toast(done); return; } catch (e) { if (e && e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(text); toast("📋 Copied - paste it where you need it"); } catch (e) { toast("Couldn't copy it on this phone"); }
}
// A PDF file from finished page pictures (JPEG), 8.5 x 11 inches each. Written by hand: a catalog, a page list, and one page + one picture each.
function ptbPdf(pages, title) {
  const enc = new TextEncoder(), parts = [], at = []; let len = 0;
  const put = x => { const b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, head, data) => { at[n] = len; put(`${n} 0 obj\n${head}\n`); if (data) { put("stream\n"); put(data); put("\nendstream\n"); } put("endobj\n"); };
  const hex = "FEFF" + [...String(title)].flatMap(c => c.length > 1 ? [c.charCodeAt(0), c.charCodeAt(1)] : [c.charCodeAt(0)]).map(c => c.toString(16).padStart(4, "0").toUpperCase()).join("");
  put("%PDF-1.4\n"); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>"); obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 3} 0 R`).join(" ")}] >>`); obj(3, `<< /Title <${hex}> /Producer (Pet Hub) >>`);
  pages.forEach((p, i) => { const n = 4 + i * 3, draw = enc.encode("q 612 0 0 792 0 0 cm /P Do Q");
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /XObject << /P ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
    obj(n + 1, `<< /Length ${draw.length} >>`, draw);
    obj(n + 2, `<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.data.length} >>`, p.data); });
  const start = len, total = 4 + pages.length * 3;
  put(`xref\n0 ${total}\n0000000000 65535 f \n`); for (let i = 1; i < total; i++) put(String(at[i]).padStart(10, "0") + " 00000 n \n");
  put(`trailer\n<< /Size ${total} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}
async function ptbJpeg(c, q) { const b = await new Promise(r => c.toBlob(r, "image/jpeg", q)); if (!b) throw new Error("no picture"); return { w: c.width, h: c.height, data: new Uint8Array(await b.arrayBuffer()) }; }

// ------------------------------------------------------------ drawing: a page is 1275 x 1650 (letter, 150 dots an inch); s = how big it's drawn
const PTB_W = 1275, PTB_H = 1650;
const PTB_LOOKS = { story: { n: "Storybook", ic: "🧸", bg: "#fff6ea", ink: "#1f2b5e", soft: "#7a7a94", hot: "#e2483c", card: "#ffffff", tape: "#ffe08a", tilt: 1, head: '"Fredoka"' },
  classic: { n: "Classic", ic: "🤍", bg: "#ffffff", ink: "#2b2b33", soft: "#75757f", hot: "#8a5a2b", card: "#ffffff", tape: "", tilt: 0, head: 'Georgia, "Times New Roman"' },
  night: { n: "Night sky", ic: "🌙", bg: "#131a3a", ink: "#fff3d6", soft: "#b9c0e6", hot: "#ffd166", card: "#ffffff", tape: "#ffd166", tilt: 1, head: '"Fredoka"' } };
const ptbEmo = s => `${s}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
const ptbFont = (look, w, s, head) => `${w} ${s}px ${head ? look.head + ", " : ""}"Nunito", "Segoe UI", Arial, sans-serif`;
async function ptbFonts() { try { if (document.fonts && document.fonts.load) await Promise.race([Promise.all([document.fonts.load('700 80px "Fredoka"'), document.fonts.load('800 40px "Nunito"'), document.fonts.load('600 40px "Nunito"')]), new Promise(r => setTimeout(r, 900))]); } catch (e) { /* the phone's own font */ } }
async function ptbPic(id) {
  if (!id) return null;
  try { const d = PT_IMG[id] || await ptIdb("readonly", s => s.get(id)); if (!d) return null;
    return await new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = d; }); } catch (e) { return null; }
}
const ptbRnd = i => Math.abs((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1);
function ptbCover(x, img, X, Y, W, H, r) {   // fills the box, keeps the middle (a little above it: faces sit high)
  x.save(); ptRR(x, X, Y, W, H, r); x.clip(); const k = Math.max(W / img.width, H / img.height), w = img.width * k, h = img.height * k; x.drawImage(img, X + (W - w) / 2, Y + (H - h) * .38, w, h); x.restore();
}
// A photo on the page: a white print with a strip of tape (Storybook, Night sky) or a plain thin frame (Classic). The whole photo shows.
function ptbPhoto(x, L, img, cx, cy, maxW, maxH, tilt, emo, tone) {
  const pad = L.tape ? 20 : 8, k = img ? Math.min((maxW - pad * 2) / img.width, (maxH - pad * 2) / img.height) : 0, w = img ? img.width * k : Math.min(maxW, maxH) * .8, h = img ? img.height * k : Math.min(maxW, maxH) * .8;
  x.save(); x.translate(cx, cy); if (L.tilt) x.rotate(tilt);
  x.shadowColor = "rgba(20,26,56,.28)"; x.shadowBlur = 26; x.shadowOffsetY = 10; x.fillStyle = L.card; ptRR(x, -w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2, L.tape ? 10 : 2); x.fill(); x.shadowColor = "transparent";
  if (img) x.drawImage(img, -w / 2, -h / 2, w, h);
  else { x.fillStyle = tone; x.globalAlpha = .45; x.fillRect(-w / 2, -h / 2, w, h); x.globalAlpha = 1; x.font = ptbEmo(Math.min(w, h) * .5); x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(emo, 0, 8); }
  if (!L.tape) { x.strokeStyle = "#d9d3c7"; x.lineWidth = 2; x.strokeRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2); }
  else { x.fillStyle = L.tape; x.globalAlpha = .75; x.fillRect(-75, -h / 2 - pad - 20, 150, 42); x.globalAlpha = 1; }
  x.restore(); x.textBaseline = "alphabetic";
}
function ptbPaper(x, L, n, name, seed) {
  x.fillStyle = L.bg; x.fillRect(0, 0, PTB_W, PTB_H);
  if (L === PTB_LOOKS.story) { x.fillStyle = "rgba(226,72,60,.07)"; for (let i = 0; i < 7; i++) ptPaw(x, 60 + ptbRnd(seed * 9 + i) * (PTB_W - 120), 60 + ptbRnd(seed * 5 + i + 40) * (PTB_H - 120), 70, ptbRnd(i + seed) * 3 - 1.5); }
  if (L === PTB_LOOKS.night) { x.fillStyle = "#ffffff"; for (let i = 0; i < 70; i++) { x.globalAlpha = .2 + ptbRnd(i + seed) * .6; x.beginPath(); x.arc(ptbRnd(seed * 7 + i) * PTB_W, ptbRnd(seed * 3 + i + 99) * PTB_H, 1 + ptbRnd(i + 5) * 3, 0, 7); x.fill(); } x.globalAlpha = 1; }
  if (L === PTB_LOOKS.classic) { x.strokeStyle = "#d9d3c7"; x.lineWidth = 3; x.strokeRect(45, 45, PTB_W - 90, PTB_H - 90); }
  if (n) { x.fillStyle = L.soft; x.font = ptbFont(L, 700, 26); x.textAlign = "left"; x.fillText(name, 90, PTB_H - 72); x.textAlign = "right"; x.fillText(String(n), PTB_W - 90, PTB_H - 72); }
}

// ------------------------------------------------------------ THE MEMORY BOOK (idea 4)
const ptbBook = p => { const b = ptbObj(p && p.book); return { t: ptTxt(typeof b.t === "string" ? b.t : "", 40), line: ptTxt(typeof b.line === "string" ? b.line : "", 90), look: PTB_LOOKS[b.look] ? b.look : p && p.passed ? "night" : "story", pics: b.pics === true, off: Array.isArray(b.off) ? b.off.filter(v => typeof v === "string").slice(0, 500) : [] }; };
const ptbTitle = p => ptbBook(p).t || `${p.name}'s Story`;
const ptbMems = p => ptOf(pt().mems, p.id).filter(m => ptIsD(m.date)).sort((a, b) => a.date.localeCompare(b.date));
const ptbUsed = p => { const B = ptbBook(p); return ptbMems(p).filter(m => !B.off.includes(m.id) && (!B.pics || m.photo)); };
const ptbAgeAt = (p, d) => p.bday && !p.est && d >= p.bday ? ptAgeTxt(p, "short", d) : "";
const ptbTurned = (p, yr) => { const n = p.bday && !p.est ? Number(yr) - Number(p.bday.slice(0, 4)) : 0; return n > 0 && yr + p.bday.slice(4) <= (p.passed || today()) ? `${p.name} turned ${n}` : ""; };   // only once that birthday came
// The book as a list of pages. Memories flow down the page: a long story with a photo gets a page of its own, the others go two to a page.
function ptbPages(p) {
  const c = document.createElement("canvas").getContext("2d"), L = PTB_LOOKS[ptbBook(p).look], used = ptbUsed(p), P = [{ k: "cover" }, { k: "about" }], TOP = 120, BOT = PTB_H - 130;
  let cur = null, y = 0, year = "", side = 0;
  const fresh = () => { cur = { k: "mem", items: [] }; P.push(cur); y = TOP; };
  used.forEach(m => {
    const yr = m.date.slice(0, 4), big = !!m.photo && (m.note || "").length > 210; let h, lines = [];
    c.font = ptbFont(L, 600, 34); lines = ptLines(c, m.note || "", m.photo && !big ? 500 : PTB_W - 260, big ? 9 : m.photo ? 8 : 12);
    h = big ? BOT - TOP - 130 : m.photo ? 600 : 150 + lines.length * 46;
    const hh = yr !== year ? 130 : 0;
    if (!cur || y + hh + h > BOT + 4) fresh();
    if (yr !== year) { cur.items.push({ t: "year", y, text: yr, sub: ptbTurned(p, yr) }); y += 130; year = yr; }
    cur.items.push({ t: "m", m, y, h: big ? Math.min(h, BOT - y) : h, lines, big, side: side++ % 2 }); y += h + 30;
  });
  // A photo with a page to itself gets all of it.
  P.forEach(g => { const M = (g.items || []).filter(i => i.t === "m"); if (M.length !== 1 || !M[0].m.photo || M[0].big) return; const i = M[0]; c.font = ptbFont(L, 600, 34); i.lines = ptLines(c, i.m.note || "", PTB_W - 260, 9); i.big = true; i.h = BOT - i.y; });
  const pics = ptbMems(p).filter(m => m.photo); if (pics.length > 1 && pics[0].date !== pics[pics.length - 1].date) P.push({ k: "then", a: pics[0], b: pics[pics.length - 1] });
  P.push({ k: "nums" }, { k: "end" });
  return P;
}
function ptbNums(p) {
  const F = ptBadgeFacts(p), P = pt(), W = ptOf(P.walks, p.id), mi = W.reduce((a, w) => a + (w.mi || 0), 0), won = ptBadges(p).filter(b => b.on).length, w = ptOf(P.weights, p.id).sort((a, b) => a.date.localeCompare(b.date));
  return [[F.mem.length, "memories saved", "📸"], [F.adv.length, "adventures", "🏖️"], [F.trick.length, "new tricks", "🎓"], [F.together, `year${F.together === 1 ? "" : "s"} together`, "💞"], [Math.max(F.walk, W.length), "walks", "🦮"], [Math.round(mi * 10) / 10, "miles walked", "👣"],
    [F.care, "care tasks done", "🧡"], [won, "badges earned", "🏅"], [w.length > 1 ? `${w[0].lb} → ${w[w.length - 1].lb}` : 0, "pounds", "⚖️"]].filter(r => r[0]).slice(0, 8);
}
async function ptbDraw(p, page, n, s) {
  const c = document.createElement("canvas"); c.width = Math.round(PTB_W * s); c.height = Math.round(PTB_H * s);
  const x = c.getContext("2d"), B = ptbBook(p), L = PTB_LOOKS[B.look], tone = ptTone(p), emo = ptSp(p.species)[1], mid = PTB_W / 2; x.scale(s, s);
  const H = (text, y, size, color, w = PTB_W - 200, font) => { let z = size; do { x.font = ptbFont(L, 700, z, font !== 0); } while (x.measureText(text).width > w && --z > 24); x.textAlign = "center"; x.fillStyle = color; x.fillText(text, mid, y); return z; };
  ptbPaper(x, L, page.k === "cover" ? 0 : n, ptbTitle(p), n + 1);
  if (page.k === "cover") {
    const img = await ptbPic(p.photo) || await ptCardPhoto(p);
    if (L !== PTB_LOOKS.classic) { x.fillStyle = tone; x.globalAlpha = L === PTB_LOOKS.night ? .25 : .55; x.fillRect(0, 0, PTB_W, 1010); x.globalAlpha = 1; }
    if (img) { x.save(); x.shadowColor = "rgba(20,26,56,.3)"; x.shadowBlur = 40; x.fillStyle = "#fff"; ptRR(x, 190, 170, 895, 895, 60); x.fill(); x.restore(); ptbCover(x, img, 220, 200, 835, 835, 44); }
    else ptbPhoto(x, L, null, mid, 620, 900, 900, 0, emo, tone);
    H(ptbTitle(p), 1235, 112, L.ink); const from = ptIsD(p.gotcha) && !ptIsD(p.bday) ? p.gotcha : p.bday || "", to = p.passed || today();
    const yrs = ptIsD(from) ? (from.slice(0, 4) === to.slice(0, 4) ? from.slice(0, 4) : `${from.slice(0, 4)} – ${p.passed ? to.slice(0, 4) : "today"}`) : ""; if (yrs) H(yrs, 1315, 46, L.soft, undefined, 0);
    x.font = ptbFont(L, "italic 600", 40); x.fillStyle = L.hot; x.textAlign = "center"; ptLines(x, B.line || (p.passed ? "Forever in our hearts" : "Our life together, one memory at a time"), PTB_W - 260, 2).forEach((l, i) => x.fillText(l, mid, 1400 + i * 52));
    x.font = ptbFont(L, 700, 26); x.fillStyle = L.soft; x.fillText("Made with Pet Hub", mid, PTB_H - 72);
  } else if (page.k === "about") {
    H(`All about ${p.name}`, 190, 78, L.ink); const w = ptWorldClean(p.world) ? ptWorld(p) : null, mood = w && PT_MOODS.find(m => m[0] === w.mood), F = ptbObj(p.favs);
    const img = await ptCardPhoto(p); ptbPhoto(x, L, img, mid, 520, 620, 500, -.02, emo, tone);
    const rows = [["Who", `${ptSp(p.species)[2]}${p.breed ? " · " + p.breed : ""}${p.sex ? " · " + (p.sex === "f" ? "Girl" : "Boy") : ""}`], p.look && ["Looks", p.look], p.bday && ["Born", p.est ? "about " + ptMonthYr(p.bday) : ptDateY(p.bday)], p.gotcha && ["Came home", ptDateY(p.gotcha)],
      p.passed && ["Passed", ptDateY(p.passed)], p.bday && [p.passed ? "Lived" : "Age", ptAgeTxt(p, "long", p.passed || today())], mood && ["Personality", mood[2]], ...PT_FAVK.filter(f => F[f[0]]).map(f => [f[2], F[f[0]]])].filter(Boolean).slice(0, 10);
    const lh = Math.min(84, 700 / rows.length); rows.forEach((r, i) => { const y = 870 + i * lh; x.textAlign = "right"; x.font = ptbFont(L, 700, 34); x.fillStyle = L.soft; x.fillText(r[0], 480, y); x.textAlign = "left"; x.font = ptbFont(L, 800, 40); x.fillStyle = L.ink; x.fillText(ptLines(x, String(r[1]), 620, 1)[0] || "", 520, y); });
  } else if (page.k === "mem") {
    for (const it of page.items) {
      if (it.t === "year") { x.textAlign = "center"; x.font = ptbFont(L, 700, 74, 1); x.fillStyle = L.hot; x.fillText(it.text, mid, it.y + 62); if (it.sub) { x.font = ptbFont(L, 700, 30); x.fillStyle = L.soft; x.fillText(it.sub, mid, it.y + 104); } continue; }
      const m = it.m, age = ptbAgeAt(p, m.date), sub = `${ptDateY(m.date)}${age ? ` · age ${age}` : ""}`, ttl = m.title || ptMk(m.kind)[2], k = ptMk(m.kind)[1];
      const words = (cx, y, w, align) => { x.textAlign = align; let z = 50; do { x.font = ptbFont(L, 700, z, 1); } while (x.measureText(ttl).width > w && --z > 34); const T = ptLines(x, ttl, w, 2); x.fillStyle = L.ink; T.forEach((l, i) => x.fillText(l, cx, y + i * 54)); y += T.length * 54 - 8;
        x.font = ptbFont(L, 700, 28); x.fillStyle = L.soft; x.fillText(`${sub}`, cx, y); y += 56; x.font = ptbFont(L, 600, 34); x.fillStyle = L.ink; it.lines.forEach((l, i) => x.fillText(l, cx, y + i * 46)); };
      if (m.photo && it.big) {                                               // photo, then its words, as one block a little above the middle of the space
        const img = await ptbPic(m.photo), maxW = PTB_W - 260, pad = L.tape ? 20 : 8; x.font = ptbFont(L, 700, 50, 1); const nh = 150 + (Math.min(2, Math.ceil(x.measureText(ttl).width / maxW)) - 1) * 54 + it.lines.length * 46, maxH = it.h - nh - 60;
        const ph = img ? img.height * Math.min((maxW - pad * 2) / img.width, (maxH - pad * 2) / img.height) + pad * 2 : Math.min(maxW, maxH) * .8 + pad * 2, top = it.y + Math.max(20, (it.h - ph - nh - 40) * .4), few = it.lines.length < 3;
        ptbPhoto(x, L, img, mid, top + ph / 2, maxW, maxH, it.side ? .012 : -.012, k, tone); words(few ? mid : 130, top + ph + 90, maxW, few ? "center" : "left"); }
      else if (m.photo) { const left = !it.side; ptbPhoto(x, L, await ptbPic(m.photo), left ? 360 : PTB_W - 360, it.y + 300, 540, 560, left ? -.02 : .02, k, tone); const tall = 130 + it.lines.length * 46; words(left ? 680 : 120, it.y + Math.max(90, 300 - tall / 2 + 40), 490, "left"); }
      else { x.font = ptbEmo(64); x.textAlign = "center"; x.fillText(k, 160, it.y + 74); words(230, it.y + 56, PTB_W - 360, "left"); }
    }
  } else if (page.k === "then") {
    H("Then & Now", 200, 84, L.ink); const im = [await ptbPic(page.a.photo), await ptbPic(page.b.photo)];
    [[page.a, "Then", 355], [page.b, "Now", PTB_W - 355]].forEach(([m, t, cx], i) => { ptbPhoto(x, L, im[i], cx, 700, 540, 760, i ? .02 : -.02, emo, tone); x.textAlign = "center"; x.font = ptbFont(L, 700, 60, 1); x.fillStyle = L.hot; x.fillText(t, cx, 1210); x.font = ptbFont(L, 700, 34); x.fillStyle = L.ink; x.fillText(ptbAgeAt(p, m.date) ? `age ${ptbAgeAt(p, m.date)}` : ptMonthYr(m.date), cx, 1262); x.fillStyle = L.soft; x.fillText(ptMonthYr(m.date), cx, 1308); });
  } else if (page.k === "nums") {
    H(`${p.name} by the numbers`, 200, 74, L.ink); const N = ptbNums(p); N.forEach(([v, l, ic], i) => { const X = i % 2 ? 670 : 120, Y = 300 + Math.floor(i / 2) * 290; x.save(); x.fillStyle = L === PTB_LOOKS.night ? "rgba(255,255,255,.1)" : tone; if (L !== PTB_LOOKS.night) x.globalAlpha = .28; ptRR(x, X, Y, 485, 250, 34); x.fill(); x.restore();
      x.textAlign = "left"; x.font = ptbEmo(70); x.fillStyle = L.ink; x.fillText(ic, X + 34, Y + 148); let z = 92; do { x.font = ptbFont(L, 700, z, 1); } while (x.measureText(String(v)).width > 320 && --z > 34); x.fillStyle = L.hot; x.fillText(typeof v === "number" ? v.toLocaleString("en-US") : v, X + 140, Y + 132); x.font = ptbFont(L, 700, 34); x.fillStyle = L.ink; x.fillText(l, X + 140, Y + 186); });
  } else {
    H(p.passed ? `Forever in our hearts, ${p.name}` : "To be continued…", 220, 78, L.ink); H(p.passed ? `${p.bday ? (p.est ? "about " + ptMonthYr(p.bday) : ptDateY(p.bday)) + " – " : ""}${ptDateY(p.passed)}` : "Room for your own words", 290, 38, L.soft, undefined, 0);
    x.strokeStyle = L.soft; x.globalAlpha = .55; x.lineWidth = 2; for (let y = 420; y < 1340; y += 92) { x.beginPath(); x.moveTo(130, y); x.lineTo(PTB_W - 130, y); x.stroke(); } x.globalAlpha = 1;
    x.fillStyle = L.hot; ptHeart(x, mid, 1450, 46);
  }
  return c;
}
const ptDateY = d => ptIsD(d) ? parseDay(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "";   // a book is read years later: always with the year
function ptbBookHtml() {
  const p = ptCur(); if (!p) return ptAddHtml();
  const B = ptbBook(p), all = ptbMems(p), use = ptbUsed(p), P = ptbPages(p); PTB.page = Math.max(0, Math.min(PTB.page, P.length - 1)); setTimeout(ptbPaint, 0);
  return `${ptPicker("book")}
    <div class="pt-bkwrap"><img id="ptbImg" alt="Page ${PTB.page + 1} of ${esc(ptbTitle(p))}"><span class="pt-hint" id="ptbWait">Drawing the page…</span></div>
    <div class="pt-bknav"><button class="pt-round" data-ptbpage="-1" aria-label="Page before" ${PTB.page ? "" : "disabled"}>←</button><b>Page ${PTB.page + 1} of ${P.length}</b><button class="pt-round" data-ptbpage="1" aria-label="Next page" ${PTB.page < P.length - 1 ? "" : "disabled"}>→</button></div>
    ${P.length > PTB_MAX ? `<p class="pt-hint">That's ${P.length} pages. One book holds ${PTB_MAX} - leave some memories out below, then save it.</p>` : `<button class="pt-cta" data-ptbsave="1" ${PTB.busy ? "disabled" : ""}>${PTB.busy ? esc(PTB.busy) : "💾 Save the book"}</button>${ptbMade(p) && ptbCanSend(PTB.made.blob) ? `<button class="pt-ghost pt-bksend" data-ptbsend="1">📤 Share the book</button>` : ""}`}
    <p class="fine pt-adv">One file (a PDF) you can print at home, take to a copy shop, send or keep. Made on this phone - nothing is uploaded.</p>
    ${all.length ? "" : `<p class="pt-hint">The book fills up as you save memories. <button class="pt-link" data-pttab="mem" data-ptmemnew="1">Add the first one</button></p>`}
    <div class="pt-box"><h3>🎨 Make it yours</h3><div class="pt-looks pt-looks3" role="group" aria-label="Book look">${Object.entries(PTB_LOOKS).map(([k, v]) => `<button class="${B.look === k ? "on" : ""}" data-ptblook="${k}" aria-pressed="${B.look === k}"><span aria-hidden="true">${v.ic}</span>${v.n}</button>`).join("")}</div>
      <form class="pt-form" data-ptbbook="${esc(p.id)}"><label class="field">Title<input name="t" maxlength="40" value="${esc(B.t)}" placeholder="${esc(p.name)}'s Story"></label>
        <label class="field">A line for the cover<input name="line" maxlength="90" value="${esc(B.line)}" placeholder="${p.passed ? "Forever in our hearts" : "e.g. For the kids, with love"}"></label><button class="pt-ghost">Put it on the cover</button></form></div>
    ${all.length ? `<div class="pt-box"><div class="pt-boxhead"><h3>🖼️ What goes in</h3><span>${use.length} of ${all.length}</span></div>
      <label class="pt-check2"><input type="checkbox" data-ptbpics="1" ${B.pics ? "checked" : ""}> Only memories with a photo</label>
      <details class="pt-bklist" ${PTB.list ? "open" : ""}><summary>Pick the memories</summary>${all.map(m => `<label class="pt-check2"><input type="checkbox" data-ptbmem="${esc(m.id)}" ${B.off.includes(m.id) ? "" : "checked"}> <b>${esc(m.title || ptMk(m.kind)[2])}</b> <small>${ptDate(m.date)}${m.photo ? " · 📷" : ""}</small></label>`).join("")}</details></div>` : ""}`;
}
async function ptbPaint() {
  const im = document.getElementById("ptbImg"), p = ptCur(); if (!im || !p || PT_TAB !== "book") return;
  const n = ++PTB.n, P = ptbPages(p); await ptbFonts(); const c = await ptbDraw(p, P[PTB.page] || P[0], PTB.page, .56); if (n !== PTB.n || !im.isConnected) return;
  im.src = c.toDataURL("image/jpeg", .86); const w = document.getElementById("ptbWait"); if (w) w.remove();
}
// What the finished file was made from: change a photo, a memory, the title or the look and it's made again.
const ptbKey = p => { const B = ptbBook(p); return JSON.stringify([p, ptbUsed(p), B, ptbNums(p), today()]); };
const ptbMade = p => !!(PTB.made && p && PTB.made.key === ptbKey(p));
const ptbCanSend = blob => { try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [new File([blob], "book.pdf", { type: "application/pdf" })] })); } catch (e) { return false; } };
async function ptbSend() { const p = ptCur(); if (!ptbMade(p)) return; try { await navigator.share({ files: [new File([PTB.made.blob], PTB.made.name, { type: "application/pdf" })], title: ptbTitle(p) }); } catch (e) { if (!(e && e.name === "AbortError")) toast("Couldn't share it - Save the book works"); } }
async function ptbSave() {
  const p = ptCur(); if (!p || PTB.busy) return;
  if (ptbMade(p)) { ptbFile(PTB.made.blob, PTB.made.name, ptbTitle(p), "📖 The book is saved"); return; }
  const say = t => { PTB.busy = t; const b = document.querySelector("#ptSheet [data-ptbsave]"); if (b) { b.textContent = t || "💾 Save the book"; b.disabled = !!t; } };
  try { const P = ptbPages(p), out = []; say("Making the book…"); await ptbFonts();
    for (let i = 0; i < P.length; i++) { say(`Making page ${i + 1} of ${P.length}…`); const c = await ptbDraw(p, P[i], i, 1); out.push(await ptbJpeg(c, P.length > 24 ? .78 : .86)); c.width = c.height = 1; await new Promise(r => setTimeout(r, 0)); }
    say(""); PTB.made = { key: ptbKey(p), blob: ptbPdf(out, ptbTitle(p)), name: `${p.name}-memory-book.pdf`.replace(/[^\w.-]+/g, "-") };
    await ptbFile(PTB.made.blob, PTB.made.name, ptbTitle(p), "📖 The book is saved"); if (PT_OPEN && PT_TAB === "book" && ptCur() === p) showPt();
  } catch (e) { say(""); toast("Couldn't make the book on this phone - try fewer memories"); }
}

// ------------------------------------------------------------ LOST-PET POSTER (idea 17)
const ptbPoster = p => { const o = ptbObj(p && p.poster), s = (k, n) => typeof o[k] === "string" ? ptTxt(o[k], n) : ""; return { on: !!(p && p.poster), where: s("where", 70), when: ptIsD(o.when) ? o.when : "", say: s("say", 120), ph: s("ph", 25) || (o.ph === undefined ? ptLost(p).ph || "" : ""), rew: s("rew", 30) }; };
const ptbLooks = p => [p.breed || ptSp(p.species)[2], p.look, p.size ? ptSizeTxt(p.size) : "", p.sex ? (p.sex === "f" ? "Girl" : "Boy") : ""].filter(Boolean);
async function ptbPosterDraw(p, s) {
  const c = document.createElement("canvas"); c.width = Math.round(PTB_W * s); c.height = Math.round(PTB_H * s); const x = c.getContext("2d"), o = ptbPoster(p), mid = PTB_W / 2, red = "#c8102e", navy = "#141a38"; x.scale(s, s);
  const F = (w, z) => `${w} ${z}px "Fredoka", "Nunito", "Segoe UI", Arial, sans-serif`, T = (text, y, z, w, color, max = PTB_W - 120) => { do { x.font = F(w, z); } while (x.measureText(text).width > max && --z > 24); x.fillStyle = color; x.textAlign = "center"; x.fillText(text, mid, y); };
  x.fillStyle = "#fff"; x.fillRect(0, 0, PTB_W, PTB_H); x.fillStyle = red; x.fillRect(0, 0, PTB_W, 220); T(`LOST ${p.species === "other" ? "PET" : ptSp(p.species)[2].toUpperCase()}`, 165, 170, 700, "#fff");
  const img = await ptCardPhoto(p); if (img) ptbCover(x, img, 190, 255, 895, 640, 24); else { x.fillStyle = ptTone(p); ptRR(x, 190, 255, 895, 640, 24); x.fill(); x.font = ptbEmo(380); x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(ptSp(p.species)[1], mid, 590); x.textBaseline = "alphabetic"; }
  T(p.name, 1020, 130, 700, navy); T(ptbLooks(p).join(" · "), 1080, 44, 600, "#444b66");
  const seen = [o.where, o.when ? ptDate(o.when) : ""].filter(Boolean).join(" · "); let y = 1150; if (seen) { x.font = F(600, 48); ptLines(x, `Last seen: ${seen}`, PTB_W - 160, 2).forEach(l => { x.fillStyle = navy; x.textAlign = "center"; x.fillText(l, mid, y); y += 56; }); }
  if (o.say) { x.font = F(500, 40); ptLines(x, o.say, PTB_W - 180, 2).forEach(l => { x.fillStyle = "#444b66"; x.textAlign = "center"; x.fillText(l, mid, y); y += 48; }); }
  if (o.rew) { x.font = F(700, 46); const t = `Reward: ${o.rew}`, w = x.measureText(t).width + 70; x.fillStyle = "#ffe08a"; ptRR(x, mid - w / 2, y - 34, w, 74, 37); x.fill(); x.fillStyle = navy; x.fillText(t, mid, y + 19); }
  x.fillStyle = red; x.fillRect(0, 1400, PTB_W, 250); if (o.ph) { T("PLEASE CALL OR TEXT", 1465, 46, 600, "#fff"); T(o.ph, 1580, 130, 700, "#fff"); } else T("PLEASE HELP US FIND OUR FRIEND", 1545, 70, 700, "#fff");
  x.font = F(500, 22); x.fillStyle = "rgba(255,255,255,.8)"; x.fillText("Made with Pet Hub", mid, 1632);
  return c;
}
const ptbPosterText = p => { const o = ptbPoster(p), sp = p.species === "other" ? "PET" : ptSp(p.species)[2].toUpperCase();
  return [`LOST ${sp}: ${p.name}`, ptbLooks(p).join(", "), o.where || o.when ? `Last seen: ${[o.where, o.when ? ptDateY(o.when) : ""].filter(Boolean).join(", ")}` : "", o.say, o.rew ? `Reward: ${o.rew}` : "", o.ph ? `Please call or text ${o.ph}` : "", "Please share."].filter(Boolean).join("\n"); };
function ptbPosterHtml() {
  const p = ptCur(); if (!p) return ptAddHtml(); if (p.passed) return `${ptPicker("poster")}<p class="pt-hint">Posters are for the pets with you now.</p>`;
  const o = ptbPoster(p); setTimeout(ptbPosterPaint, 0);
  return `${ptPicker("poster")}<div class="pt-bkwrap"><img id="ptbPost" alt="Lost-pet poster for ${esc(p.name)}"><span class="pt-hint" id="ptbWait">Drawing the poster…</span></div>
    <form class="pt-form pt-box" data-ptbposter="${esc(p.id)}"><h3>✏️ What people need to know</h3>
      <div class="pt-two"><label class="field">Last seen where<input name="where" maxlength="70" value="${esc(o.where)}" placeholder="e.g. Oak St by the park"></label><label class="field">What day<input name="when" type="date" max="${today()}" value="${esc(o.when)}"></label></div>
      <label class="field">Anything that helps<input name="say" maxlength="120" value="${esc(o.say)}" placeholder="e.g. Shy - please don't chase, just call"></label>
      <div class="pt-two"><label class="field">Number to call or text<input name="ph" type="tel" maxlength="25" value="${esc(o.ph)}"></label><label class="field">Reward (optional)<input name="rew" maxlength="30" value="${esc(o.rew)}" placeholder="e.g. $100"></label></div><button class="pt-cta">Put it on the poster</button></form>
    <div class="pt-formbtns"><button class="pt-cta" data-ptbpost="pic">📤 Save or share the poster</button><button class="pt-ghost" data-ptbpost="words">📋 Share the words</button></div>
    <p class="fine">Everyone who sees the poster sees that number. The microchip number never goes on it.</p>
    <div class="pt-box"><h3>🔎 First things to do</h3>${[["🏠", "Search close to home first", "Closets, under beds, garages and sheds, then the streets nearby. Dawn and dusk are quiet."], ["🏥", "Call shelters and vets nearby", "Give them the poster. Visit in person if you can."], ["🔖", "Tell the microchip company", p.chip ? `Its number is in the Pet Passport${p.chipCo ? " (" + esc(p.chipCo) + ")" : ""}.` : "If there's a chip, ask them to mark it lost."], ["📣", "Post it in neighborhood groups", "The words above are ready to paste."]].map(r => ptbRow(r[0], r[1], r[2])).join("")}</div>
    ${o.on ? `<button class="pt-ghost" data-ptbpost="found">🎉 ${esc(p.name)} is home - clear the poster</button>` : ""}`;
}
async function ptbPosterPaint() { const im = document.getElementById("ptbPost"), p = ptCur(); if (!im || !p) return; const n = ++PTB.n; await ptbFonts(); const c = await ptbPosterDraw(p, .56); if (n !== PTB.n || !im.isConnected) return; im.src = c.toDataURL("image/jpeg", .88); const w = document.getElementById("ptbWait"); if (w) w.remove(); }
async function ptbPost(what) {
  const p = ptCur(); if (!p) return; const f = document.querySelector("#ptSheet form[data-ptbposter]"); if (f && what !== "found") ptbPosterKeep(p, Object.fromEntries(new FormData(f)));
  if (what === "found") { delete p.poster; save(); showPt(); toast(`🎉 So glad ${p.name} is home!`); return; }
  if (what === "words") { ptbWords(`Lost: ${p.name}`, ptbPosterText(p), "📤 Shared"); return; }
  await ptbFonts(); const c = await ptbPosterDraw(p, 1), b = await new Promise(r => c.toBlob(r, "image/png")); if (!b) { toast("Couldn't make the poster on this phone"); return; }
  ptbFile(b, `lost-${p.name}.png`, `Lost: ${p.name}`, "📣 Poster ready", true);
}
function ptbPosterKeep(p, d) { p.poster = { where: ptTxt(d.where, 70), when: ptIsD(d.when) && d.when <= today() ? d.when : "", say: ptTxt(d.say, 120), ph: ptTxt(d.ph, 25), rew: ptTxt(d.rew, 30) }; save(); }

// ------------------------------------------------------------ HEALTH JOURNAL (idea 19): what the owner saw, in their words. Never read, scored or explained here.
const ptbLab = (L, k) => (L.find(x => x[0] === k) || ["", "", ""])[2];
const ptbJLine = j => [j.eat ? `Eating: ${ptbLab(PTB_EAT, j.eat).toLowerCase()}` : "", j.en ? `Energy: ${ptbLab(PTB_EN, j.en).toLowerCase()}` : "", j.saw.length ? j.saw.join(", ") : ""].filter(Boolean).join(" · ");
const ptbJOf = p => ptOf(pt().journal, p.id).sort((a, b) => b.date.localeCompare(a.date));
function ptbJournalHtml() {
  const p = ptCur(); if (!p) return ptAddHtml(); const J = ptbJOf(p), t = today(), tel = String(p.vetPh || "").replace(/[^\d+]/g, "");
  return `${ptPicker("journal")}
    <form class="pt-form pt-box" data-ptbjournal="${esc(p.id)}"><h3>📓 How is ${esc(p.name)} today?</h3><label class="field">Day<input name="date" type="date" value="${t}" max="${t}" required></label>
      <p class="pt-bklab">Eating</p>${ptbChips("eat", PTB_EAT, "")}<p class="pt-bklab">Energy</p>${ptbChips("en", PTB_EN, "")}<p class="pt-bklab">Anything you noticed</p>${ptbChips("saw", PTB_SAW.map(s => [s, "", s]), [], "checkbox")}
      <label class="field">In your words<textarea name="note" rows="2" maxlength="400" placeholder="What you saw, when, how long"></textarea></label><button class="pt-cta">Save the day</button></form>
    ${tel ? `<a class="pt-row pt-call pt-box" href="tel:${esc(tel)}"><span class="pt-careic">🩺</span><span class="grow"><b>Call ${esc(p.vet || "the vet")}</b><small>Worried? Don't wait for the journal.</small></span><em>📞</em></a>` : `<p class="pt-hint">Worried about something? Call your vet - don't wait for the journal.</p>`}
    <div class="pt-box"><div class="pt-boxhead"><h3>🗓️ The days</h3><span>${J.length ? ptPl(J.length, "day") : ""}</span></div>${J.slice(0, 40).map(j => `<div class="pt-row"><span class="pt-careic">📓</span><span class="grow"><b>${ptDate(j.date)}</b><small>${esc(ptbJLine(j))}</small>${j.note ? `<span class="pt-note">${esc(j.note)}</span>` : ""}</span>${ptbX("journal", j.id, ptDate(j.date))}</div>`).join("") || `<p class="pt-hint">Nothing yet. A line on the odd days makes the next vet visit easier.</p>`}</div>
    ${J.length ? `<button class="pt-cta" data-ptbjshare="1">📤 Share it with the vet</button>` : ""}<p class="fine pt-adv">These are your own notes. Pet Hub doesn't read them or say what they mean. ${PT_ADV}</p>`;
}
function ptbJText(p) {
  const P = pt(), w = ptLastW(p), J = ptbJOf(p).slice(0, 30).reverse(), meds = ptOf(P.meds, p.id).filter(m => !m.off), age = ptAgeTxt(p, "long");
  return [`${p.name} - health journal`, [ptSp(p.species)[2], p.breed, age ? `${p.est ? "about " : ""}${age} old` : "", w ? `${w.lb} lb on ${ptDateY(w.date)}` : ""].filter(Boolean).join(", "), p.allergy ? `Allergies: ${p.allergy}` : "",
    meds.length ? `Medicines: ${meds.map(m => m.name + (m.dose ? ` (${m.dose})` : "")).join(", ")}` : "", "", ...J.map(j => `${ptDateY(j.date)}: ${[ptbJLine(j), j.note].filter(Boolean).join(". ")}`), "", "The owner's own notes, from Pet Hub."].filter((l, i, a) => l || (a[i - 1] && i)).join("\n");
}

// ------------------------------------------------------------ WALK LOG (idea 20)
const ptbMin = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${m} min`;
function ptbWalksHtml() {
  const p = ptCur(); if (!p) return ptAddHtml(); const P = pt(), t = today(), W = ptOf(P.walks, p.id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)), on = P.walkOn && ptPet(P.walkOn.pet) ? P.walkOn : null;
  const sum = L => ({ n: L.length, m: L.reduce((a, w) => a + w.min, 0), mi: Math.round(L.reduce((a, w) => a + w.mi, 0) * 10) / 10 }), wk = sum(W.filter(w => w.date > addDays(t, -7))), all = sum(W), open = ptCareDue(t, p.id).filter(x => x.c.kind === "walk" && !x.done);
  if (on) setTimeout(ptbTick, 0);
  return `${ptPicker("walks")}
    ${on ? `<div class="pt-box pt-bktimer"><h3>🦮 ${esc(ptPet(on.pet).name)} is on a walk</h3><b id="ptbClock">0:00</b><button class="pt-cta" data-ptbwalk="stop">■ Finish the walk</button><button class="pt-link" data-ptbwalk="drop">Don't save it</button></div>`
      : `<button class="pt-cta" data-ptbwalk="start">▶ Start a walk</button><p class="fine" style="text-align:center">It only counts the time. No map and no location.</p>`}
    <div class="pt-counts pt-bkcounts"><span><b>${wk.n}</b><small>walks in 7 days</small></span><span><b>${ptbMin(wk.m)}</b><small>in 7 days</small></span><span><b>${all.mi ? all.mi + " mi" : all.n}</b><small>${all.mi ? "in all" : "walks in all"}</small></span></div>
    <form class="pt-form pt-box" data-ptbwalkf="${esc(p.id)}"><h3>＋ Add a walk</h3><div class="pt-two"><label class="field">Minutes<input name="min" inputmode="numeric" required placeholder="e.g. 25"></label><label class="field">Miles (optional)<input name="mi" inputmode="decimal" placeholder="e.g. 1.2"></label></div>
      <div class="pt-two"><label class="field">Day<input name="date" type="date" value="${t}" max="${t}"></label><label class="field">Where (optional)<input name="where" maxlength="50" placeholder="e.g. River trail"></label></div>
      ${open.length ? `<label class="pt-check2"><input type="checkbox" name="tick" value="1" checked> Also tick “${esc(open[0].c.title)}” for today</label>` : ""}<button class="pt-cta">Save the walk</button></form>
    <div class="pt-box"><h3>🐾 Walks</h3>${W.slice(0, 30).map(w => ptbRow("🦮", `${ptbMin(w.min)}${w.mi ? ` · ${w.mi} mi` : ""}`, `${ptDate(w.date)}${w.time ? " · " + hm(w.time) : ""}${w.where ? " · " + esc(w.where) : ""}`, ptbX("walks", w.id, "walk"))).join("") || `<p class="pt-hint">No walks logged yet.</p>`}</div>`;
}
let PTB_T = 0;
function ptbTick() { clearInterval(PTB_T); const go = () => { const el = document.getElementById("ptbClock"), on = pt().walkOn; if (!el || !on) { clearInterval(PTB_T); return; } const s = Math.max(0, Math.floor((Date.now() - on.at) / 1000)); el.textContent = (s >= 3600 ? Math.floor(s / 3600) + ":" : "") + String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, "0") + ":" + String(s % 60).padStart(2, "0"); }; go(); PTB_T = setInterval(go, 1000); }
function ptbWalk(what) {
  const P = pt(), p = ptCur(), on = P.walkOn;
  if (what === "start" && p && !p.passed) { P.walkOn = { pet: p.id, at: Date.now() }; save(); showPt(); toast(`🦮 Have fun, ${p.name}!`); return; }
  if (!on) return; delete P.walkOn;
  if (what === "stop") { const min = Math.max(1, Math.min(1440, Math.round((Date.now() - on.at) / 60000))), d = new Date(on.at); P.walks.push({ id: uid(), pet: on.pet, date: ptIso(d), time: String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"), min, mi: 0, where: "" }); save(); P.cur = on.pet; showPt(); toast(`🦮 ${ptbMin(min)} saved`); }
  else { save(); showPt(); }
}

// ------------------------------------------------------------ COSTS (idea 11): typed costs + the costs on the vet visits (never counted twice: a visit's cost lives on the visit)
function ptbCosts(petId) {
  const P = pt(), V = P.visits.filter(v => ptIsD(v.date) && v.date <= today() && ptNum(v.cost) > 0 && ptPet(v.pet)).map(v => ({ id: "", pet: v.pet, date: v.date, amt: Math.round(ptNum(v.cost) * 100) / 100, cat: "vet", what: v.reason || "Vet visit", visit: true }));
  return [...P.costs, ...V].filter(c => !petId || c.pet === petId).sort((a, b) => b.date.localeCompare(a.date));
}
function ptbCostsHtml() {
  const t = today(), pets = ptPets(), who = PTB.cf && ptPet(PTB.cf) ? PTB.cf : "", L = ptbCosts(who), yr = L.filter(c => c.date.slice(0, 4) === t.slice(0, 4)), sum = a => a.reduce((n, c) => n + c.amt, 0), Y = sum(yr);
  const by = PTB_COST.map(([k, ic, l]) => [ic, l, sum(yr.filter(c => c.cat === k))]).filter(r => r[2] > 0).sort((a, b) => b[2] - a[2]);
  return `${pets.length > 1 ? `<div class="pt-ichips pt-bkwho" role="group" aria-label="Whose costs"><button class="${who ? "" : "on"}" data-ptbcf="" aria-pressed="${!who}">Everyone</button>${pets.map(p => `<button class="${who === p.id ? "on" : ""}" data-ptbcf="${esc(p.id)}" aria-pressed="${who === p.id}">${esc(p.name)}</button>`).join("")}</div>` : ""}
    <div class="pt-counts pt-bkcounts"><span><b>${ptbMoney(sum(L.filter(c => c.date.slice(0, 7) === t.slice(0, 7))))}</b><small>this month</small></span><span><b>${ptbMoney(Y)}</b><small>in ${t.slice(0, 4)}</small></span></div>
    ${by.length ? `<div class="pt-box"><h3>📊 Where it went in ${t.slice(0, 4)}</h3>${by.map(([ic, l, n]) => `<div class="pt-bkbar"><span>${ic} ${esc(l)}</span><b>${ptbMoney(n)}</b><i style="width:${Math.max(3, Math.round(n / by[0][2] * 100))}%"></i></div>`).join("")}</div>` : ""}
    <form class="pt-form pt-box" data-ptbcost="1"><h3>＋ Add a cost</h3><div class="pt-two"><label class="field">How much<input name="amt" inputmode="decimal" required placeholder="$"></label><label class="field">What for<select name="cat">${PTB_COST.map(([k, i, l]) => `<option value="${k}">${i} ${esc(l)}</option>`).join("")}</select></label></div>
      <div class="pt-two"><label class="field">Whose<select name="pet">${ptLiving().map(p => `<option value="${esc(p.id)}" ${who ? (who === p.id ? "selected" : "") : ptCur() === p ? "selected" : ""}>${esc(p.name)}</option>`).join("")}${pets.length > 1 ? `<option value="">Everyone</option>` : ""}</select></label><label class="field">Day<input name="date" type="date" value="${t}" max="${t}"></label></div>
      <label class="field">Note (optional)<input name="what" maxlength="50" placeholder="e.g. 30 lb bag"></label><button class="pt-cta">Save the cost</button></form>
    <div class="pt-box"><h3>🧾 Costs</h3>${L.slice(0, 40).map(c => ptbRow((PTB_COST.find(x => x[0] === c.cat) || PTB_COST[7])[1], `${ptbMoney(c.amt)}${c.what ? " · " + esc(c.what) : ""}`, `${ptDate(c.date)}${pets.length > 1 ? " · " + esc(ptbWho(c.pet)) : ""}${c.visit ? " · from the vet visit" : ""}`, c.visit ? "" : ptbX("costs", c.id, ptbMoney(c.amt)))).join("") || `<p class="pt-hint">No costs yet. The cost you type on a vet visit shows up here by itself.</p>`}</div>`;
}

// ------------------------------------------------------------ SUPPLIES (idea 24)
const ptbLeft = s => s.days - ptbDays(s.from);
const ptbLeftTxt = n => n > 1 ? `about ${n} days left` : n === 1 ? "about a day left" : n === 0 ? "runs out about today" : `should have run out ${ptPl(-n, "day")} ago`;
const ptbSupplies = () => pt().supplies.filter(s => !s.pet || (ptPet(s.pet) && !ptPet(s.pet).passed)).sort((a, b) => ptbLeft(a) - ptbLeft(b));
function ptbSuppliesHtml() {
  const t = today(), S2 = ptbSupplies(), pets = ptLiving();
  return `<div class="pt-box"><div class="pt-boxhead"><h3>📦 What's in the cupboard</h3><span>${S2.length || ""}</span></div>${S2.map(s => { const n = ptbLeft(s), low = n <= PTB_LOW; return `<div class="pt-row"><span class="pt-careic">${(PTB_SUP.find(x => x[0] === s.kind) || PTB_SUP[5])[1]}</span><span class="grow"><b>${esc(s.name)}</b><small>${pets.length > 1 ? esc(ptbWho(s.pet)) + " · " : ""}opened ${ptDate(s.from)} · <span class="${low ? "pt-late" : ""}">${ptbLeftTxt(n)}</span></small><span class="pt-bkbar"><i style="width:${Math.max(3, Math.min(100, Math.round(Math.max(0, n) / s.days * 100)))}%" class="${low ? "low" : ""}"></i></span></span>
      <button class="pt-mini ${low ? "ok" : ""}" data-ptbnew="${esc(s.id)}">New one</button>${ptbX("supplies", s.id, s.name)}</div>`; }).join("") || `<p class="pt-hint">Add the food bag or the litter and Pet Hub tells you before it runs out.</p>`}</div>
    <form class="pt-form pt-box" data-ptbsup="1"><h3>＋ Add a supply</h3><div class="pt-two"><label class="field">What<input name="name" maxlength="40" required placeholder="e.g. Dry food, 30 lb"></label><label class="field">Kind<select name="kind">${PTB_SUP.map(([k, i, l]) => `<option value="${k}">${i} ${esc(l)}</option>`).join("")}</select></label></div>
      <div class="pt-two"><label class="field">Opened on<input name="from" type="date" value="${t}" max="${t}"></label><label class="field">Usually lasts (days)<input name="days" inputmode="numeric" required placeholder="e.g. 30"></label></div>
      ${pets.length > 1 ? `<label class="field">Whose<select name="pet"><option value="">Everyone</option>${pets.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("")}</select></label>` : ""}<button class="pt-cta">Add it</button></form>
    <p class="fine">It counts the days you typed. Tap New one when you open the next bag; if the last one lasted longer or shorter, Pet Hub asks before it changes the number.</p>
    ${PTB.learn ? `<div class="pt-box"><p class="pt-sub">The last one lasted <b>${ptPl(PTB.learn.n, "day")}</b>. Count on that from now on?</p><div class="pt-formbtns"><button class="pt-cta" data-ptblearn="yes">Yes</button><button class="pt-ghost" data-ptblearn="no">Keep ${PTB.learn.was}</button></div></div>` : ""}`;
}

// ------------------------------------------------------------ TRICKS (idea 14)
const ptbTrickList = p => PTB_TRICKS[p.species] || PTB_TRICKS.other;
function ptbTricksHtml() {
  const p = ptCur(); if (!p) return ptAddHtml(); const T = ptbObj(p.tricks), L = ptbTrickList(p), know = L.filter(x => ptIsD(T[x[0]])).length;
  return `${ptPicker("tricks")}<div class="pt-box"><div class="pt-boxhead"><h3>🎓 ${esc(p.name)} knows</h3><span>${know} of ${L.length}</span></div><p class="pt-hint">Two or three minutes at a time, small treats, and stop while it's fun.</p></div>
    ${L.map(([k, ic, n, steps]) => { const st = T[k], done = ptIsD(st); return `<div class="pt-box pt-bktrick${done ? " done" : ""}"><div class="pt-boxhead"><h3>${ic} ${esc(n)}</h3><span>${done ? "✓ " + ptDate(st) : st === "l" ? "Learning" : ""}</span></div><ol>${steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>
      ${p.passed ? "" : `<div class="pt-formbtns">${done ? `<button class="pt-mini" data-ptbtrick="${k}|">Undo</button>` : `<button class="pt-mini ok" data-ptbtrick="${k}|done">🎉 Knows it!</button>${st === "l" ? `<button class="pt-mini" data-ptbtrick="${k}|">Not now</button>` : `<button class="pt-mini" data-ptbtrick="${k}|l">Learning it</button>`}`}</div>`}</div>`; }).join("")}
    <p class="fine">“Knows it!” also saves the day as a New trick in ${esc(p.name)}'s memories.</p>`;
}
function ptbTrick(v) {
  const p = ptCur(), [k, st] = String(v).split("|"); if (!p || p.passed) return; const x = ptbTrickList(p).find(r => r[0] === k); if (!x) return;
  const T = { ...ptbObj(p.tricks) }, P = pt(), t = today();
  if (st === "done") { T[k] = t; P.mems.push({ id: uid(), pet: p.id, kind: "trick", title: `Learned “${x[2]}”`, date: t, note: "", photo: "", trick: k }); toast(`🎉 Good job, ${p.name}!`); }
  else { if (ptIsD(T[k])) P.mems = P.mems.filter(m => !(m.pet === p.id && m.trick === k && !m.photo && !m.note)); if (st === "l") T[k] = "l"; else delete T[k]; }
  p.tricks = T; save(); showPt(); render();
}

// ------------------------------------------------------------ TRAVEL CHECKLIST (idea 18)
const PTB_PACK = [["food", "🍖", "Food for every day, and two days extra"], ["bowls", "🥣", "Bowls and water"], ["med", "💊", "Medicines, with the labels on"], ["treat", "🍪", "Treats"], ["bed", "🛏️", "Bed or blanket that smells like home"], ["toy", "🧸", "A favorite toy"],
  ["leash", "🦮", "Leash, collar and a spare", "dog,cat,horse,rabbit,other"], ["bags", "🧻", "Poop bags", "dog"], ["litter", "🧹", "Litter and a small box", "cat,rabbit"], ["carrier", "🧳", "Carrier or crate, and a towel for it", "dog,cat,bird,rabbit,reptile,other"], ["car", "🚗", "Seat belt clip or a tied-down crate", "dog,cat"], ["cover", "🌡️", "A way to keep it warm and steady", "bird,reptile,fish"],
  ["clean", "🧽", "Paper towels and cleaner"], ["photo", "📸", "A clear photo of your pet on this phone"], ["tag", "🏷️", "A tag with the number you'll answer on the trip"], ["vet", "🩺", "A vet and an emergency vet near where you'll be"], ["stay", "🏨", "The place you're staying takes pets"]];
const ptbPackFor = p => PTB_PACK.filter(x => !x[3] || x[3].split(",").includes(p.species));
function ptbPackHtml() {
  const p = ptCur(); if (!p) return ptAddHtml(); if (p.passed) return `${ptPicker("pack")}<p class="pt-hint">This list is for the pets with you now.</p>`;
  const L = ptbPackFor(p), K = ptbObj(p.pack), n = L.filter(x => K[x[0]]).length, S4 = ptOf(pt().shots, p.id), late = S4.filter(s => ptIsD(s.due) && s.due < today()), rab = S4.filter(s => /rabies/i.test(s.name || "") && ptIsD(s.given)).sort((a, b) => b.given.localeCompare(a.given))[0], ph = ptLost(p).ph;
  return `${ptPicker("pack")}<div class="pt-box"><div class="pt-boxhead"><h3>🧳 Packing for ${esc(p.name)}</h3><span>${n} of ${L.length}</span></div>${L.map(([k, ic, t]) => `<label class="pt-row pt-bkpack"><input type="checkbox" data-ptbpack="${k}" ${K[k] ? "checked" : ""}><span class="pt-careic">${ic}</span><span class="grow"><b>${esc(t)}</b></span></label>`).join("")}</div>
    <div class="pt-box"><h3>📄 Papers, from your records</h3>${ptbRow("💉", rab ? `Rabies shot: ${ptDateY(rab.given)}` : "No rabies shot written down", rab ? (rab.due ? `Next one due ${ptDateY(rab.due)}` : "") : "Add it under Health if you have the paper")}
      ${late.length ? ptbRow("⏰", `${ptPl(late.length, "shot")} past the day you typed`, esc(late.map(s => s.name).join(", "))) : ""}${ptbRow("🔖", p.chip ? "Microchip number is in the Passport" : "No microchip number written down", "")}${ptbRow("📞", ph ? `The tag says ${esc(ph)}` : "No number on the QR tag yet", ph ? "Is that the phone you'll have with you?" : "Pet Passport → the tag")}
      ${S4.length ? `<button class="pt-ghost" data-ptbshots="1">📄 Save the shot record</button>` : ""}<p class="fine">Flying, or crossing a state line or a border? Airlines and states each have their own rules about papers. Ask the airline and your vet early.</p></div>
    ${n ? `<button class="pt-ghost" data-ptbpackclear="1">↺ Start the list over</button>` : ""}`;
}

// ------------------------------------------------------------ THE SHOT RECORD, one page (idea 10)
async function ptbShots(p) {
  const c = document.createElement("canvas"); c.width = PTB_W; c.height = PTB_H; const x = c.getContext("2d"), L = PTB_LOOKS.classic, S3 = ptOf(pt().shots, p.id).sort((a, b) => (b.given || "").localeCompare(a.given || "")), F = (w, z) => `${w} ${z}px "Nunito", "Segoe UI", Arial, sans-serif`;
  x.fillStyle = "#fff"; x.fillRect(0, 0, PTB_W, PTB_H); x.fillStyle = "#1f2b5e"; x.fillRect(0, 0, PTB_W, 130); x.fillStyle = "#fff"; x.font = F(800, 60); x.textAlign = "left"; x.fillText("Shot record", 80, 88);
  const img = await ptCardPhoto(p); if (img) ptbCover(x, img, 80, 180, 260, 260, 20); const X = img ? 380 : 80; x.fillStyle = "#1f2b5e"; x.font = F(800, 64); x.fillText(ptLines(x, p.name, PTB_W - X - 80, 1)[0] || "", X, 240); x.font = F(600, 34); x.fillStyle = "#3a3a52";
  [[...ptbLooks(p)].join(" · "), p.bday ? `Born ${p.est ? "about " + ptMonthYr(p.bday) : ptDateY(p.bday)}` : "", p.chip ? `Microchip ${p.chip}` : "", p.vet || p.vetPh ? `Vet: ${[p.vet, p.vetPh].filter(Boolean).join(", ")}` : ""].filter(Boolean).flatMap((l, i) => ptLines(x, l, PTB_W - X - 80, i ? 1 : 2)).slice(0, 5).forEach((l, i) => x.fillText(l, X, 292 + i * 44));
  let y = 540; x.font = F(800, 30); x.fillStyle = "#6a6a80"; [["SHOT", 80], ["GIVEN", 640], ["NEXT DUE", 930]].forEach(([t, a]) => x.fillText(t, a, y)); y += 20;
  S3.slice(0, 16).forEach(s => { x.strokeStyle = "#e3e3ea"; x.lineWidth = 2; x.beginPath(); x.moveTo(80, y); x.lineTo(PTB_W - 80, y); x.stroke(); y += 48; x.font = F(800, 34); x.fillStyle = "#1f2b5e"; x.fillText(ptLines(x, s.name, 520, 1)[0] || "", 80, y); x.font = F(600, 32); x.fillStyle = "#3a3a52"; x.fillText(s.given ? ptShortY(s.given) : "-", 640, y); x.fillText(s.due ? ptShortY(s.due) : "-", 930, y); y += 18; });
  x.font = F(600, 26); x.fillStyle = "#6a6a80"; x.fillText(`Typed by the owner from their own records, ${ptDateY(today())}. Not a certificate from a vet.`, 80, PTB_H - 110); x.fillText("Made with Pet Hub", 80, PTB_H - 70);
  return c;
}
const ptShortY = d => parseDay(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

// ------------------------------------------------------------ ways in (pet.js puts these on its own pages)
const ptbTiles = () => [["📖", "Memory Book", 'data-pttab="book"'], ["📓", "Health journal", 'data-pttab="journal"'], ["👣", "Walk log", 'data-pttab="walks"'], ["🎓", "Tricks", 'data-pttab="tricks"'], ["💵", "Costs", 'data-pttab="costs"'], ["📦", "Supplies", 'data-pttab="supplies"'], ["🧳", "Travel checklist", 'data-pttab="pack"'], ["📣", "Lost-pet poster", 'data-pttab="poster"']];
const ptbWay = (tab, ic, b, small) => `<button class="pt-row" data-pttab="${tab}"><span class="pt-careic">${ic}</span><span class="grow"><b>${b}</b><small>${small}</small></span><em>›</em></button>`;
const ptbBookBtn = p => `<button class="pt-slidebtn" data-pttab="book"><span class="pt-slidepic pt-studioic" aria-hidden="true">📖</span><span class="grow"><b>Make ${esc(p.name)}'s Memory Book</b><small>A real book from these photos, to save and print</small></span><span class="pt-play" aria-hidden="true">›</span></button>`;
const ptbCareWays = p => { const P = pt(), w = ptOf(P.walks, p.id).filter(x => x.date > addDays(today(), -7)), low = ptbSupplies().filter(s => ptbLeft(s) <= PTB_LOW).length;
  return `<div class="pt-passbtns">${ptbWay("walks", "👣", "Walk log", w.length ? `${ptPl(w.length, "walk")} in 7 days` : "Time a walk or add one")}${ptbWay("supplies", "📦", "Supplies", low ? `<span class="pt-late">${low} running low</span>` : "Know before the food runs out")}${ptbWay("tricks", "🎓", "Tricks", "Short steps to teach at home")}${ptbWay("costs", "💵", "Costs", "What you spend on your pets")}</div>`; };
const ptbHealthWays = p => `<div class="pt-passbtns">${ptbWay("journal", "📓", "Health journal", (n => n ? `${ptPl(n, "day")} written down` : "Write down what you notice")(ptOf(pt().journal, p.id).length))}${ptOf(pt().shots, p.id).length ? `<button class="pt-row" data-ptbshots="1"><span class="pt-careic">📄</span><span class="grow"><b>Save the shot record</b><small>One page for a groomer, a sitter or boarding</small></span><em>›</em></button>` : ""}</div>`;
const ptbNeeds = () => [...(pt().walkOn && ptPet(pt().walkOn.pet) ? [{ icon: "🦮", text: `${ptPet(pt().walkOn.pet).name} is on a walk`, sub: "Tap to finish it", tab: "walks", pet: pt().walkOn.pet }] : []), ...ptbSupplies().filter(s => ptbLeft(s) <= PTB_LOW && ptbLeft(s) > -30).map(s => ({ icon: "📦", text: `${s.name} is running low`, sub: `${s.pet ? ptbWho(s.pet) + " · " : ""}${ptbLeftTxt(ptbLeft(s))}`, tab: "supplies", pet: s.pet || (ptCur() || {}).id || "" }))];
function ptbReminders(add, inWin, at) { ptbSupplies().forEach(s => [3, 0].forEach(n => { const d = addDays(s.from, s.days - n); if (inWin(d)) add(`ptsup:${s.id}:${s.from}:${n}`, at(d, "23:59"), at(d, "09:00"), `📦 ${s.name} ${n ? "is running low" : "runs out about today"}`, n ? "About 3 days left by your count" : "Tap New one in Pet Hub when you open the next"); })); }
const PTB_PAGES = { book: ptbBookHtml, poster: ptbPosterHtml, journal: ptbJournalHtml, walks: ptbWalksHtml, costs: ptbCostsHtml, supplies: ptbSuppliesHtml, tricks: ptbTricksHtml, pack: ptbPackHtml };

// ------------------------------------------------------------ taps + forms (pet.js asks here first)
function ptbClick(ds) {
  const p = ptCur(), keep = o => { if (!p) return; p.book = { ...ptbObj(p.book), ...o }; save(); showPt(); };
  if (ds.ptbpage) { PTB.page += Number(ds.ptbpage) || 0; showPt(); return true; }
  if (ds.ptblook) { if (PTB_LOOKS[ds.ptblook]) keep({ look: ds.ptblook }); return true; }
  if (ds.ptbsave) { ptbSave(); return true; }
  if (ds.ptbsend) { ptbSend(); return true; }
  if (ds.ptbpost) { ptbPost(ds.ptbpost); return true; }
  if (ds.ptbjshare) { if (p) ptbWords(`${p.name} - health journal`, ptbJText(p), "📤 Shared"); return true; }
  if (ds.ptbwalk) { ptbWalk(ds.ptbwalk); return true; }
  if (ds.ptbcf !== undefined) { PTB.cf = ds.ptbcf; showPt(); return true; }
  if (ds.ptbtrick) { ptbTrick(ds.ptbtrick); return true; }
  if (ds.ptbshots) { if (p) ptbFonts().then(() => ptbShots(p)).then(c => ptbJpeg(c, .9)).then(j => ptbFile(ptbPdf([j], `${p.name} - shot record`), `${p.name}-shot-record.pdf`, `${p.name} - shot record`, "📄 Shot record ready", true)).catch(() => toast("Couldn't make the page on this phone")); return true; }
  if (ds.ptbnew) { const s = pt().supplies.find(v => v.id === ds.ptbnew); if (!s) return true; const n = ptbDays(s.from), was = s.days; s.from = today(); PTB.learn = n >= 2 && Math.abs(n - was) >= Math.max(2, was * .1) ? { id: s.id, n, was } : null; save(); showPt(); render(); toast(`📦 ${s.name}: counting again from today`); return true; }
  if (ds.ptbpackclear) { if (p) { delete p.pack; save(); showPt(); } return true; }
  if (ds.ptblearn) { const L = PTB.learn, s = L && pt().supplies.find(v => v.id === L.id); if (s && ds.ptblearn === "yes") { s.days = Math.max(1, Math.min(730, L.n)); save(); } PTB.learn = null; showPt(); return true; }
  return false;
}
function ptbSubmit(f, data) {
  const D = f.dataset, P = pt(), t = today(), day = ptIsD(data.date) && data.date <= t ? data.date : t, bad = m => { PT_MSG = m; ptMsgShow(); return true; }, pet = id => ptPet(id) ? id : "";
  if (D.ptbbook) { const p = ptPet(D.ptbbook); if (p) { p.book = { ...ptbObj(p.book), t: ptTxt(data.t, 40), line: ptTxt(data.line, 90) }; PTB.page = 0; save(); showPt(); } return true; }
  if (D.ptbposter) { const p = ptPet(D.ptbposter); if (p) { ptbPosterKeep(p, data); showPt(); toast("📣 On the poster"); } return true; }
  if (D.ptbjournal) { const saw = new FormData(f).getAll("saw"), j = { id: uid(), pet: D.ptbjournal, date: day, eat: data.eat || "", en: data.en || "", saw, note: ptTxt(data.note, 400) };
    if (!j.eat && !j.en && !saw.length && !j.note) return bad("Tap something you noticed, or write a line."); P.journal.push(j); ptbClean(P); save(); showPt(); toast("📓 Saved"); return true; }
  if (D.ptbwalkf) { const min = Math.round(ptNum(data.min)); if (!(min > 0)) return bad("How many minutes was the walk?"); P.walks.push({ id: uid(), pet: D.ptbwalkf, date: day, time: "", min: Math.min(1440, min), mi: Math.max(0, ptNum(data.mi)), where: ptTxt(data.where, 50) }); ptbClean(P); save();
    const open = data.tick && day === t ? ptCareDue(t, D.ptbwalkf).filter(x => x.c.kind === "walk" && !x.done)[0] : null; showPt(); toast("🦮 Walk saved"); if (open) ptClick({ ptdone: open.key, ptday: t }); return true; }
  if (D.ptbcost) { const amt = ptNum(data.amt); if (!(amt > 0)) return bad("Type how much it cost."); const c = { id: uid(), pet: pet(data.pet), date: day, amt, cat: data.cat, what: ptTxt(data.what, 50) }; pt().costs.push(c); ptbClean(P); save(); showPt(); toast("💵 Saved"); return true; }
  if (D.ptbsup) { const days = Math.round(ptNum(data.days)), name = ptTxt(data.name, 40); if (!name) return bad("What is it?"); if (!(days > 0)) return bad("About how many days does it last?");
    const s = { id: uid(), pet: pet(data.pet), name, kind: data.kind, from: ptIsD(data.from) && data.from <= t ? data.from : t, days }; pt().supplies.push(s); ptbClean(P); save(); showPt(); render(); toast("📦 Added"); return true; }
  return false;
}
if (typeof document !== "undefined") document.addEventListener("change", e => {
  const el = e.target; if (typeof MODE === "undefined" || MODE !== "pet" || !el || !el.dataset) return; const p = ptCur(); if (!p) return;
  if (el.dataset.ptbpack) { const K = { ...ptbObj(p.pack) }; if (el.checked) K[el.dataset.ptbpack] = 1; else delete K[el.dataset.ptbpack]; p.pack = K; save(); showPt(); return; }
  if (el.dataset.ptbpics) { p.book = { ...ptbObj(p.book), pics: el.checked }; PTB.page = 0; save(); showPt(); return; }
  if (el.dataset.ptbmem) { const off = new Set(ptbBook(p).off); if (el.checked) off.delete(el.dataset.ptbmem); else off.add(el.dataset.ptbmem); p.book = { ...ptbObj(p.book), off: [...off] }; PTB.list = true; save(); showPt(); }
});
