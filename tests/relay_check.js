/* SAVE AS: relay_check.js · LOCATION: C:/MarvelApps/dayhub/tests/relay_check.js
 * Runs the AI relay's real code (relay/Code.gs) in Node with fake Google services (Properties, Cache, Lock, Utilities, UrlFetchApp)
 * and a fake Whop + Claude, so the money parts can be checked BEFORE Scott pastes it into Apps Script. v25 (11/27): Collection Hub's
 * AI credits - 100 a month per member, counted on the relay; +100 for each paid-up add-on; a scan or a 10-piece value refresh = 1 credit;
 * out of credits = refused before Claude is called; a failed answer gives the credit back; a new month starts fresh; the other Hubs,
 * Ask and the owner's passphrase are unchanged.
 * RUN:  node tests/relay_check.js      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
 */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
let OK = 0, FAIL = 0;
const check = (name, cond, extra) => { if (cond) { OK++; console.log("  PASS  " + name); } else { FAIL++; console.log("  FAIL  " + name + (extra !== undefined ? "  " + JSON.stringify(extra) : "")); } };

let OFFSET = 0;                                   // shifts the relay's clock (a new month)
const props = {}, cache = {}, calls = { claude: 0, whop: 0 };
let claudeStatus = 200, claudeText = '{"name":"x"}';
const WHOP = {                                     // email -> { user, memberships: [{ product_id, status }] }
  "member@example.com": { user: "user_1", mems: [{ product_id: "prod_CL", status: "active" }] },
  "pro@example.com": { user: "user_2", mems: [{ product_id: "prod_DAY", status: "active" }] },
  "packs@example.com": { user: "user_3", mems: [{ product_id: "prod_CL", status: "active" }, { product_id: "prod_CLX", status: "active" },
    { product_id: "prod_CLX", status: "canceling" }, { product_id: "prod_CLX", status: "expired" },
    { product_id: "prod_CLS", status: "active" }, { product_id: "prod_CLS", status: "active" }] },   // v29: two "+50 GB" add-ons
  // v25 "Yes, include AI": each bought only that Hub's own plan (the relay's built-in product ids, no Script Property needed)
  "auto@example.com": { user: "user_4", mems: [{ product_id: "prod_JZvlJLr71aVz4", status: "active" }] },
  "money@example.com": { user: "user_5", mems: [{ product_id: "prod_xg2i3uygnEw5s", status: "trialing" }] },
  "cook@example.com": { user: "user_6", mems: [{ product_id: "prod_YbfZgnB1WQdgG", status: "active" }] },
  "job@example.com": { user: "user_7", mems: [{ product_id: "prod_FSHoDPP73YMO7", status: "canceling" }] },
  "family@example.com": { user: "user_8", mems: [{ product_id: "prod_uPpRIheUlmL76", status: "completed" }] },
  "cruise@example.com": { user: "user_9", mems: [{ product_id: "prod_D1Rb57NYoYxR5", status: "active" }] },
  "trip@example.com": { user: "user_10", mems: [{ product_id: "prod_xFJeMtq6FYVgk", status: "active" }] },
};
const chicago = (d, fmt) => {
  const t = new Date(d.getTime() + OFFSET), parts = {};
  for (const p of new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(t)) parts[p.type] = p.value;
  return fmt.replace("yyyy", parts.year).replace("MM", parts.month).replace("dd", parts.day).replace("HH", parts.hour === "24" ? "00" : parts.hour).replace("mm", parts.minute);
};
const resp = (code, body) => ({ getResponseCode: () => code, getContentText: () => typeof body === "string" ? body : JSON.stringify(body) });
const ctx = {
  console, JSON, Math, Date, Number, String, Object, Array, RegExp, Error, isFinite, encodeURIComponent,
  PropertiesService: { getScriptProperties: () => ({
    getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, deleteProperty: k => { delete props[k]; },
    getProperties: () => Object.assign({}, props) }) },
  CacheService: { getScriptCache: () => ({ get: k => (k in cache ? cache[k] : null), put: (k, v) => { cache[k] = String(v); } }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  Logger: { log() {} },
  ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: "json" } },
  Utilities: {
    formatDate: (d, tz, fmt) => chicago(d, fmt),
    DigestAlgorithm: { SHA_256: "sha256" },
    computeDigest: (alg, s) => [...crypto.createHash("sha256").update(String(s)).digest()],
    base64EncodeWebSafe: x => Buffer.from(typeof x === "string" ? Buffer.from(x, "utf8") : x.map(b => b & 255)).toString("base64").replace(/\+/g, "-").replace(/\//g, "_"),
    base64DecodeWebSafe: s => [...Buffer.from(String(s).replace(/-/g, "+").replace(/_/g, "/"), "base64")].map(b => (b > 127 ? b - 256 : b)),   // Apps Script bytes are signed
    computeHmacSha256Signature: (value, key) => [...crypto.createHmac("sha256", String(key)).update(String(value)).digest()].map(b => (b > 127 ? b - 256 : b)),
    getUuid: () => crypto.randomUUID(),
    newBlob: bytes => ({ getDataAsString: () => Buffer.from(bytes.map(b => b & 255)).toString("utf8") }),
  },
  UrlFetchApp: { fetch: (url, opts) => {
    if (url.startsWith("https://api.anthropic.com/")) {
      calls.claude++; ctx.__lastClaude = JSON.parse(opts.payload);
      return claudeStatus === 200 ? resp(200, { content: [{ type: "text", text: claudeText }], usage: { input_tokens: 900, output_tokens: 200 } }) : resp(claudeStatus, { error: { message: "busy" } });
    }
    calls.whop++;
    const u = new URL(url), q = u.searchParams;
    if (u.pathname.endsWith("/members")) {
      const who = WHOP[String(q.get("query") || "").toLowerCase()];
      return resp(200, { data: who ? [{ user: { id: who.user, email: q.get("query").toLowerCase() } }] : [] });
    }
    if (u.pathname.endsWith("/memberships")) {
      const uid = q.get("user_ids"), pids = q.getAll("product_ids"), st = q.getAll("statuses");
      const who = Object.values(WHOP).find(w => w.user === uid);
      const data = (who ? who.mems : []).filter(m => pids.includes(m.product_id) && (!st.length || st.includes(m.status))).map((m, i) => ({ id: "mem_" + uid + i, user_id: uid, product_id: m.product_id, status: m.status }));
      return resp(200, { data });
    }
    return resp(404, {});
  } },
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "relay", "Code.gs"), "utf8"), ctx, { filename: "Code.gs" });
const post = req => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(req) } }).s);
Object.assign(props, { AI_PUBLIC: "on", WHOP_API_KEY: "whop_test", WHOP_PRODUCT_ID: "prod_DAY", ANTHROPIC_KEY: "sk-test", PASS: "owner words",
  COLLECTION_PRODUCT_ID: "prod_CL", COLLECTION_CREDITS_PRODUCT_ID: "prod_CLX" });
