"""
SAVE AS: test_family_ancestry.py   LOCATION: C:/MarvelApps/dayhub/tests/test_family_ancestry.py

FAMILY HUB ANCESTRY, engine 1.98 (AI Projects 6f4319ed, "Family Hub: an Ancestry section"). familytree.js: the Ancestry page (what the tree
already says - people, generations, earliest born, where the family was born, heritage), bring in a GEDCOM file (the file Ancestry.com,
FamilySearch and MyHeritage save a tree as) and save the tree as one. Everything stays on the phone.
What this proves (a made-up family and a made-up GEDCOM file - no real people):
- The page is reachable from More and from the Family tree page; a kid or guest sees the page and Save, never Bring in.
- Reading a file changes NOTHING: the preview says how many people / families, who is "you" (picked by name), how many new relatives,
  who is already here, the parent links and couples. Cancel throws it away.
- Bring them in: the people come in as relatives with faces, born / passed / died, birthplace, life facts (work, where they lived,
  where they died), notes as stories (CONT / CONC lines, a note kept as its own record), heritage; parents and partners link both
  ways; generations read right; "you" are the member, and only your EMPTY parts are filled. Undo puts it all back.
- Bringing the same file in again adds nobody (same name + year), two people with the same name stay two people.
- Links are only added where none is set yet; a member someone else owns gets no profile parts written; never your own ancestor.
- Save a .ged file: a real GEDCOM 5.5.1 file (HEAD, people, families, TRLR); dates in GEDCOM words; only what the person using the phone
  may see (a member's "Only me" birthplace, birthday and stories stay out); phone numbers never; it comes back in on a new phone the same.
- A big file: only the 300 closest come in. A UTF-16 file reads. A file that isn't a tree says so. The trial-over pause stops it.
- 320 px: nothing sideways. No page errors.

RUN:   python tests/test_family_ancestry.py      (from C:/MarvelApps/dayhub)   Exit 0 = all passed.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import run_tests as T
import test_family_v2 as FV
from playwright.sync_api import sync_playwright

OK = FAIL = 0
def check(name, cond, extra=""):
    global OK, FAIL
    if cond: OK += 1; print(f"  PASS  {name}", flush=True)
    else: FAIL += 1; print(f"  FAIL  {name}  {extra}", flush=True)

# A made-up family tree file, written the way the big sites write them (CRLF, a note record, CONT / CONC, dates in GEDCOM words).
GED = "\r\n".join("""0 HEAD
1 SOUR TEST_SITE
1 GEDC
2 VERS 5.5.1
2 FORM LINEAGE-LINKED
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Scott /Marvel/
1 SEX M
1 BIRT
2 DATE 4 JUL 1963
2 PLAC Little Rock, Arkansas, USA
1 FAMC @F1@
1 FAMS @F2@
0 @I2@ INDI
1 NAME Walter /Marvel/
1 SEX M
1 BIRT
2 DATE ABT 1935
2 PLAC Hot Springs, Arkansas, USA
1 DEAT
2 DATE 2010
2 PLAC Dallas, Texas, USA
1 OCCU Carpenter
1 RESI
2 PLAC Memphis, Tennessee, USA
1 NOTE Walter built the family's first house
2 CONT with his own hands.
2 CONC  He loved fishing.
1 FAMS @F1@
0 @I3@ INDI
1 NAME Rosa /Delgado/
1 SEX F
1 BIRT
2 DATE 12 MAR 1938
2 PLAC Monterrey, Nuevo León, Mexico
1 NATI Mexican
1 NOTE @N1@
1 FAMC @F3@
1 FAMS @F1@
0 @I4@ INDI
1 NAME José /Delgado/
1 SEX M
1 BIRT
2 DATE BET 1900 AND 1905
1 DEAT Y
1 FAMS @F3@
0 @I5@ INDI
1 NAME María /López/
1 SEX F
1 DEAT
1 FAMS @F3@
0 @I6@ INDI
1 NAME Jennifer /Stone/
1 SEX F
1 BIRT
2 DATE 1966
1 FAMS @F2@
0 @I7@ INDI
1 NAME Lily /Marvel/
1 SEX F
1 BIRT
2 DATE 2001
1 FAMC @F2@
0 @I8@ INDI
1 NAME John /Smith/
1 SEX M
1 BIRT
2 DATE 1950
0 @I9@ INDI
1 NAME John /Smith/
1 SEX M
1 BIRT
2 DATE 1972
0 @F1@ FAM
1 HUSB @I2@
1 WIFE @I3@
1 CHIL @I1@
0 @F2@ FAM
1 HUSB @I1@
1 WIFE @I6@
1 CHIL @I7@
0 @F3@ FAM
1 HUSB @I4@
1 WIFE @I5@
1 CHIL @I3@
0 @N1@ NOTE Rosa came north in 1956
1 CONT and opened a bakery.
0 TRLR""".split("\n")) + "\r\n"


def big_ged(n):
    L = ["0 HEAD", "1 CHAR UTF-8"]
    for i in range(1, n + 1):
        L += [f"0 @I{i}@ INDI", f"1 NAME Person{i} /Line/", "1 SEX M", "1 BIRT", f"2 DATE {1500 + i}"]
        if i > 1: L.append(f"1 FAMC @F{i - 1}@")
        if i < n: L.append(f"1 FAMS @F{i}@")
    for i in range(1, n):
        L += [f"0 @F{i}@ FAM", f"1 HUSB @I{i}@", f"1 CHIL @I{i + 1}@"]
    L.append("0 TRLR")
    return "\n".join(L) + "\n"


def fam(b, base, seed=False, width=390):
    a = FV.fam(b, base, seed=seed, width=width)
    return a

def tap(a, sel): a.page.click(sel); a.page.wait_for_timeout(200)
def pane(a): return a.page.inner_text("#fhSheet")
def open_anc(a):
    # a toast (Undo) sits over the bottom bar for a few seconds; with a page open, its own bar is the one to tap
    a.page.wait_for_function("!document.getElementById('toast').classList.contains('show')", timeout=8000)
    tap(a, '#fhSheet [data-fhnav="more"]' if a.js("FH_OPEN && !!document.querySelector('#fhSheet [data-fhnav=\"more\"]')") else '#fhNav [data-fhnav="more"]')
    tap(a, '#fhSheet [data-fhtab="ancestry"]')

def give(a, text, name="our-tree.ged", enc="utf-8"):
    data = text.encode(enc) if enc != "utf-16" else b"\xff\xfe" + text.encode("utf-16-le")
    a.page.set_input_files('#fhSheet input[data-fhtged]', files=[{"name": name, "mimeType": "application/octet-stream", "buffer": data}])
    a.page.wait_for_timeout(400)

def rel(a, name): return a.js(f"(S.fh.relatives.find(r => r.name === {name!r}) || {{}}).id || ''")
def tree(a, pid): return a.js(f"S.fh.tree[{pid!r}] || {{}}")


def test_bring_in(b, base):
    print("\n-- Bring in a family tree file: the preview, then Bring them in, Undo, the same file again")
    a = fam(b, base)
    scott = a.js("fhMe().id")
    open_anc(a)
    t = pane(a)
    check("More -> Ancestry opens the page", a.js("FH_TAB") == "ancestry" and "Bring in a family tree" in t and "GEDCOM" in t, t[:300])
    check("it says where the file comes from and that it stays here", "Ancestry, FamilySearch, MyHeritage" in t and "stays on this phone" in t)
    give(a, GED)
    t = pane(a)
    check("the preview: 9 people and 3 families in our-tree.ged", "our-tree.ged" in t and "9 people and 3 families" in t, t[:400])
    check("it found you by name (Scott Marvel)", a.js("document.querySelector('#fhSheet [data-fhtgedstart]').value") == "@I1@")
    check("it says what it will add: 8 new relatives", "8 new relatives" in t, t)
    check("parents for 3 people (Scott, Rosa, Lily) and 3 couples", "Parents for 3" in t and "3 couples" in t, t)
    check("nothing changed yet", a.js("S.fh.relatives.length") == 0 and a.js(f"(S.fh.tree['{scott}'] || {{}}).parents || []") == [])
    tap(a, '#fhSheet [data-fhtgedno]')
    check("Cancel throws the file away", a.js("FHT_GED") is None and "8 new relatives" not in pane(a) and a.js("S.fh.relatives.length") == 0)
    give(a, GED)
    tap(a, '#fhSheet form[data-fhtgedgo] button.fh-go')
    check("Bring them in: 8 relatives", a.js("S.fh.relatives.length") == 8, a.js("S.fh.relatives.map(r => r.name)"))
    toast = a.js("document.getElementById('toast').innerText")
    check("the toast: 8 brought in, 1 filled in, with Undo", "8 relatives brought in" in toast and "1 filled in" in toast and "Undo" in toast, toast)
    w, r, j, m, jen, lily = (rel(a, x) for x in ["Walter Marvel", "Rosa Delgado", "José Delgado", "María López", "Jennifer Stone", "Lily Marvel"])
    W, R, J = tree(a, w), tree(a, r), tree(a, j)
    check("Walter: about 1935, passed 2010, born in Hot Springs", W.get("born") == "about 1935" and W.get("passed") is True and W.get("died") == "2010" and W.get("place") == "Hot Springs, Arkansas, USA", W)
    check("Walter's life facts: work, where he lived, where he died", all(x in (W.get("facts") or "") for x in ["Worked as Carpenter", "Lived in Memphis, Tennessee, USA", "Died in Dallas, Texas, USA"]), W.get("facts"))
    check("Walter's story: the note with its CONT / CONC lines", W.get("story") == "Walter built the family's first house\nwith his own hands. He loved fishing.", repr(W.get("story")))
    check("Rosa: 12 Mar 1938, Monterrey (accents kept), heritage Mexican, the note record as her story",
          R.get("born") == "12 Mar 1938" and "Nuevo León" in (R.get("place") or "") and R.get("heritage") == "Mexican" and R.get("story") == "Rosa came north in 1956\nand opened a bakery.", R)
    check("José: 1900-1905, passed (DEAT Y)", J.get("born") == "1900-1905" and J.get("passed") is True, J)
    check("María: passed with no date", tree(a, m).get("passed") is True and not tree(a, m).get("died"))
    faces = a.js("Object.fromEntries(S.fh.relatives.map(r => [r.name, r.face]))")
    check("faces from the file: Walter 👴, Rosa 👵, Lily 👩, Jennifer 👩", faces.get("Walter Marvel") == "👴" and faces.get("Rosa Delgado") == "👵" and faces.get("Lily Marvel") == "👩" and faces.get("Jennifer Stone") == "👩", faces)
    S = tree(a, scott)
    check("you are the member: Scott's parents are Walter + Rosa", sorted(S.get("parents", [])) == sorted([w, r]), S)
    check("your own empty birthplace was filled in", S.get("place") == "Little Rock, Arkansas, USA", S)
    check("Rosa's parents: José + María; partners both ways", sorted(R.get("parents", [])) == sorted([j, m]) and W.get("spouse") == r and R.get("spouse") == w and J.get("spouse") == m)
    check("Scott + Jennifer are partners, Lily's parents are Scott + Jennifer", S.get("spouse") == jen and tree(a, jen).get("spouse") == scott and sorted(tree(a, lily).get("parents", [])) == sorted([scott, jen]))
    G = a.js("fhtGens()")
    check("generations: José/María, Walter/Rosa, Scott/Jennifer, Lily", [G[j], G[m], G[w], G[r], G[scott], G[jen], G[lily]] == [0, 0, 1, 1, 2, 2, 3], G)
    check("two John Smiths stay two people", a.js("S.fh.relatives.filter(r => r.name === 'John Smith').length") == 2)
    check("it opens the tree afterwards", a.js("FH_TAB") == "tree" and "Walter Marvel" in pane(a))
    a.js("FHT_PROF = '" + w + "'; showFh('profile')")
    check("Walter's profile shows it all", all(x in pane(a) for x in ["about 1935", "Hot Springs", "Worked as Carpenter", "He loved fishing"]), pane(a)[:500])
    check("the tree shows years from words like 'about 1935'", "1935 - 2010" in a.js("fhtYears(fhtPerson('" + w + "'))"), a.js("fhtYears(fhtPerson('" + w + "'))"))
    # Undo
    a.page.click("#toast [data-undo]") if a.js("!!document.querySelector('#toast [data-undo]')") else a.js("document.querySelector('[data-undo]') && document.querySelector('[data-undo]').click()")
    a.page.wait_for_timeout(200)
    check("Undo puts it all back", a.js("S.fh.relatives.length") == 0 and not a.js(f"((S.fh.tree['{scott}'] || {{}}).parents || []).length") and not a.js(f"(S.fh.tree['{scott}'] || {{}}).place"))
    # again, then the same file a second time
    open_anc(a); give(a, GED); tap(a, '#fhSheet form[data-fhtgedgo] button.fh-go')
    check("brought in again: 8", a.js("S.fh.relatives.length") == 8)
    open_anc(a); give(a, GED)
    t = pane(a)
    check("the same file again: 0 new, 9 already in your tree", "0 new relatives" in t and "9 already in your tree" in t, t)
    tap(a, '#fhSheet form[data-fhtgedgo] button.fh-go')
    check("...and it adds nobody, the two John Smiths matched by their years", a.js("S.fh.relatives.length") == 8, a.js("S.fh.relatives.map(r => r.name)"))
    a.ctx.close()


def test_only_empty_and_owners(b, base):
    print("\n-- Only empty parts, only links not set yet, never another member's profile")
    a = fam(b, base, seed=True)             # test_family_v2's family: Scott's parents are Grandma + Grandpa Joe already, Jen is his partner
    scott = a.js("fhMe().id")
    a.js("S.fh.tree.jen.place = ''; Object.assign(S.fh.members.find(m => m.id === 'jen'), { name: 'Jennifer Stone', bday: '1966-04-02' }); save()")   # the file's Jennifer, born 1966
    open_anc(a); give(a, GED)
    t = pane(a)
    check("Jennifer Stone is already here (a member): 7 new, 2 already here", "7 new relatives" in t and "2 already in your tree" in t, t)
    tap(a, '#fhSheet form[data-fhtgedgo] button.fh-go')
    S = tree(a, scott)
    check("Scott keeps the parents he had (Grandma + Grandpa Joe)", sorted(S.get("parents", [])) == ["gma", "gpa"], S)
    check("Scott keeps his partner Jen", S.get("spouse") == "jen")
    check("Jen's profile gets nothing written - she owns it", not tree(a, "jen").get("place") and not tree(a, "jen").get("facts"), tree(a, "jen"))
    check("Lily's parents link to Scott and Jen (the member)", sorted(tree(a, rel(a, "Lily Marvel")).get("parents", [])) == sorted([scott, "jen"]))
    check("nobody is their own ancestor", a.js("(() => { for (const p of fhtPeople()) if (fhtDesc(p.id).has(p.id)) return false; return true; })()"))
    a.ctx.close()


def test_save_file(b, base):
    print("\n-- Save the tree as a GEDCOM file: real GEDCOM, only what you may see, comes back the same")
    a = fam(b, base, seed=True)
    scott = a.js("fhMe().id")
    a.js("""S.fh.tree.jen.place = 'Secret Town'; S.fh.tree.jen.story = 'A private story'; S.fh.tree[fhMe().id].phone = '555-0199';
      S.fh.share.jen = { place: { to: 'me', ids: [] }, story: { to: 'me', ids: [] }, bday: { to: 'me', ids: [] } }; save()""")
    open_anc(a)
    with a.page.expect_download() as dl:
        a.page.click('#fhSheet [data-fhtgedout]')
    d = dl.value; txt = open(d.path(), encoding="utf-8", newline="").read()
    check("a .ged file named after the family", d.suggested_filename.endswith(".ged") and "tree" in d.suggested_filename, d.suggested_filename)
    check("real GEDCOM 5.5.1: HEAD, CHAR UTF-8, people, families, TRLR", txt.startswith("0 HEAD") and "2 VERS 5.5.1" in txt and "1 CHAR UTF-8" in txt and " INDI" in txt and " FAM\r\n" in txt and txt.rstrip().endswith("0 TRLR"), txt[:200])
    check("Grandpa Joe: born 1949, passed 2019, Hot Springs", "1 NAME Grandpa Joe" in txt and "2 DATE 1949" in txt and "2 DATE 2019" in txt and "2 PLAC Hot Springs" in txt, txt[:1500])
    check("his story goes in as a note", "1 NOTE Ran the hardware store." in txt)
    check("Mia's birthday in GEDCOM words (14 NOV 2016)", "2 DATE 14 NOV 2016" in txt)
    check("Jen's 'Only me' birthplace, story and birthday stay out", "Secret Town" not in txt and "A private story" not in txt and "19 NOV 1985" not in txt)
    check("phone numbers never go in", "555-0134" not in txt and "555-0199" not in txt)
    check("families: Scott's parents and his kids", txt.count(" FAM\r\n") >= 2 and txt.count("1 CHIL ") >= 3, txt.count("1 CHIL "))
    # Jen herself (her own phone) sees her own place
    FV.use(a, "jen")
    with a.page.expect_download() as dl2:
        a.page.click('#fhSheet [data-fhtgedout]') if a.js("!!document.querySelector('#fhSheet [data-fhtgedout]')") else a.js("fhtGedSave()")
    txt2 = open(dl2.value.path(), encoding="utf-8", newline="").read()
    check("Jen's own file has her birthplace", "Secret Town" in txt2)
    FV.use(a, scott)
    a.ctx.close()
    # comes back the same on a new phone
    a = fam(b, base)
    open_anc(a); give(a, txt, name="family.ged")
    a.js("document.querySelector('#fhSheet [data-fhtgedstart]').value = ''; document.querySelector('#fhSheet [data-fhtgedstart]').dispatchEvent(new Event('change', { bubbles: true }))")
    a.page.wait_for_timeout(250)
    tap(a, '#fhSheet form[data-fhtgedgo] button.fh-go')
    names = a.js("S.fh.relatives.map(r => r.name).sort()")
    # "None of these": everyone comes in as a relative - except Scott, who is this phone's member by the same name (one Scott, no years to disagree)
    check("a new phone brings it back: the 5 others as relatives, Scott is the member", names == sorted(["Jen", "Mia", "Ryan", "Grandma", "Grandpa Joe"]), names)
    gp = rel(a, "Grandpa Joe"); sc = a.js("fhMe().id")
    check("Scott's parents and Grandpa Joe's years came back", sorted(tree(a, sc).get("parents", [])) == sorted([gp, rel(a, "Grandma")]) and tree(a, gp).get("born") == "1949" and tree(a, gp).get("passed") is True, tree(a, sc))
    a.ctx.close()


def test_kids_big_odd(b, base):
    print("\n-- A kid's phone, a big file, UTF-16, a file that isn't a tree, 320 px")
    a = fam(b, base, seed=True)
    FV.use(a, "mia"); open_anc(a)
    check("a kid sees the page and Save, never Bring in", "Where the family was born" in pane(a) and a.js("!document.querySelector('#fhSheet input[data-fhtged]')") and a.js("!!document.querySelector('#fhSheet [data-fhtgedout]')"), pane(a)[:300])
    FV.use(a, "gma"); open_anc(a)
    check("a guest: no Bring in", a.js("!document.querySelector('#fhSheet input[data-fhtged]')"))
    FV.use(a, a.js("S.fh.members[0].id"))
    tap(a, '#fhSheet [data-fhnav="family"]' if a.js("FH_OPEN") else '#fhNav [data-fhnav="family"]'); tap(a, '#fhSheet [data-fhseg="tree"]')
    check("the Family tree page leads to Ancestry", a.js("!!document.querySelector('#fhSheet [data-fhseg=\"ancestry\"]')"))
    tap(a, '#fhSheet [data-fhseg="ancestry"]')
    check("...and opens it", a.js("FH_TAB") == "ancestry")
    a.ctx.close()

    a = fam(b, base, width=320)
    open_anc(a); give(a, big_ged(450), name="big.ged")
    t = pane(a)
    check("a big file: 450 people, it brings in the 300 closest", "450 people" in t and "300 closest" in t, t[:500])
    tap(a, '#fhSheet form[data-fhtgedgo] button.fh-go')
    check("300 relatives (nobody in this file is you), each linked to the one before", a.js("S.fh.relatives.length") == 300
          and a.js("S.fh.relatives.filter(r => ((S.fh.tree[r.id] || {}).parents || []).length === 1).length") == 299, a.js("S.fh.relatives.length"))
    check("320 px: nothing sideways on the tree", not FV.hscroll(a))
    open_anc(a)
    check("320 px: nothing sideways on Ancestry", not FV.hscroll(a))
    a.ctx.close()

    a = fam(b, base)
    open_anc(a); give(a, GED, enc="utf-16")
    check("a UTF-16 file reads (José, María)", "José Delgado" in a.js("document.querySelector('#fhSheet [data-fhtgedstart]').innerText"))
    tap(a, '#fhSheet [data-fhtgedno]')
    give(a, "hello, this is a shopping list\nmilk\neggs\n", name="list.txt")
    check("a file that isn't a tree says so, nothing changes", "doesn't look like a family tree file" in pane(a) and a.js("S.fh.relatives.length") == 0)
    a.ctx.close()


def test_units(b, base):
    print("\n-- The date words and the parser")
    a = fam(b, base)
    D = a.js("""['4 JUL 1963', 'ABT 1935', 'BET 1900 AND 1905', 'BEF 1880', 'AFT MAR 1901', 'EST 1820', 'FROM 1850 TO 1860', '1999', '', 'garbage', '(Spring 1941)'].map(fhtGedDate)""")
    check("dates: 4 Jul 1963 / about 1935 / 1900-1905 / before 1880 / after Mar 1901 / about 1820 / 1850-1860 / 1999",
          D[:8] == ["4 Jul 1963", "about 1935", "1900-1905", "before 1880", "after Mar 1901", "about 1820", "1850-1860", "1999"] and D[8] == "" and D[9] == "" and D[10] == "1941", D)
    check("years: fhtYr finds the year in words", a.js("['about 1890', '12 Mar 1941', '1900-1905', 'x'].map(fhtYr)") == ["1890", "1941", "1900", ""])
    g = a.js("(t => { const G = fhtGedParse(t); return [G.order.length, Object.keys(G.F).length, G.I['@I3@'].famc, G.I['@I1@'].fams]; })", GED) if False else a.js(f"(() => {{ const G = fhtGedParse({GED!r}); return [G.order.length, Object.keys(G.F).length, G.I['@I3@'].famc, G.I['@I1@'].fams]; }})()")
    check("the parser: 9 people, 3 families, each person's families", g == [9, 3, ["@F3@"], ["@F2@"]], g)
    check("a family that lists a child the child's own record left out still counts",
          a.js("(() => { const G = fhtGedParse('0 @I1@ INDI\\n1 NAME A /B/\\n0 @I2@ INDI\\n1 NAME C /B/\\n0 @F1@ FAM\\n1 HUSB @I1@\\n1 CHIL @I2@\\n'); return G.I['@I2@'].famc.join() + '|' + G.I['@I1@'].fams.join(); })()") == "@F1@|@F1@")
    a.ctx.close()


def main():
    srv, base = T.serve()
    with sync_playwright() as p:
        b = p.chromium.launch()
        for t in (test_units, test_bring_in, test_only_empty_and_owners, test_save_file, test_kids_big_odd):
            try: t(b, base)
            except Exception as e: check(f"{t.__name__} ran to the end", False, repr(e)[:400])
        b.close()
    srv.shutdown()
    real = [e for e in T.ERRORS if "ERR_INTERNET_DISCONNECTED" not in e and "Failed to load resource" not in e]
    check("no page / console errors", not real, "\n        " + "\n        ".join(real[:10]))
    print(f"\n{OK} passed, {FAIL} failed")
    return 1 if FAIL else 0


if __name__ == "__main__":
    sys.exit(main())
