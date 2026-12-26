# make_theme_css.py
# Location: C:\MarvelApps\dayhub\tools\make_theme_css.py
# 12/25 (Scott: "All apps must have light and dark mode ability"). Every Hub was built in ONE look: 10 dark, 10 light. This tool writes
# each Hub's OTHER look from its own colors, so the design stays the Hub's own: backgrounds flip (white -> deep, deep -> light), text flips
# to stay readable, lines follow the backgrounds, and brand colors (buttons, badges, photos) stay as they are. The switch lives in
# features.js (hub.theme): Normal (the Hub's own look) / Light / Dark / Match my phone. The page carries html[data-theme] (what shows) and
# html[data-native] (the Hub's own look); a block here is only used when they differ.
#
# For every style file it appends ONE block between the markers below, re-made each run (never edit inside it):
#   /* === THEME: made by tools/make_theme_css.py - do not edit by hand === */ ... /* === END THEME === */
# Each rule that sets a color gets a twin under html[data-theme="X"][data-native="Y"], with every color property of that rule (changed or
# not), so the original order of who-wins stays the same. Hand fixes go AFTER the block, under /* === THEME FIXES (by hand) === */.
# Run: python -I -X utf8 tools/make_theme_css.py          (writes)        --check  (counts only, writes nothing)
import re, sys, os, math

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# the Hub's own look for each style file (styles.css is the shared base: dark)
DARK_NATIVE = ["styles.css", "daytiles.css", "cruisetiles.css", "triptiles.css", "dontmiss.css", "hometiles.css", "autotiles.css",
               "moneytiles.css", "healthtiles.css", "jobtiles.css", "jobmatch.css", "collectiontiles.css"]
LIGHT_NATIVE = ["seniortiles.css", "granttiles.css", "legacytiles.css", "tooltiles.css", "savingstiles.css", "emergencytiles.css",
                "repairtiles.css", "family.css", "pettiles.css", "cookingtiles.css"]
# the 12 Hubs built and waiting on their prices (12/26, each on its own branch): their file is made when it is merged; until then it is skipped
DARK_NATIVE += ["knowledgetiles.css", "shifttiles.css"]
LIGHT_NATIVE += ["caretiles.css", "contractortiles.css", "faithtiles.css", "insurancetiles.css", "lifeadmintiles.css", "movingtiles.css",
                 "paychecktiles.css", "realestatetiles.css", "refundtiles.css", "womenstiles.css"]
# parts that sit on a photo or a picture: they keep the Hub's own colors in both looks (the checker found these)
# 12/26: the morning brief (a fixed dawn screen) and Health Hub's photo header line read the same in both looks
KEEP = {"styles.css": [".hero", "#hero", ".brief", ".stm-setbtn"], "daytiles.css": [".dt-art", "#hero", '#qa:has(textarea[name="dump"])', ".dt-moment"], "healthtiles.css": [".hw-top"],
        # 12/26: Cruise / Trip Hub's photo header sits on the day photo OR the navy Night look - one fixed word color can't fit both
        "cruisetiles.css": [".ct-hero"], "triptiles.css": [".tt-hero"],
        # 12/26: words on a photo header keep their own look in both (Job Hub's photo + top bar, Collection Hub's home header, Auto Hub's art)
        "jobtiles.css": [".jh-bleed", ".jh-top"], "collectiontiles.css": [".cl-home"], "autotiles.css": [".at-firstart", ".at-hero"]}