const DEV = "phone_abc12345", IMG = Buffer.from("fakejpeg").toString("base64");
const scan = (buyer, extra = {}) => post(Object.assign({ task: "cscan", app: "collectionhub", buyer, device: DEV, input: "Category hint: unknown.", image: IMG }, extra));
const day = () => "N_" + ctx.Utilities.formatDate(new Date(), "America/Chicago", "yyyy-MM-dd");
const month = who => Object.keys(props).filter(k => k.startsWith("M_")).filter(k => !who || k.endsWith(who));

console.log("\n[1. a Collection Hub member: 100 credits a month]");
props["M_2000-01_old"] = "55";                                       // last year's counter: cleared by the first request
let r = post({ task: "clcredits", buyer: "member@example.com", device: DEV, app: "collectionhub" });
check("the balance: 100 of 100 left this month, no Claude call", r.left === 100 && r.total === 100 && r.used === 0 && calls.claude === 0, r);
r = scan("member@example.com");
check("a photo scan answers, with 99 of 100 left", r.text && r.cl_left === 99 && r.cl_total === 100 && calls.claude === 1, r);
check("the photo went to Claude", ctx.__lastClaude.messages[0].content[0].source.data === IMG);
check("old months' counters are cleared", !("M_2000-01_old" in props));
check("it isn't counted against the shared daily cap or the Pro daily cap", !(day() in props) && !Object.keys(props).some(k => k.includes("_K_")), Object.keys(props));
for (let i = 0; i < 99; i++) r = scan("member@example.com");
check("100 scans in a month all answer; the last says 0 left", r.text && r.cl_left === 0 && calls.claude === 100, r);
r = scan("member@example.com");
check("the 101st is refused BEFORE Claude: 'no AI credits left this month', cl_left 0", r.error === "no AI credits left this month" && r.cl_left === 0 && calls.claude === 100, r);
r = post({ task: "crefresh", app: "collectionhub", buyer: "member@example.com", device: DEV, input: JSON.stringify({ items: [{ id: "a", name: "Coin" }] }) });
check("a value refresh is refused too", r.error === "no AI credits left this month" && calls.claude === 100, r);
r = post({ task: "ask", app: "collectionhub", buyer: "member@example.com", device: DEV, input: "What's my most valuable piece?" });
check("Ask isn't a credit: it still answers on the normal daily cap", r.text && calls.claude === 101 && Object.keys(props).some(k => k.includes("_K_")), r);
check("everyone's metered requests today: 100", props[day() + "_CL"] === "100", props[day() + "_CL"]);

