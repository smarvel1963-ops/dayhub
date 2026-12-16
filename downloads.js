/* SAVE AS: downloads.js · LOCATION: C:/MarvelApps/dayhub/downloads.js
 * THE DOWNLOAD COUNT, v2.26 (Scott 11/20: "every app should at very bottom with update vol number say how many downloads have they been";
 * which downloads: "Play + website" = both, added up). Switch DOWNLOAD_COUNT. The line itself is drawn by app.js verLine (Settings) and
 * ui.js verFoot (the last line of Home): "Version 2.26 · 1,234 downloads", with the day it was counted. This file knows the number.
 * WHERE IT COMES FROM
 *   downloads.json (next to this file)  { asOf, apps: { <app id>: { play, web } } }  Google Play's number, typed in from the Play Console.
 *   the relay, GET ?task=downloads      { web: { <app id>: count } }  the website installs it counted (relay v35).
 *   Play + website, added up. The website's number is the bigger of the two we know: it never goes down. Nothing known, or nothing counted yet
 *   = "downloads: --". Never an estimate.
 * HOW AN INSTALL IS COUNTED
 *   The browser says "installed" (appinstalled, app.js): this phone remembers it ("<app id>.installed" = wait), asks the relay, and sends
 *   { task: "installed", app } once. The app's id is all that goes out. "sent" is written down BEFORE it goes, so it can never be counted twice, and
 *   it stays after Erase everything for the same reason. An iPhone never says "installed", so those aren't in the number.
 * WHAT IT NEVER DOES: the Google Play apps ask the relay for nothing and send it nothing (Google counts those); a test page or a copy on a
 *   computer doesn't either (only the real github.io site does). An install goes out only after the relay answered with "web": an older relay
 *   takes an unknown request for a wrong passphrase.
 * ASKED: once a day for all the Hubs on this phone ("hub.downloads"), a few seconds after opening. Offline shows the last number it had.
 */
"use strict";
window.__downloads = true;
const DL_KEY = "hub.downloads", DL_MINE = APP_ID + ".installed";
const DL_SITE = /\.github\.io$/.test(location.hostname) && !STORE_MODE && !/MarvelHubApp|; wv\)/.test(navigator.userAgent || "");
const DL_DAY = DL_SITE ? "day" : "playDay";                        // a Play app and the website share this phone's storage: one never uses up the other's turn
const dlObj = x => x && typeof x === "object" && !Array.isArray(x) ? x : {};
const dlNum = v => Number.isInteger(v) && v >= 0 ? v : null;
const dlRead = () => dlObj(readPro(DL_KEY));
function dlSave(o) { try { localStorage.setItem(DL_KEY, JSON.stringify({ ...dlRead(), ...o })); } catch (e) { /* private mode: no number */ } }

// -> { n, on: the oldest day in it } or null = nothing to show yet
function dlCount() {
  const D = dlRead(), f = dlObj(dlObj(D.apps)[APP_ID]), play = dlNum(f.play) || 0, typed = dlNum(f.web) || 0, seen = dlNum(dlObj(D.web)[APP_ID]) || 0;
  const n = play + Math.max(typed, seen); if (!n) return null;
  const on = [play || typed > seen ? D.asOf : "", seen && seen >= typed ? D.webDay : ""].filter(d => /^\d{4}-\d\d-\d\d$/.test(d || "")).sort()[0] || "";
  return { n, on };
}
function dlWords() { const c = dlCount(); return c ? `${c.n.toLocaleString()} download${c.n === 1 ? "" : "s"}` : "downloads: --"; }
function dlWhen() {
  const c = dlCount(); if (!c || !c.on) return "";
  return "counted " + parseDay(c.on).toLocaleDateString([], { month: "short", day: "numeric", ...(c.on.slice(0, 4) === today().slice(0, 4) ? {} : { year: "numeric" }) });
}

let DL_BUSY = false;
async function dlAsk(installed) {                                // installed = the browser just said so
  const D = dlRead(), t = today(), due = D[DL_DAY] !== t && !(Date.now() < D.next), owed = D.webDay === t && dlOwed();   // owed: another Hub asked already today
  if (DL_BUSY || navigator.onLine === false || (!due && !installed && !(DL_SITE && owed))) return;
  DL_BUSY = true;
  try {
    if (due) { const r = await fetch(new URL("downloads.json", BASE_URL), { cache: "no-cache" }); if (r.ok) { const j = dlObj(await r.json()); dlSave({ asOf: String(j.asOf || ""), apps: dlObj(j.apps) }); } }
    if (DL_SITE && (due || dlRead().webDay !== t)) { const j = dlObj(await (await fetch(AI_URL + "?task=downloads")).json()); if (j.ok && j.web && typeof j.web === "object") dlSave({ web: dlObj(j.web), webDay: t }); }
    dlSave({ [DL_DAY]: t, next: 0 });
    if (DL_SITE && dlRead().webDay === t) await dlSend();
  } catch (e) { dlSave({ next: Date.now() + 3600000 }); }        // a bad connection: not again for an hour
  DL_BUSY = false; dlPaint();
}
// This Hub was installed and isn't counted yet: "wait", or "wait:<day>" when the relay said no that day (one try a day)
function dlOwed() { try { const v = localStorage.getItem(DL_MINE) || ""; return v.startsWith("wait") && v !== "wait:" + today(); } catch (e) { return false; } }
async function dlSend() {
  if (!dlOwed()) return; try { localStorage.setItem(DL_MINE, "sent"); } catch (e) { return; }
  const j = dlObj(await (await fetch(AI_URL, { method: "POST", body: JSON.stringify({ task: "installed", app: APP_ID }) })).json());
  if (j.ok) { const w = dlObj(dlRead().web); dlSave({ web: { ...w, [APP_ID]: (dlNum(w[APP_ID]) || 0) + 1 } }); }   // this one too, without asking again
  else localStorage.setItem(DL_MINE, "wait:" + today());                    // the relay said no, so it isn't counted: tomorrow
}
function dlPaint() { const el = document.getElementById("ver"); if (el && el.innerHTML) verLine(); verFoot(); }

dlPaint();
setTimeout(dlAsk, 5000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) dlAsk(); });