# DEEP keep zones: every rule of the Hub's file also gets a copy with its OWN colors scoped inside the zone, so everything in the header
# reads as designed, not only the rules that name the zone (kept to these Hubs' own files: styles.css is loaded by every Hub)
DEEP_KEEP = {"jobtiles.css", "collectiontiles.css", "autotiles.css"}
# a keep zone that sits on the PAGE's background (not its own photo) gets the Hub's own dark background back in the made look
KEEP_BG = {"collectiontiles.css": {"body.clapp .card.cl-home": "background: radial-gradient(120% 60% at 50% 0%, #0f2a66 0%, #040b1f 55%, #02071a 100%); border-radius: 0 0 22px 22px;"}}
# Hubs that came with their OWN designed dark look (and a "Dark screen" switch): no made colors; the switch turns theirs on (themeIsDark)
OWN_DARK = {"seniortiles.css": "sndark", "granttiles.css": "ghdark", "emergencytiles.css": "emdark",
            # 12/26 (2.40): Trip Hub's Day look is light and its Night look (body.ttn) is its dark - the switch picks between them (triptiles.js)
            "triptiles.css": "ttn",
            "cruisetiles.css": "ctn",   # 12/26 (2.40) the same for Cruise Hub: Day look light, Night look (body.ctn) dark
            # waiting Hubs with their own designed dark: their xxLook() must ask themeIsDark(set.dark) when merged (as senior.js does)
            "faithtiles.css": "fhdark", "insurancetiles.css": "ihdark", "lifeadmintiles.css": "ladark", "paychecktiles.css": "pydark",
            "realestatetiles.css": "rehdark", "womenstiles.css": "whdark"}
VARS = {}                                                  # --name -> (rgb, a) for vars that are one plain color, from every file
START = "/* === THEME: made by tools/make_theme_css.py - do not edit by hand === */"
END = "/* === END THEME === */"

# ------------------------------------------------------------------ color math (sRGB <-> OKLab / OKLCH)
def _lin(c): c /= 255; return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
def _gam(c): c = max(0.0, min(1.0, c)); return 255 * (12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055)
def to_oklch(r, g, b):
    r, g, b = _lin(r), _lin(g), _lin(b)
    l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b
    m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b
    s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b
    l, m, s = l ** (1 / 3), m ** (1 / 3), s ** (1 / 3)
    L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s
    A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
    B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    return L, math.hypot(A, B), math.atan2(B, A)
def from_oklch(L, C, h):
    for _ in range(30):                                   # shrink chroma until the color fits in sRGB
        A, B = C * math.cos(h), C * math.sin(h)
        l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3
        m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3
        s = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3
        r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s
        g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s
        b = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s
        if all(-0.001 <= x <= 1.001 for x in (r, g, b)) or C < 1e-4: break
        C *= 0.9
    return tuple(int(round(_gam(x))) for x in (r, g, b))

# ------------------------------------------------------------------ the mapping
def is_accent(L, C): return C > 0.08 and 0.3 <= L <= 0.85
def map_color(rgb, a, kind, to):
    """kind: bg | text | line. to: dark | light. Returns (rgb, a, changed)."""
    L, C, h = to_oklch(*rgb)
    if to == "dark":
        if kind == "bg":
            if a <= 0.2 and L < 0.25: return (255, 255, 255), a, True              # a faint dark shade on a light page -> a faint light one
            if a < 1 and L < 0.25: return rgb, a, False                             # a dark veil over a picture stays dark
            if is_accent(L, C) or L < 0.6: return rgb, a, False
            L2, C2 = 0.23 + (1 - L) * 0.35, min(C, 0.05) * 0.8
        elif kind == "line":
            if a <= 0.3 and L < 0.25: return (255, 255, 255), a, True
            if is_accent(L, C): return rgb, a, False
            if L >= 0.6: L2, C2 = 0.38 + (1 - L) * 0.25, min(C, 0.05)
            elif L < 0.35: L2, C2 = 0.62, min(C, 0.05)
            else: return rgb, a, False
        else:                                                                       # text
            if L > 0.68: return rgb, a, False
            L2, C2 = 0.95 - L * 0.32, C * 0.9
    else:                                                                           # to light
        if kind == "bg":
            if a <= 0.25 and L > 0.75: return (0, 0, 0), min(1.0, a * 1.2), True  # a faint light shade on a dark page -> a faint dark one
            if is_accent(L, C) or L > 0.5: return rgb, a, False
            L2, C2 = 0.985 - L * 0.3, min(C, 0.06)
        elif kind == "line":
            if a <= 0.35 and L > 0.75: return (0, 0, 0), min(1.0, a * 1.4), True
            if is_accent(L, C): return rgb, a, False
            if L <= 0.5: L2, C2 = 0.86 - L * 0.15, min(C, 0.05)
            else: return rgb, a, False
        else:
            if L < 0.5: return rgb, a, False
            L2, C2 = 0.18 + (1 - L) * 0.45, min(C * 1.1, 0.2)
    return from_oklch(L2, C2, h), a, True