console.log("\n[2. a failed answer gives the credit back]");
r = post({ task: "clcredits", buyer: "pro@example.com", device: DEV, app: "collectionhub" });
check("Day Hub Pro also unlocks Collection Hub: 100 credits", r.left === 100 && r.total === 100, r);
claudeStatus = 500; r = scan("pro@example.com"); claudeStatus = 200;
check("Claude fails: plain words, and the credit is given back (still 100 left)", r.error && post({ task: "clcredits", buyer: "pro@example.com", device: DEV, app: "collectionhub" }).left === 100, r);

console.log("\n[3. add-ons: +100 for each paid-up one]");
r = post({ task: "clcredits", buyer: "packs@example.com", device: DEV, app: "collectionhub" });
check("2 paid-up add-ons (active + canceling, not the expired one): 300 a month", r.total === 300 && r.left === 300, r);
r = scan("packs@example.com");
check("its scans count down from 300", r.cl_left === 299 && r.cl_total === 300, r);
delete props.COLLECTION_CREDITS_PRODUCT_ID; Object.keys(cache).filter(k => k.startsWith("CP_")).forEach(k => delete cache[k]);
check("no add-on product set up yet: just the plan's 100", post({ task: "clcredits", buyer: "packs@example.com", device: DEV, app: "collectionhub" }).total === 100);
props.COLLECTION_CREDITS_PRODUCT_ID = "prod_CLX";

console.log("\n[4. a value refresh: up to 10 pieces = 1 credit]");
const items = n => JSON.stringify({ items: Array.from({ length: n }, (_, i) => ({ id: "p" + i, category: "Coins & Currency", name: "Coin " + i })) });
const before = calls.claude;
r = post({ task: "crefresh", app: "collectionhub", buyer: "pro@example.com", device: DEV, input: items(11) });
check("11 pieces in one refresh are refused, nothing counted", /10 at most/.test(r.error || "") && calls.claude === before && post({ task: "clcredits", buyer: "pro@example.com", device: DEV, app: "collectionhub" }).left === 100, r);
claudeText = '{"items":[{"id":"p0","low":10,"high":14,"confidence":"medium","note":"silver"}]}';
r = post({ task: "crefresh", app: "collectionhub", buyer: "pro@example.com", device: DEV, input: items(10), image: IMG });
check("10 pieces = 1 credit (99 left), the answer comes back", r.text.includes('"p0"') && r.cl_left === 99, r);
check("a refresh is text only - a photo sent with it is dropped", typeof ctx.__lastClaude.messages[0].content === "string");
check("the refresh prompt asks for sold prices, never an appraisal", /SOLD for recently/.test(ctx.__lastClaude.system) && /Never present it as an appraisal/.test(ctx.__lastClaude.system));
r = post({ task: "crefresh", app: "collectionhub", buyer: "pro@example.com", device: DEV, input: "not json" });
check("a broken refresh request is refused, nothing counted", r.error === "nothing to refresh");

console.log("\n[5. everyone else is unchanged]");
const m0 = month().length;
r = post({ task: "cscan", app: "collectionhub", buyer: "nobody@example.com", device: DEV, input: "x", image: IMG });
check("someone without the plan: refused in Collection Hub's own words", r.error === "Collection Hub's plan isn't active for this phone", r);
r = post({ task: "ask", app: "jobhub", buyer: "pro@example.com", device: DEV, input: "hello" });
check("another Hub (Job Hub Ask) uses the Pro daily cap, no monthly credits", r.text && r.cl_left === undefined && month().length === m0);
const n0 = Number(props[day()] || 0);
r = post({ task: "cscan", app: "collectionhub", pass: "Owner Words ", input: "x", image: IMG });
check("the owner's passphrase: no credits counted, the shared daily cap counts it", r.text && r.cl_left === undefined && Number(props[day()]) === n0 + 1 && month().length === m0, r);
props[day() + "_CL"] = "600";
r = scan("pro@example.com");
check("the runaway guard: 600 metered requests in a day for everyone together", /very busy today/.test(r.error || ""), r);
delete props[day() + "_CL"];

console.log("\n[6. a new month starts fresh]");
OFFSET = 32 * 86400000;
r = post({ task: "clcredits", buyer: "member@example.com", device: DEV, app: "collectionhub" });
check("next month the member has 100 again", r.left === 100 && r.used === 0, r);
r = scan("member@example.com");
check("and last month's count is cleared by the first request", r.cl_left === 99 && month("").every(k => k.startsWith("M_" + ctx.Utilities.formatDate(new Date(), "America/Chicago", "yyyy-MM"))), month(""));

console.log("\n[7. every paid Hub plan includes the AI (Scott 11/27: \"Yes, include AI\", \"should be a staple of what we do better\")]");
const ai = (buyer, app, task = "ask", extra = {}) => post(Object.assign({ task, app, buyer, device: DEV, input: "hello" }, extra));
const kKeys = () => Object.keys(props).filter(k => k.includes("_K_")).length;
const m1 = month().length, k1 = kKeys();
r = ai("auto@example.com", "autohub", "mech");
check("Auto Hub Pro alone: the AI Mechanic answers in Auto Hub", r.text && r.error === undefined, r);
check("...on the Pro daily cap (its own day counter), not monthly credits", kKeys() === k1 + 1 && month().length === m1 && r.cl_left === undefined);
r = ai("money@example.com", "moneyhub", "mscan", { image: IMG });
check("Money Hub Pro alone (in its trial): Add by Photo answers in Money Hub", r.text && ctx.__lastClaude.messages[0].content[0].type === "image", r);
check("Cooking Hub alone: Ask answers in Cooking Hub", ai("cook@example.com", "cookinghub").text !== undefined);
check("Job Hub alone (set to end, still paid up): Ask answers in Job Hub", ai("job@example.com", "jobhub").text !== undefined);
// v27 (Scott 11/29): the Application Kit's full cover letter + sorting a resume brought in from a file (Job Hub's own plan, same caps)
r = ai("job@example.com", "jobhub", "xjob_cover", { input: JSON.stringify({ job: { title: "Plant Manager" }, resume: { headline: "Ops leader" } }) });
check("v27 xjob_cover: a Job Hub buyer gets a cover letter body (its prompt: resume facts only, no greeting / name / contact)", r.text !== undefined
  && /ONLY facts/.test(ctx.__lastClaude.system || "") && /No greeting, no sign-off, no name and no contact/.test(ctx.__lastClaude.system || ""), r);