# ------------------------------------------------------------------ color literals
NAMED = {"white": (255, 255, 255), "black": (0, 0, 0)}
COLOR_RE = re.compile(r"#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{4}\b|#[0-9a-fA-F]{3}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|\b(?:white|black)\b")
def parse(tok):
    t = tok.lower()
    if t in NAMED: return NAMED[t], 1.0
    if t.startswith("#"):
        hx = t[1:]
        if len(hx) in (3, 4): hx = "".join(c * 2 for c in hx)
        r, g, b = (int(hx[i:i + 2], 16) for i in (0, 2, 4)); a = int(hx[6:8], 16) / 255 if len(hx) == 8 else 1.0
        return (r, g, b), a
    nums = re.findall(r"-?[\d.]+%?", t)
    if t.startswith("rgb"):
        if len(nums) < 3: return None
        def ch(x): return float(x[:-1]) * 2.55 if x.endswith("%") else float(x)
        a = 1.0
        if len(nums) > 3: a = float(nums[3][:-1]) / 100 if nums[3].endswith("%") else float(nums[3])
        return tuple(int(round(max(0, min(255, ch(x))))) for x in nums[:3]), a
    if t.startswith("hsl"):
        if len(nums) < 3: return None
        h, s, l = float(nums[0].rstrip("%")), float(nums[1].rstrip("%")) / 100, float(nums[2].rstrip("%")) / 100
        a = 1.0
        if len(nums) > 3: a = float(nums[3][:-1]) / 100 if nums[3].endswith("%") else float(nums[3])
        c = (1 - abs(2 * l - 1)) * s; x = c * (1 - abs((h / 60) % 2 - 1)); m = l - c / 2
        r, g, b = [(c, x, 0), (x, c, 0), (0, c, x), (0, x, c), (x, 0, c), (c, 0, x)][int(h // 60) % 6]
        return (int(round((r + m) * 255)), int(round((g + m) * 255)), int(round((b + m) * 255))), a
    return None
def fmt(rgb, a):
    if a >= 0.999: return "#%02x%02x%02x" % rgb
    return "rgba(%d, %d, %d, %s)" % (rgb + (("%.3f" % a).rstrip("0").rstrip("."),))

def flips_var(val, to):
    """True when the value uses a page color variable (--cl-bg, --pt-cream...) that the made look turns light / dark."""
    for n in re.findall(r"var\(\s*(--[\w-]+)", val):
        if n in VARS:
            rgb, a = VARS[n]; L, C = to_oklch(*rgb)[:2]
            if C < 0.06 and ((to == "light" and L < 0.3) or (to == "dark" and L > 0.85)): return True
    return False
def map_value(val, kind, to):
    """Change every color in a value except inside url(...). Returns (new value, any changed, any kept-accent)."""
    # 12/26: a page gradient whose middle is a page color variable flips that middle, so its deep navy ends must flip with it
    # (Collection Hub's light look ran navy - light - navy down the page): every dark stop of it is drawn as a light tint of itself
    page = kind == "bg" and "gradient(" in val and flips_var(val, to)
    if page:
        def psub(m):
            pr = parse(m.group(0))
            if not pr or pr[1] <= 0.5: return m.group(0)
            L, C, h = to_oklch(*pr[0])
            if to == "light" and L < 0.45: return fmt(from_oklch(0.985 - L * 0.3, min(C, 0.06), h), pr[1])
            if to == "dark" and L > 0.8: return fmt(from_oklch(0.23 + (1 - L) * 0.35, min(C, 0.05) * 0.8, h), pr[1])
            return m.group(0)
        parts = re.split(r"(url\([^)]*\))", val)
        out = "".join(p if p.startswith("url(") else COLOR_RE.sub(psub, p) for p in parts)
        return out, out != val, out == val
    if kind == "bg" and "gradient(" in val:                 # a gradient with a brand color in it stays whole (no half-flipped stripes)
        for m in COLOR_RE.finditer(val):
            pr = parse(m.group(0))
            if pr and pr[1] > 0.5 and is_accent(*to_oklch(*pr[0])[:2]): return val, False, True
    parts = re.split(r"(url\([^)]*\))", val)
    changed = kept = False
    for i, p in enumerate(parts):
        if p.startswith("url("): continue
        def sub(m):
            nonlocal changed, kept
            pr = parse(m.group(0))
            if not pr: return m.group(0)
            rgb, a = pr
            if a == 0: return m.group(0)
            out, a2, ch = map_color(rgb, a, kind, to)
            if ch: changed = True; return fmt(out, a2)
            kept = True; return m.group(0)
        parts[i] = COLOR_RE.sub(sub, p)
    return "".join(parts), changed, kept

# ------------------------------------------------------------------ which properties
TEXT_P = {"color", "caret-color", "-webkit-text-fill-color", "text-decoration-color", "fill", "stroke", "accent-color", "-webkit-text-stroke-color"}
BG_P = {"background", "background-color", "background-image"}
LINE_P = {"border", "border-color", "border-top", "border-right", "border-bottom", "border-left", "border-top-color", "border-right-color",
          "border-bottom-color", "border-left-color", "border-block", "border-inline", "border-block-color", "border-inline-color",
          "border-block-start", "border-block-end", "border-inline-start", "border-inline-end", "outline", "outline-color",
          "column-rule", "column-rule-color"}
VAR_BG = re.compile(r"bg|back|card|paper|surface|panel|sheet|page|base|cream|tile|chip|well|field|input|solid|glass|frost|bar|wash|fill|soft-bg|shade|tint", re.I)
VAR_TEXT = re.compile(r"ink|text|fg|title|head|muted|mute|dim|sub|label|copy|word|dark-ink|navy", re.I)
VAR_LINE = re.compile(r"line|border|edge|rule|divider|stroke|ring|hair|sep", re.I)
def kind_of(prop, val):
    p = prop.lower()
    if p in TEXT_P: return "text"
    if p in BG_P: return "bg"
    if p in LINE_P: return "line"
    if p.startswith("--"):
        if VAR_LINE.search(p): return "line"
        if VAR_TEXT.search(p): return "text"
        if VAR_BG.search(p): return "bg"
        return "var"                                       # an accent / brand color: kept unless it is clearly a page color
    return None

# ------------------------------------------------------------------ a small CSS reader
def strip_comments(s): return re.sub(r"/\*.*?\*/", "", s, flags=re.S)
def split_top(s, sep):
    out, depth, cur, q = [], 0, [], None
    for ch in s:
        if q:
            cur.append(ch)
            if ch == q: q = None
            continue
        if ch in "\"'": q = ch
        elif ch in "([": depth += 1
        elif ch in ")]": depth -= 1
        if ch == sep and depth == 0: out.append("".join(cur)); cur = []
        else: cur.append(ch)
    out.append("".join(cur)); return out
def blocks(s):
    """Yield (prelude, body) for each top-level item; body None for ';' statements."""
    i, n = 0, len(s)
    while i < n:
        j, q, depth = i, None, 0
        while j < n:
            ch = s[j]
            if q:
                if ch == q: q = None
            elif ch in "\"'": q = ch
            elif ch == "(": depth += 1
            elif ch == ")": depth -= 1
            elif depth == 0 and ch in "{;": break
            j += 1
        if j >= n: break
        pre = s[i:j].strip()
        if s[j] == ";": yield pre, None; i = j + 1; continue
        k, d, q = j + 1, 1, None
        while k < n and d:
            ch = s[k]
            if q:
                if ch == q: q = None
            elif ch in "\"'": q = ch
            elif ch == "{": d += 1
            elif ch == "}": d -= 1
            k += 1
        yield pre, s[j + 1:k - 1]; i = k

def scope_sel(sel, scope_attrs):
    out = []
    for s in split_top(sel, ","):
        s = s.strip()
        if not s: continue
        if s.startswith(":root"): out.append("html" + scope_attrs + s[5:])
        elif re.match(r"html(?![\w-])", s): out.append("html" + scope_attrs + s[4:])
        else: out.append("html" + scope_attrs + " " + s)
    return ", ".join(out)

def zone_sel(sel, scope_attrs, zone):
    """sel, but only inside zone: 'body.x .a b' -> 'html[..] body.x <zone> .a b'; a part that is only html / body / :root is left out."""
    out = []
    for s in split_top(sel, ","):
        s = s.strip()
        s = re.sub(r"^(:root|html)(?![\w-])\S*\s*", "", s)
        m = re.match(r"(body(?![\w-])[^\s>+~]*)\s*(?:>\s*)?(.*)$", s)
        head, rest = (m.group(1) + " ", m.group(2)) if m else ("", s)
        if not rest.strip(): continue
        out.append(f"html{scope_attrs} {head}{zone} {rest}")
    return ", ".join(out)
def in_zone(pre, zones):
    return any(re.search(re.escape(z) + r"(?![\w-])", pre) for z in zones)
def theme_rules(css, to, native, stats, zones=(), deep=False):
    attrs = '[data-theme="%s"][data-native="%s"]' % (to, native)
    out = []
    for pre, body in blocks(css):
        if body is None: continue
        if pre.startswith("@"):
            at = pre.split()[0].lower()
            if at in ("@media", "@supports"):
                inner = theme_rules(body, to, native, stats, zones, deep)
                if inner: out.append(pre + " {\n" + "\n".join(inner) + "\n}")
            continue                                          # @keyframes, @font-face, @page: left alone
        keep = bool(zones and in_zone(pre, zones))           # a keep zone: its twin carries its own colors, unchanged
        decls = []
        for d in split_top(body, ";"):
            if ":" not in d: continue
            prop, val = d.split(":", 1); prop, val = prop.strip(), val.strip()
            k = kind_of(prop, val)
            if k: decls.append([prop, val, k])
        if not decls: continue
        has_img = any(k == "bg" and "url(" in v for p, v, k in decls)
        # white words with a dark shadow are words on a photo (the greeting on the sky): they keep their color in both looks
        for d in split_top(body, ";"):
            if ":" in d and d.split(":", 1)[0].strip().lower() == "text-shadow":
                sh = [parse(m.group(0)) for m in COLOR_RE.finditer(d.split(":", 1)[1])]
                if any(x and to_oklch(*x[0])[0] < 0.3 and x[1] >= 0.25 for x in sh): has_img = True
        new, any_change, accent_bg = [], False, False
        for p, v, k in decls:
            if k in ("bg", "line"):
                v2, ch, kept = map_value(v, k, to)
                if k == "bg" and kept and not ch: accent_bg = True
            elif k == "var":
                pr = [parse(m.group(0)) for m in COLOR_RE.finditer(v)]
                pr = [x for x in pr if x]
                if pr:
                    L, Cv = to_oklch(*pr[0][0])[:2]
                    vk = None if Cv >= 0.06 else "bg" if (to == "light" and L < 0.3) or (to == "dark" and L > 0.85) else "text" if (to == "light" and L > 0.85) or (to == "dark" and L < 0.3) else None
                    v2, ch, _ = map_value(v, vk, to) if vk else (v, False, False)
                else: v2, ch = v, False
            else: v2, ch = v, False
            new.append([p, v2, k, ch]); any_change = any_change or ch
        for row in new:                                     # text on a kept brand color or on a picture stays as it is
            if row[2] == "text":
                if accent_bg or has_img: continue
                v2, ch, _ = map_value(row[1], "text", to)
                m = re.fullmatch(r"var\(\s*(--[\w-]+)\s*(?:,[^)]*)?\)(\s*!important)?", row[1].strip())
                if not ch and m and m.group(1) in VARS:      # a brand color used for words
                    rgb, a = VARS[m.group(1)]; L = to_oklch(*rgb)[0]
                    if (to == "dark" and L < 0.62) or (to == "light" and L > 0.62):
                        out_rgb, a2, c2 = map_color(rgb, a, "text", to)
                        if c2: v2, ch = fmt(out_rgb, a2) + (m.group(2) or ""), True
                row[1] = v2; row[3] = ch; any_change = any_change or ch
        if keep: new = [[p, v, k, False] for p, v, k in decls]; any_change = False
        # EVERY colored rule gets a twin, changed or not: the twins all carry the same two extra attributes, so which rule wins stays
        # exactly as in the Hub's own look (12/26: without the unchanged twins, the engine's made rules beat Cruise Hub's own blue Pro box)
        if any_change: stats["rules"] += 1; stats["colors"] += sum(1 for r in new if r[3])
        stats["twins"] = stats.get("twins", 0) + 1
        # a twin's "background" shorthand resets background-clip, -size, -position... so the longhands the original rule sets AFTER its
        # shorthand come along (12/26: gradient words - "background: gradient; background-clip: text" - turned into solid gold boxes)
        if any(r[0].lower() == "background" for r in new):
            all_d = [(d.split(":", 1)[0].strip(), d.split(":", 1)[1].strip()) for d in split_top(body, ";") if ":" in d]
            last = max(i for i, (pp, _) in enumerate(all_d) if pp.lower() == "background")
            have = {r[0].lower() for r in new}
            for pp, vv in all_d[last + 1:]:
                if re.fullmatch(r"(-webkit-)?background-(clip|origin|size|position(-x|-y)?|repeat|attachment|blend-mode)", pp.lower()) and pp.lower() not in have:
                    new.append([pp, vv, None, False])
        # gradient words (background-clip: text) keep their gradient; in the made LIGHT look they are drawn at half brightness, so gold or
        # silver words stay gold or silver but read on a light page (12/26: Job / Collection Hub titles, Auto Hub's logo were 1.2-1.9 to 1)
        if to == "light" and not keep and re.search(r"background-clip\s*:\s*text", body):
            fl = next((d.split(":", 1)[1].strip() for d in split_top(body, ";") if ":" in d and d.split(":", 1)[0].strip().lower() == "filter"), "")
            fl = "" if fl.lower() == "none" else fl
            new.append(["filter", (fl + " " if fl else "") + "brightness(.5) saturate(1.2)", None, True]); any_change = True
        out.append(scope_sel(pre, attrs) + " { " + " ".join(f"{p}: {v};" for p, v, k, ch in new) + " }")
        if deep and not keep:                                # the same rule with its own colors, inside each deep keep zone
            own = [[p, v] for p, v, k in decls] + [[r[0], r[1]] for r in new if r[2] is None and r[0] != "filter"]
            if any(r[0] == "filter" for r in new):
                fl = next((d.split(":", 1)[1].strip() for d in split_top(body, ";") if ":" in d and d.split(":", 1)[0].strip().lower() == "filter"), "none")
                own.append(["filter", fl])
            for z in zones:
                zs = zone_sel(pre, attrs, z)
                if zs: out.append(zs + " { " + " ".join(f"{p}: {v};" for p, v in own) + " }")
    return out

def load_vars():
    for f in [x for x in DARK_NATIVE + LIGHT_NATIVE if os.path.exists(os.path.join(HERE, x))]:
        css = strip_comments(open(os.path.join(HERE, f), encoding="utf-8").read().split(START)[0])
        for m in re.finditer(r"(--[\w-]+)\s*:\s*([^;{}]+)", css):
            v = m.group(2).strip()
            if COLOR_RE.fullmatch(v) and m.group(1) not in VARS:
                pr = parse(v)
                if pr: VARS[m.group(1)] = pr
def zone_restore(css, to, native, zones):
    """The Hub's own :root colors set back on each keep zone, so everything inside it reads as before."""
    if not zones: return []
    # the Hub's own colors: :root, and the Hub's body rule (Job / Collection Hub set theirs on body.jhapp / body.clapp)
    bodies = [m.group(1) for m in re.finditer(r"(?:^|\})\s*(?::root|body\.[\w-]+)\s*\{([^}]*)\}", css)]
    if not bodies: return []
    keep = [d.strip() for b in bodies for d in b.split(";") if d.strip().startswith("--") and COLOR_RE.search(d)]
    attrs = '[data-theme="%s"][data-native="%s"]' % (to, native)
    return [", ".join(f"html{attrs} {z}" for z in zones) + " { " + " ".join(k + ";" for k in keep) + " color: var(--text); }"]
def run(write):
    load_vars()
    tot = 0
    for fname, native, to in [(f, "dark", "light") for f in DARK_NATIVE] + [(f, "light", "dark") for f in LIGHT_NATIVE]:
        p = os.path.join(HERE, fname)
        if not os.path.exists(p): print(f"{fname:22} not here yet (a waiting Hub's branch): made when it is merged"); continue
        src = open(p, encoding="utf-8").read()
        head = src.split(START)[0].rstrip("\n")
        tail = src.split(END, 1)[1] if START in src and END in src else ""
        stats = {"rules": 0, "colors": 0}
        zones = KEEP.get(fname, [])
        if fname in OWN_DARK:
            block = f"\n\n{START}\n/* {fname}: this Hub has its own designed dark look, html[data-{OWN_DARK[fname]}]. The Light or dark switch turns it on (features.js themeIsDark); nothing is made here. */\n{END}"
            out = head + block + (tail if tail.strip() else "\n")
            print(f"{fname:22} {native:5} -> {to:5}  its own designed dark look")
            if write: open(p, "w", encoding="utf-8", newline="\n").write(out)
            continue
        attrs = '[data-theme="%s"][data-native="%s"]' % (to, native)
        rules = theme_rules(strip_comments(head), to, native, stats, zones, fname in DEEP_KEEP) + zone_restore(strip_comments(head), to, native, zones) \
            + [f"html{attrs} {sel} {{ {decl} }}" for sel, decl in KEEP_BG.get(fname, {}).items()]
        block = f"\n\n{START}\n/* {fname}: the Hub's own look is {native}; this is its {to} look (html[data-theme=\"{to}\"][data-native=\"{native}\"]). */\n" + "\n".join(rules) + f"\n{END}"
        out = head + block + (tail if tail.strip() else "\n")
        tot += stats["rules"]
        print(f"{fname:22} {native:5} -> {to:5}  {stats['rules']:4} rules changed  {stats['colors']:4} colors  ({stats.get('twins', 0)} twins)")
        if write: open(p, "w", encoding="utf-8", newline="\n").write(out)
    print("total rules", tot, "(written)" if write else "(check only)")

def unlisted():
    """A style file nobody gave a look to (a new Hub's): it would get no light/dark look. check_apps.py refuses that Hub until it is listed."""
    return sorted(f for f in os.listdir(HERE) if f.endswith(".css") and f not in DARK_NATIVE + LIGHT_NATIVE)

if __name__ == "__main__":
    run("--check" not in sys.argv)
    nl = unlisted()
    if nl:
        print("NOT LISTED (add each to DARK_NATIVE or LIGHT_NATIVE above, and a light Hub to THEME_LIGHT_HUBS in features.js):", ", ".join(nl))
        sys.exit(2)