r = ai("job@example.com", "jobhub", "xjob_resume", { input: "EXPERIENCE\nPlant Manager\nRan the plant" });
check("v27 xjob_resume: sorts a resume into fields, copying their words (never inventing)", r.text !== undefined && /COPY, don't write/.test(ctx.__lastClaude.system || "") && ctx.__lastClaude.max_tokens === 2500, r);
check("...and both stay Job Hub-plan or Day Hub Pro only (an Auto Hub buyer is refused in Job Hub)", ai("auto@example.com", "jobhub", "xjob_cover").error === "Day Hub Pro isn't active for this phone");
r = ai("auto@example.com", "dayhub");
check("a Hub's own plan gives the AI in THAT Hub only - Auto Hub Pro in Day Hub is refused", r.error === "Day Hub Pro isn't active for this phone", r);
check("...and in Money Hub", ai("auto@example.com", "moneyhub").error === "Day Hub Pro isn't active for this phone");
r = post({ task: "ask", buyer: "cook@example.com", device: DEV, input: "hello" });
check("a request that doesn't say which app (an older phone) still checks Day Hub Pro only", r.error === "Day Hub Pro isn't active for this phone", r);
check("Day Hub Pro still unlocks every Hub's AI (Auto, Cooking, Job)", ["autohub", "cookinghub", "jobhub"].every(app => ai("pro@example.com", app).text !== undefined));
check("Family Hub's purchase (bought once): its AI answers in Family Hub", ai("family@example.com", "familyhub").text !== undefined);
check("a Cruise Hub Pass alone: its AI answers in Cruise Hub (the relay knows the product, no Script Property needed)", ai("cruise@example.com", "cruisehub").text !== undefined);
check("a Trip Hub Pass alone: its AI answers in Trip Hub", ai("trip@example.com", "triphub").text !== undefined);
check("...and a Pass stays its own Hub's (a Trip Hub Pass in Cruise Hub is refused)", ai("trip@example.com", "cruisehub").error === "Day Hub Pro isn't active for this phone");
props.CRUISE_PRODUCT_ID = "prod_SOMETHING_ELSE"; Object.keys(cache).filter(k => k.startsWith("B_")).forEach(k => delete cache[k]);
check("a Script Property still overrides the built-in product id", ai("cruise@example.com", "cruisehub").error === "Day Hub Pro isn't active for this phone");
delete props.CRUISE_PRODUCT_ID; Object.keys(cache).filter(k => k.startsWith("B_")).forEach(k => delete cache[k]);
let answered = 3; r = {};                                            // Job Hub's buyer already asked 3 times above (Ask, xjob_cover, xjob_resume)
for (let i = 0; i < 40 && !r.error; i++) { r = ai("job@example.com", "jobhub"); if (!r.error) answered++; }
check("the same daily limit as a Day Hub Pro buyer: 30 a day, then 'your daily AI limit is used up'", answered === 30 && /daily AI limit is used up/.test(r.error || ""), { answered, r });

console.log("\n[8. v26 Marvel Magic households (Scott 11/28: \"yes build it and all my accounts lifetime free ... my friends need to all be free as well\")]");
{
  const SP = ctx.PropertiesService.getScriptProperties(), mails = [];
  ctx.MailApp = { getRemainingDailyQuota: () => 100, sendEmail: o => mails.push(o) };
  ctx.Utilities.getUuid = () => crypto.randomUUID(); if (!ctx.CacheService.getScriptCache().remove) { const c0 = ctx.CacheService.getScriptCache; ctx.CacheService.getScriptCache = () => Object.assign(c0(), { remove: k => { delete cache[k]; } }); }
  WHOP["magic@example.com"] = { user: "user_mm", mems: [{ product_id: "prod_jXXGU9TnSIgHR", status: "active" }] };
  WHOP["magic2@example.com"] = { user: "user_mm2", mems: [{ product_id: "prod_jXXGU9TnSIgHR", status: "active" }] };
  props.EMAIL_CODES = "on"; props.FRIENDS = "pal@example.com, someone@else.com";
  const TV = "tv_owner_12345", PH = "phone_mom_1234", KID = "phone_kid_1234", OTHER = "phone_other_123";
  const ver = (buyer, device, app = "marvelmagic") => post({ task: "verify", buyer, device, app });
  const house = (buyer, device, emails) => post({ task: "mmhouse", buyer, device, app: "marvelmagic", emails });
  const clearB = () => Object.keys(cache).filter(k => k.startsWith("B_")).forEach(k => delete cache[k]);
  let r = house("magic@example.com", TV, ["mom@example.com"]);
  check("a household can't be set from a phone that hasn't proved the owner's email (needs code)", r.ok === false && r.status === "needs code", r);
  ctx.markConfirmed(SP, "magic@example.com", TV);
  r = house("magic@example.com", TV, ["mom@example.com"]);
  check("...nor from one that never opened Marvel Magic as the owner", r.ok === false && /open Marvel Magic/.test(r.status || ""), r);
  const own = ver("magic@example.com", TV);
  check("the owner unlocks Marvel Magic on the TV", own.valid === true && own.product === "marvelmagic", own);
  r = house("magic@example.com", TV, ["Mom@Example.com", "kid@example.com", "mom@example.com", "magic@example.com", "not an email", "a@b.co", "c@d.co", "e@f.co", "g@h.co"]);
  check("the owner sets the household: lowercased, no repeats, not the owner, bad ones out, at most 5", r.ok === true && JSON.stringify(r.emails) === JSON.stringify(["mom@example.com", "kid@example.com", "a@b.co", "c@d.co", "e@f.co"]), r);
  check("members' emails are never stored - only their hashes (and the owner's email, to ask Whop)",
    !Object.values(props).some(v => /mom@example\.com|kid@example\.com/.test(v)) && Object.keys(props).filter(k => k.startsWith("MMHM_")).every(k => props[k] === "magic@example.com"));
  r = ver("mom@example.com", PH);
  check("a member still proves their own email with the code on a new phone", r.valid === false && r.status === "needs code", r);
  r = post({ task: "code", buyer: "mom@example.com", device: PH });
  check("...and the code email goes to a household member (a member counts as a buyer)", r.sent === true && mails.some(m => m.to === "mom@example.com"), { r, mails: mails.length });
  ctx.markConfirmed(SP, "mom@example.com", PH);
  r = ver("mom@example.com", PH);
  check("a confirmed member: valid for Marvel Magic as \"household\" with the OWNER's who", r.valid === true && r.status === "household" && r.who === own.who, r);
  check("...and the member's phone joins the household's one list of TVs + phones", Object.keys(JSON.parse(props["D_" + own.who + "_mm"] || "{}")).length === 2);
  ctx.markConfirmed(SP, "mom@example.com", PH + "x");
  check("a household member gets Marvel Magic ONLY (not Day Hub Pro)", ver("mom@example.com", PH, "dayhub").valid === false);
  ctx.markConfirmed(SP, "stranger@example.com", OTHER);
  check("an email in nobody's household and not a buyer: not found", ver("stranger@example.com", OTHER).valid === false);
  r = house("mom@example.com", PH, ["x@y.co"]);
  check("a member can't make a household of their own", r.ok === false, r);
  ctx.markConfirmed(SP, "magic2@example.com", OTHER); ver("magic2@example.com", OTHER);
  r = house("magic2@example.com", OTHER, ["kid@example.com", "new@example.com"]);
  check("an email already in another home's household is not taken over (listed as taken)", r.ok === true && JSON.stringify(r.taken) === JSON.stringify(["kid@example.com"]) && JSON.stringify(r.emails) === JSON.stringify(["new@example.com"]), r);
  r = house("magic@example.com", TV, ["kid@example.com"]);
  check("the owner drops a member: the list is replaced", r.ok === true && JSON.stringify(r.emails) === JSON.stringify(["kid@example.com"]), r);
  check("...and the dropped member locks at their next check", ver("mom@example.com", PH).valid === false);
  ctx.markConfirmed(SP, "kid@example.com", KID);
  check("a member still on the list keeps it", ver("kid@example.com", KID).status === "household");
  WHOP["magic@example.com"].mems[0].status = "canceled"; clearB();
  check("the owner's membership ends -> the members lock at their next check", ver("kid@example.com", KID).valid === false);
  WHOP["magic@example.com"].mems[0].status = "active"; clearB();
  check("...and come back when it is paid again", ver("kid@example.com", KID).valid === true);
  let n = 0;
  for (let i = 0; i < 14; i++) { ctx.markConfirmed(SP, "magic@example.com", "dev_many_" + i + "xx"); if (ver("magic@example.com", "dev_many_" + i + "xx").valid) n++; }
  check("12 TVs and phones a household (6 people x a phone + a TV), the 13th waits", n === 9 && /already on 12 TVs and phones/.test(ver("magic@example.com", "dev_many_13xx").status || ""), { n, ctx: Object.keys(JSON.parse(props["D_" + own.who + "_mm"])).length });
  ctx.markConfirmed(SP, "pal@example.com", "friend_tv_123"); ver("pal@example.com", "friend_tv_123");
  r = house("pal@example.com", "friend_tv_123", ["palkid@example.com"]);
  check("a friend (free for life) can make a household too", r.ok === true && r.emails[0] === "palkid@example.com", r);
  ctx.markConfirmed(SP, "palkid@example.com", "palkid_phone1");
  check("...and the friend's member gets Marvel Magic", ver("palkid@example.com", "palkid_phone1").status === "household");
  check("friends (Scott's own accounts) unlock every Hub, Marvel Magic included", ["dayhub", "marvelmagic", "cookinghub"].every(app => { ctx.markConfirmed(SP, "someone@else.com", "frd_" + app + "_x"); return ver("someone@else.com", "frd_" + app + "_x", app).valid === true; }));
  delete props.EMAIL_CODES;
}

console.log("\n[9. v29 Collection Hub cloud passes]");
check("no signing key before the first pass, and a pass check then says no", !("CL_CLOUD_SECRET" in props) && post({ task: "clcheck", token: "x".repeat(20) + "." + "y".repeat(43) }).ok === false && !("CL_CLOUD_SECRET" in props));
const c0 = calls.claude;
r = post({ task: "clcloud", buyer: "member@example.com", device: DEV, app: "collectionhub" });
const tok = r.token || "", exp = r.exp || 0;
check("a member's cloud pass: 10 GB, for 12 hours, signed - the relay made its own key", /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{40,}$/.test(tok) && r.gb === 10 && Math.abs(exp - (Date.now() / 1000 + 12 * 3600)) < 60
      && typeof props.CL_CLOUD_SECRET === "string" && props.CL_CLOUD_SECRET.length >= 60, r);
check("the key itself is never in the answer", !JSON.stringify(r).includes(props.CL_CLOUD_SECRET));
r = post({ task: "clcheck", token: tok });
const body = JSON.parse(Buffer.from(tok.split(".")[0], "base64url").toString());
check("the cloud's check: ok, the same member, 10 GB - no Claude call", r.ok === true && r.w === body.w && r.gb === 10 && r.exp === exp && calls.claude === c0, r);
const forged = Buffer.from(JSON.stringify(Object.assign({}, body, { gb: 5000 }))).toString("base64url") + "." + tok.split(".")[1];
check("a pass with its size changed is refused", post({ task: "clcheck", token: forged }).ok === false);
check("a pass with a made-up signature is refused", post({ task: "clcheck", token: tok.split(".")[0] + "." + "A".repeat(43) }).ok === false);
const RealDate = ctx.Date;
ctx.Date = class extends RealDate { static now() { return RealDate.now() + 13 * 3600 * 1000; } constructor(...a) { super(...(a.length ? a : [RealDate.now() + 13 * 3600 * 1000])); } };
check("after 12 hours the pass is refused", post({ task: "clcheck", token: tok }).ok === false);
ctx.Date = RealDate;
props.COLLECTION_STORAGE_PRODUCT_ID = "prod_CLS";
r = post({ task: "clcloud", buyer: "packs@example.com", device: DEV, app: "collectionhub" });
check("two paid-up '+50 GB' add-ons: 110 GB", r.gb === 110 && post({ task: "clcheck", token: r.token }).gb === 110, r);
r = post({ task: "clcloud", buyer: "nobody@example.com", device: DEV, app: "collectionhub" });
check("no plan, no pass", !r.token && r.valid === false, r);
r = post({ task: "clcloud", pass: "Owner Words", app: "collectionhub" });
check("the owner's passphrase: a 100 GB pass", r.gb === 100 && post({ task: "clcheck", token: r.token }).ok === true, r);
const pf = Number(props[day() + "_PF"] || 0);
r = post({ task: "clcloud", pass: "wrong words", app: "collectionhub" });
check("a wrong passphrase: refused and counted toward the guess limit", r.error === "wrong passphrase" && !r.token && Number(props[day() + "_PF"]) === pf + 1, r);
check("a different member's pass names a different member", (() => { const a = post({ task: "clcloud", buyer: "pro@example.com", device: DEV, app: "collectionhub" }); return a.token && post({ task: "clcheck", token: a.token }).w !== body.w; })());

console.log(`\n${OK} passed, ${FAIL} failed`);
process.exit(FAIL ? 1 : 0);
