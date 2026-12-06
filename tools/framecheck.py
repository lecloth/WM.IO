"""The frame check (4 Dec, technical run piece 1): proves a refactor changed nothing on screen. Shoots every named stop of
the whole site (window.__p1.stops + what window.__t2stops() adds: pages 4-8) at 384x734 @2.8125 (mobile, touch),
2160x1147 @1.333 and 1440x900 @1, light and dark, each batch opening with one settled frame of the gate (the arrival
done, its beacon paused); the reduced-motion page at 384x734 and 1440x900 (its stops + the hall's stills: the hallway,
beat 1's face, beat 2's room, beat 3's one lock, beat 4's X-ray / matte / brass, beat 5's shut lock); and a dense pass
(one frame every 0.25 screens from OPEN to page 4's first stop) at 384x734 and 2160x1147, light. Beside each frame: its
stop, scrollY and the state the site exposes to the probes (beat1probe.py's fields + pages 4 and 5).
  python -I tools/framecheck.py baseline                      -> tools/shots/framecheck/<commit>/ (frames, sha256.txt, run.json)
  python -I tools/framecheck.py compare --base tools/shots/framecheck/6b3f092
                                                              -> tools/shots/framecheck/runs/<commit>-<time>/ + report.txt
  python -I tools/framecheck.py compare --base DIR --run DIR  (compare two finished runs, shoot nothing)
  python -I tools/framecheck.py baseline --only 384_light --names F1,T06 --out DIR --hold "**/fonts/dm-mono-500.woff2"
      (quick mode: hold a file back until the page-side --release signal, default page 1 and the trips page built)
  python -I tools/framecheck.py compare --base DIR --run DIR --exact   (the old strict verdict: exact pixels + allowances)
  python -I tools/framecheck.py compare --base DIR --run DIR --only 384_light --names P08
      (compare a quick-mode run: only the named stops, matched by stop name, each must be in both; the report says so)
  The verdict (5 Dec, "visible differences only"): a frame fails when its BLUR SCORE is above 11. The blur score: both
  frames masked as below, the signed difference per colour channel, its 7 x 7 device-pixel mean (zero outside the picture,
  every window divided by 49), the largest absolute value over all pixels and the three channels (0-255). A changed glyph
  or shape keeps its weight; one browser launch drawing WebGL / canvas edges a little differently from another (single
  edge pixels, a faint shadow) averages away. Calibrated on four full runs (4,722 frame pairs, tools/shots/calib/tol/):
  every pair that must pass scored <= 6.92 (384_light B4X, the X-ray lock's edge pixels), every real change >= 17.20
  (384_light T06, the booking picture in the fallback font): about 1.6x margin each side of 11. Why not exact pixels:
  the same page state, re-shot in a fresh browser, differs by up to 23,000 pixels / 101 levels in the WebGL scenes
  (tools/shots/calib/tol/D_vs_C_exact_report.txt); named allowances per frame do not scale.
  The masking (settle test and compare alike): the outermost device row at the top and the bottom is ignored (blanked in
  both frames), and so are the masks below (both frames' masks, in both frames).
  The exact numbers stay in every report as information (each frame: identical, noise, allowed or differs): a pixel whose
  largest channel difference is 1 level is noise (the settle test: three consecutive screenshots pairwise noise-only); a
  difference above noise inside a named allowance in tools/framecheck_allow.json (tracked: batch, frame, rectangle, most
  pixels, largest level, reason) is "allowed". With --exact these decide the verdict as before (4 Dec): a frame fails when
  it differs above noise outside an allowance. The report states the rule and threshold, shows a frame's blur score when
  it is above half the threshold (5.5), and lists the passing ones again at the end as near misses.
  exit codes: baseline 0 ok, 2 a batch died twice, 1 health failed; compare 1 if any frame fails the verdict (blur score
  above 11; --exact: differs above noise outside an allowance), a frame or batch is missing or a different size, or health
  failed in base or run. Health (health()): no unsettled frame, no console/page error (warnings only reported), the clock
  proof ok in every stops batch, the site's sha256 list unchanged during the run
  --only 384_light,1440_rm  (some batches only; batches: 384_light 384_dark 2160_light 2160_dark 1440_light 1440_dark
                             384_rm 1440_rm 384_dense 2160_dense)
Repeatable frames, from the test side only (nothing in the site changes):
- the clock starts at a fixed instant (2026-12-04 09:00 UTC) on each page load and then runs at real speed (GSAP and
  ScrollTrigger read Date.now: a frozen clock would freeze them); time zone Europe/London, locale en-GB. Each normal batch
  proves it runs: Date.now advances with real time and the verb drum's GSAP detent (0.42 s) is caught mid-turn and seats.
- Math.random is a seeded generator, reseeded at every createImageData call (only dive.js's grain for the frosted iPhone
  back calls it), so the grain is the same however many Math.random calls three.js made before it.
- every infinite CSS animation (the beacons) is paused at a fixed time before each shot; the mouse never moves (no cursor
  cross, no pointer-following phone); a frame is taken only after loads finish (the real phones, the network idle), the
  scene is settled (page 1's chase, GSAP and CSS animations) and three consecutive screenshots are pairwise noise-only.
- masks (listed in every report): the spec sheet's "ready in" and fps values (measured live), its page weight and files
  loaded (6 Dec: they change with the bundle's files, so a split of the code changes them legitimately; the report prints
  both values for the base and the run) and the slip number's hh:mm (the clock runs) - each the text's own box, never any
  part of the hallway's or the security page's WebGL picture.
One browser at a time (BrowserLock, its file touched while a batch runs), a fresh browser per batch."""
import argparse, asyncio, datetime, hashlib, io, json, math, os, shutil, subprocess, sys, time
from pathlib import Path
TOOLS = Path(__file__).resolve().parent; ROOT = TOOLS.parent
sys.path.insert(0, str(TOOLS))
from browserlock import BrowserLock, LOCK
sys.stdout.reconfigure(encoding="utf-8", errors="replace")

URL = "http://127.0.0.1:8109/?first"
SHOTS = TOOLS / "shots" / "framecheck"
SIZES = {"384": (384, 734, 2.8125, True), "2160": (2160, 1147, 1.333, False), "1440": (1440, 900, 1.0, False)}
BATCHES = {   # name: (size, theme, kind)
    "384_light": ("384", "light", "stops"), "384_dark": ("384", "dark", "stops"),
    "2160_light": ("2160", "light", "stops"), "2160_dark": ("2160", "dark", "stops"),
    "1440_light": ("1440", "light", "stops"), "1440_dark": ("1440", "dark", "stops"),
    "384_rm": ("384", "light", "reduced"), "1440_rm": ("1440", "light", "reduced"),
    "384_dense": ("384", "light", "dense"), "2160_dense": ("2160", "light", "dense"),
}
# ANGLE on Vulkan, not D3D11 (4 Dec, calibration on the desktop's RTX 4080 SUPER): through D3D11 the site's 4x MSAA gives
# different edge pixels for identical draws (the same frame re-rendered 12 times in one task: 12 different buffers, up to
# 33 levels on a few edge pixels); through Vulkan the same MSAA renders byte-identical every time. The site's own context
# attributes (antialias included) are untouched. Tried and dropped: --disable-gpu-rasterization (frames stop settling at
# 2160), --disable-accelerated-2d-canvas (the verb drum at 384 cycles through three states and never settles),
# --gpu-rasterization-msaa-sample-count=0 (no change).
ARGS = ["--use-gl=angle", "--use-angle=vulkan", "--enable-gpu-rasterization", "--ignore-gpu-blocklist"]
SETTLE_GAP, SETTLE_LIMIT = 250, 20000
HOLD = None    # --hold PATTERN [--release JS] (quick mode only): (pattern, signal); requests matching the URL pattern are held
               # until the page-side signal is true (polled; never a timer), then let through. None: normal runs, untouched
RELEASE_DEFAULT = "() => !!(window.__p1 && window.__p1.diveApi && window.__p5)"   # page 1 and the trips page built
NAMES = None   # --names: shoot only these stops (a quick look while working on the tool; never for a baseline)   # ms between the two screenshots that must match; give up (and say so) after this

# ---------- the test side's own clock and random numbers (init scripts: they run before any page script) ----------
CLOCK_JS = r"""(() => {
  const RD = Date, T0 = RD.UTC(2026, 11, 4, 9, 0, 0), p0 = performance.now();
  const now = () => T0 + (performance.now() - p0);   // a fixed start on each page load, then real speed
  function D(...a) { if (!new.target) return new RD(now()).toString(); return a.length ? new RD(...a) : new RD(now()); }
  D.prototype = RD.prototype; D.now = now; D.UTC = RD.UTC; D.parse = RD.parse;
  window.Date = D; window.__fcClock = { T0 };
})();"""
RANDOM_JS = r"""(() => {
  let s = 0; const seed = (v) => { s = v >>> 0; };
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  seed(20261204); Math.random = rnd;
  // the grain (dive.js, the frosted iPhone back) fills a createImageData buffer with Math.random: reseed right there, so
  // it comes out the same however many Math.random calls happened before it
  const ci = CanvasRenderingContext2D.prototype.createImageData;
  CanvasRenderingContext2D.prototype.createImageData = function (...a) { seed(0x9E3779B9); window.__fcSeeded = (window.__fcSeeded || 0) + 1; return ci.apply(this, a); };
})();"""

STOPS_JS = "() => window.__t2stops().map((s) => ({ name: s.name, y: s.y }))"
GOTO_JS = r"""async (y) => {
  const e = window.__t2?.engine; y = Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight));
  if (e?.lenis) e.lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y);
  const raf = () => new Promise((r) => requestAnimationFrame(r));
  await raf(); await raf(); e?.ScrollTrigger?.update();
  const t0 = performance.now();
  const busy = () => {
    if (window.__p1?.settled && window.__p1.settled() === false) return true;
    if (window.__p4?.settled && window.__p4.settled() === false) return true;
    const a = document.getAnimations().filter((x) => x.playState === 'running' && (x.effect?.getComputedTiming?.().iterations ?? 1) !== Infinity);
    if (a.length) return true;
    const g = window.gsap?.globalTimeline?.getChildren?.(true, true, false) || [];
    return g.some((t) => t.isActive?.() && !(t.vars && t.vars.repeat === -1));
  };
  while (performance.now() - t0 < 4000) { await raf(); if (!busy()) break; }
  await raf(); await raf();
  return { y: scrollY, waited: Math.round(performance.now() - t0), busy: busy() };
}"""
# loads still in flight that would change the picture: the real phones (page 1's frame 5, page 5), the phones' cross-fade
LOADING_JS = r"""() => {
  const d = window.__p1?.diveApi; const ph = d?.phones ? d.phones() : null; const p5 = window.__p5?.phones ? window.__p5.phones() : null;
  const mix = window.__p1?.dive?.()?.phones?.mix;
  return { loading: ph === 'loading' || p5 === 'loading' || (ph === 'ready' && mix != null && mix > 0 && mix < 1), ph, p5, mix };
}"""
# every infinite CSS animation (the beacons' dots and rings) paused at one fixed time
PAUSE_JS = r"""() => { let n = 0; document.getAnimations().forEach((a) => { const t = a.effect?.getComputedTiming?.(); if (t && t.iterations === Infinity) { if (a.playState !== 'paused' || a.currentTime !== 600) { a.pause(); a.currentTime = 600; } n++; } }); return n; }"""
# the masks: each the text's own box (a Range), in CSS px, only where it is on screen
MASKS = [
    {"sel": "#page-08 .js-load", "tail": 0, "reason": "spec sheet: 'ready in' (the page's own load time, measured live)"},
    {"sel": "#page-08 .js-fps", "tail": 0, "reason": "spec sheet: fps now (measured live)"},
    {"sel": "#page-08 .js-weight", "tail": 0, "reason": "spec sheet: page weight, loaded so far (changes with the bundle's files)"},
    {"sel": "#page-08 .js-files", "tail": 0, "reason": "spec sheet: files loaded (changes with the bundle's files)"},
    {"sel": ".js-slip-no", "tail": 4, "reason": "the slip number's hh:mm (the test clock runs at real speed from a fixed start)"},
]
MASK_JS = r"""(specs) => { const out = [];
  specs.forEach((m) => document.querySelectorAll(m.sel).forEach((el) => {
    const tn = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.length); const r = document.createRange();
    if (tn && m.tail && tn.textContent.length >= m.tail) { r.setStart(tn, tn.textContent.length - m.tail); r.setEnd(tn, tn.textContent.length); } else r.selectNodeContents(el);
    const b = r.getBoundingClientRect(); if (!b.width || !b.height || b.bottom <= 0 || b.top >= innerHeight || b.right <= 0 || b.left >= innerWidth) return;
    out.push({ sel: m.sel, reason: m.reason, text: r.toString(), box: [b.left, b.top, b.right, b.bottom] });
  })); return out; }"""
INFO_JS = r"""() => { const o = { scrollY, phase: document.documentElement.dataset.phase, arrive: document.documentElement.dataset.arrive,
    dark: document.documentElement.classList.contains('dark') || document.documentElement.dataset.theme === 'dark', hallDark: document.documentElement.classList.contains('hall-dark'),
    xhairOn: !!document.querySelector('#xhair.is-on'), seeded: window.__fcSeeded || 0, clock: Date.now() - (window.__fcClock?.T0 || 0) };
  try { const d = window.__p1?.dive?.(); const api = window.__p1?.diveApi; const cam = api?.camera?.(); const p4 = document.querySelector('.p4s__stage');
    Object.assign(o, { P: window.__p1?.P?.(), q: d ? +d.q.toFixed(4) : null, beat1: d?.beat1 ?? null, beat2: d?.beat2 ?? null, beat3: d?.beat3 ?? null, beat5: d?.beat5 ?? null,
      locked: !!document.querySelector('.dive__locked.on'), fold: api?.foldNow ? api.foldNow() : null, head: d?.head ?? null, room: api?.room ? api.room() : null,
      xray: d ? +d.xray.toFixed(3) : null, phones: api?.phones ? api.phones() : null, mix: d?.phones?.mix ?? null,
      lens: cam ? { near: +cam.near.toFixed(4), far: +cam.far.toFixed(1), fov: +cam.fov.toFixed(2) } : null,
      page4On: !!(p4 && p4.classList.contains('is-on')), lockState: api?.door ? api.door().lockState : null }); } catch (e) { o.p1err = String(e).slice(0, 200); }
  try { o.p4S = window.__p4 ? +window.__p4.S().toFixed(4) : null; o.p5S = window.__p5 ? +window.__p5.S().toFixed(4) : null; o.p5phones = window.__p5?.phones?.() ?? null; } catch (e) {}
  o.sheet = document.querySelector('.tb__sheet')?.textContent ?? null; return o; }"""
# reduced motion: the hall's stills, each framed with its picture's top where its scroll-driven fade has not begun
SPEC_VALUES = {"#page-08 .js-weight": "page weight", "#page-08 .js-files": "files loaded"}   # masked, printed base and run
RM_STILLS = [("RM_HALL", ".p1-hall__still img", 0), ("RM_LOCK", ".p1-hall__lock img", 0), ("RM_ROOM", ".p1-hall__room img", 0),
             ("RM_ONE", ".p1-hall__one img", 0), ("RM_B4X", ".p1-hall__look img", 0), ("RM_B4M", ".p1-hall__look img", 1),
             ("RM_B4B", ".p1-hall__look img", 2), ("RM_LOCKED", ".p1-hall__locked img", 0)]
RM_READY_JS = r"""(sels) => sels.map(([n, s, i]) => { const im = document.querySelectorAll(s)[i]; return { n, ok: !!(im && im.complete && im.naturalWidth > 0) }; })"""
RM_Y_JS = r"""([s, i]) => { const im = document.querySelectorAll(s)[i]; if (!im) return null; let y = 0; for (let n = im; n; n = n.offsetParent) y += n.offsetTop;
  return Math.round(y - (innerHeight * 0.5 - im.getBoundingClientRect().height * 0.15)); }"""


def sha_list():
    root = ROOT / "site"
    files = [root / "index.html"] + sorted(p for d in ("dist", "js", "css") for p in (root / d).rglob("*") if p.is_file())
    return "".join(f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.relative_to(ROOT).as_posix()}\n" for p in files)


def git(*a):
    return subprocess.run(["git", *a], cwd=ROOT, capture_output=True, text=True).stdout.strip()


def beat():   # keep BrowserLock's file fresh (it counts a lock older than 300 s as stale)
    try: os.utime(LOCK)
    except OSError: pass


def dev_rects(masks, dpr, W, H):
    out = []
    for m in masks:
        l, t, r, b = m["box"]
        x0, y0, x1, y1 = max(0, math.floor(l * dpr)), max(0, math.floor(t * dpr)), min(W, math.ceil(r * dpr)), min(H, math.ceil(b * dpr))
        if x1 > x0 and y1 > y0: out.append([x0, y0, x1, y1])
    return out


def blank(img, rects):
    from PIL import ImageDraw
    if rects:
        d = ImageDraw.Draw(img)
        for x0, y0, x1, y1 in rects: d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=(0, 0, 0))
    return img


# ---------- the three rules (4 Dec, "the noise rules"): what counts as the same picture ----------
# 1. edge rows: every frame ignores its outermost device row at the top and at the bottom (the capture's edge rows toggle
#    with the scene still), in the settle test and in compare. (The whole-pixel crop, Batch.whole, comes first.)
# 2. noise: a pixel whose largest channel difference is exactly NOISE (1 level of 255) is noise; settled = three
#    consecutive screenshots pairwise noise-only; in compare a frame with only noise passes (its noise count reported).
# 3. named allowances (ALLOW, tracked by git): a frame that differs by more than noise for an understood reason that is not
#    the site may differ inside its rectangle, up to its pixels and level; anything outside or beyond still fails.
NOISE, EDGE_ROWS = 1, 1
ALLOW = TOOLS / "framecheck_allow.json"
# the verdict (5 Dec, "visible differences only"; rules 2 and 3 are information unless --exact): a frame fails when its
# blur score (blur_score) is above THRESHOLD; scores above NEAR are shown and listed as near misses. Calibration: 4,722
# frame pairs of four full runs, must-pass <= 6.918, must-fail >= 17.204 (tools/shots/calib/tol/scores.csv, blur_d7)
BLUR, THRESHOLD = 7, 11.0
NEAR = THRESHOLD / 2
EXACT = False   # --exact: the old strict verdict (exact pixels, rules 2 and 3)


def blur_score(ia, ib):
    """the largest |BLUR x BLUR mean| of the signed per-channel difference of two (already masked) RGB images, 0-255:
    zero outside the picture, every window divided by BLUR*BLUR. Worked on the box round the differing pixels (padded by
    more than half the window: the same result as on the whole picture, everything outside being zero)"""
    import numpy as np
    sd = np.asarray(ia, dtype=np.int16) - np.asarray(ib, dtype=np.int16)
    nz = np.abs(sd).max(axis=2)
    if not nz.any(): return 0.0
    ys, xs = np.nonzero(nz); m, p = BLUR // 2 + 2, BLUR // 2
    crop = sd[max(0, ys.min() - m):ys.max() + 1 + m, max(0, xs.min() - m):xs.max() + 1 + m]
    best = 0
    for c in range(3):
        a = np.pad(crop[..., c].astype(np.int64), [(p + 1, p), (p + 1, p)]); s = a.cumsum(0).cumsum(1)
        w = s[BLUR:, BLUR:] - s[:-BLUR, BLUR:] - s[BLUR:, :-BLUR] + s[:-BLUR, :-BLUR]
        best = max(best, int(np.abs(w).max()))
    return round(best / (BLUR * BLUR), 3)


def edge_rects(W, H):
    return [[0, 0, W, EDGE_ROWS], [0, H - EDGE_ROWS, W, H]]


def diff_map(ia, ib, rects):
    """the per-pixel largest channel difference (0-255) of two RGB images, with the masks and the outer rows blanked"""
    import numpy as np
    rects = rects + edge_rects(*ia.size); blank(ia, rects); blank(ib, rects)
    return np.abs(np.asarray(ia, dtype=np.int16) - np.asarray(ib, dtype=np.int16)).max(axis=2)


def where_diff(a, b, masks, dpr):
    """what differs between two screenshots (masks and outer rows blanked): real (> NOISE) and noise pixels, box, rows"""
    import numpy as np
    from PIL import Image
    ia, ib = Image.open(io.BytesIO(a)).convert("RGB"), Image.open(io.BytesIO(b)).convert("RGB")
    if ia.size != ib.size: return {"sizes": [ia.size, ib.size]}
    d = diff_map(ia, ib, dev_rects(masks, dpr, *ia.size)); ys, xs = np.nonzero(d > NOISE)
    out = {"pixels": int(len(xs)), "noise": int((d == NOISE).sum()), "max": int(d.max())}
    if len(xs): out.update(box=[int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())], rows=sorted(set(ys.tolist()))[:12])
    return out


def same_masked(a, b, masks, dpr):
    """noise-only outside the masks and the outer rows (rules 1 and 2)"""
    if a == b: return True
    from PIL import Image
    ia, ib = Image.open(io.BytesIO(a)).convert("RGB"), Image.open(io.BytesIO(b)).convert("RGB")
    if ia.size != ib.size: return False
    return int(diff_map(ia, ib, dev_rects(masks, dpr, *ia.size)).max()) <= NOISE


def load_allow():
    """the named allowances: {"allowances": [{batch, frame (the stop's name), rect [x0, y0, x1, y1] device px, end exclusive,
    pixels (most pixels above noise), max (largest level), reason}]}"""
    if not ALLOW.exists(): return []
    out = json.loads(ALLOW.read_text(encoding="utf-8")).get("allowances", [])
    for a in out:
        miss = [k for k in ("batch", "frame", "rect", "pixels", "max", "reason") if k not in a]
        if miss: sys.exit(f"{ALLOW.name}: allowance {a} lacks {miss}")
    return out


class Batch:
    def __init__(self, name, out):
        self.name = name; self.size, self.theme, self.kind = BATCHES[name]
        self.w, self.h, self.dpr, self.mobile = SIZES[self.size]
        self.dir = out / name; self.frames = []; self.errs = []; self.notes = {}; self.inflight = 0

    async def ev(self, js, arg=None):
        return await self.page.evaluate(js, arg, isolated_context=False)

    async def idle(self, limit=60000):
        """the network quiet for 300 ms and no phones loading or cross-fading"""
        t0 = time.time(); quiet = None
        while (time.time() - t0) * 1000 < limit:
            busy = self.inflight > 0 or (await self.ev(LOADING_JS))["loading"]
            if busy: quiet = None
            elif quiet is None: quiet = time.time()
            elif time.time() - quiet > 0.3: return True
            await self.page.wait_for_timeout(100)
        return False

    def whole(self, png):
        """crop the capture to whole device pixels. Chromium rounds the viewport's device size: 1147 x 1.333 = 1528.95 -> 1529
        rows, the last one 95% of a pixel, and between two captures of a still scene that row comes out in either of two
        states (4 Dec calibration: the only difference left between two runs). 384 x 734 @2.8125 (2064.375 -> 2064) and
        1440 x 900 @1 have no partial row; the 2160 frames lose their bottom 0.7 CSS px (listed with the masks)."""
        from PIL import Image
        W, H = math.floor(self.w * self.dpr + 1e-6), math.floor(self.h * self.dpr + 1e-6)
        im = Image.open(io.BytesIO(png))
        if im.size[0] <= W and im.size[1] <= H: return png
        b = io.BytesIO(); im.crop((0, 0, min(W, im.size[0]), min(H, im.size[1]))).save(b, "PNG"); return b.getvalue()

    async def shoot(self, name, y=None, extra=None):
        """go to y (CSS px; None = stay), wait for loads and the scene, then three screenshots in a row (SETTLE_GAP apart) that
        are pairwise noise-only outside the masks and the outer rows (1 with 2, 2 with 3, 1 with 3: a slow fade of one level
        per gap still fails 1 with 3); the last one is kept"""
        beat()
        nav = await self.ev(GOTO_JS, y) if y is not None else None
        idle = await self.idle()
        t0 = time.time(); tries = 0; settled = False; masks = []; diffs = []; hist = []
        while True:
            await self.ev(PAUSE_JS)
            masks = await self.ev(MASK_JS, MASKS)
            cur = self.whole(await self.page.screenshot()); tries += 1; hist = (hist + [cur])[-3:]
            if len(hist) >= 2 and len(diffs) < 6 and hist[-2] != cur: diffs.append(where_diff(hist[-2], cur, masks, self.dpr))
            if len(hist) == 3 and all(same_masked(hist[i], hist[j], masks, self.dpr) for i, j in ((0, 1), (1, 2), (0, 2))): settled = True; break
            if (time.time() - t0) * 1000 > SETTLE_LIMIT: break
            await self.page.wait_for_timeout(SETTLE_GAP)
        i = len(self.frames)
        f = f"{i:03d}_{name}.png"; (self.dir / f).write_bytes(cur)
        info = await self.ev(INFO_JS)
        meta = {"file": f, "name": name, "y": y, "scrollY": info["scrollY"], "nav": nav, "idle": idle, "settled": settled, "shots": tries,
                "settle_ms": round((time.time() - t0) * 1000), "diffs": diffs, "masks": masks, "info": info, **(extra or {})}
        (self.dir / f.replace(".png", ".json")).write_text(json.dumps(meta, indent=1), encoding="utf-8")
        self.frames.append({k: meta[k] for k in ("file", "name", "y", "scrollY", "settled", "shots", "masks")})
        if not settled: print(f"   ! {self.name} {f} did not settle in {SETTLE_LIMIT} ms")
        if info.get("xhairOn"): self.errs.append(f"cursor cross on at {f}")

    async def enter(self, gate):
        await self.page.goto(URL, wait_until="load")
        await self.page.wait_for_function("document.documentElement.dataset.phase === 'gate'", timeout=60000)
        if gate:   # the gate after the arrival has finished, its beacon paused
            await self.page.wait_for_function("document.documentElement.dataset.arrive === 'done'", timeout=60000)
            await self.shoot("GATE")
        await self.page.keyboard.press("Enter"); await self.page.wait_for_timeout(250); await self.page.keyboard.press("Enter")
        if self.kind == "reduced": await self.page.wait_for_timeout(1200)
        else:
            await self.page.wait_for_function("document.documentElement.dataset.phase === 'ready'", timeout=60000)
            await self.page.wait_for_function("!!(window.__wm && window.__wm.warmed)", timeout=30000)
        await self.idle()

    async def clock_proof(self):
        """the test clock runs: Date.now follows real time, and the verb drum's GSAP detent (0.42 s) moves and seats"""
        d0 = await self.ev("Date.now()"); w0 = time.time(); await self.page.wait_for_timeout(1000)
        adv = (await self.ev("Date.now()") - d0) / ((time.time() - w0) * 1000)
        R = await self.ev("window.__p1.R"); st = await self.ev("window.__p1.stops"); step = (R["verbs"][1] - R["verbs"][0]) / 7
        y0 = await self.ev("(p) => Math.round(window.__p1.yAt(p))", st["DRUM"]); y1 = await self.ev("(p) => Math.round(window.__p1.yAt(p))", st["DRUM"] + step)
        await self.ev(GOTO_JS, y0); await self.page.wait_for_timeout(1500)
        i0, a0 = await self.ev("[window.__p1.drum(), window.__p1.drumA()]")
        await self.ev("(y) => { const e = window.__t2.engine; e.lenis.scrollTo(y, { immediate: true, force: true }); e.ScrollTrigger.update(); }", y1)
        await self.page.wait_for_timeout(150); i1, mid = await self.ev("[window.__p1.drum(), window.__p1.drumA()]")
        await self.page.wait_for_timeout(1200); i2, end = await self.ev("[window.__p1.drum(), window.__p1.drumA()]")
        ok = 0.8 < adv < 1.25 and i1 != i0 and min(a0, i1) < mid < max(a0, i1) and abs(end - i2) < 1e-6
        self.notes["clock_proof"] = {"ok": ok, "date_now_rate": round(adv, 3), "drum_from": [i0, a0], "at_150ms": [i1, round(mid, 4)], "at_1350ms": [i2, end]}
        print(f"   clock proof: {'ok' if ok else 'FAILED'} {self.notes['clock_proof']}")

    async def hold(self, page, pattern, signal):
        """--hold: hold every request matching the URL pattern until the page-side signal (a JS function) returns true, then
        let them all through (and any later one at once). Released on the page's own state, never on a timer; if the signal
        never comes the batch fails on its own waits. Recorded in frames.json's notes."""
        held, st = [], {"pattern": pattern, "signal": signal, "held": 0, "released_ms": None, "released": False}
        t0 = time.time(); self.notes["hold"] = st
        async def handler(route):
            if st["released"]: await route.continue_()
            else: held.append(route); st["held"] = len(held)
        await page.route(pattern, handler)
        async def watch():
            while True:
                try: ok = await page.evaluate(signal, isolated_context=False)
                except Exception: ok = False
                if ok: break
                await asyncio.sleep(0.05)
            st["released"] = True; st["released_ms"] = round((time.time() - t0) * 1000)
            for r in held:
                try: await r.continue_()
                except Exception as e: self.errs.append(f"hold: {str(e)[:120]}")
            print(f"   hold: {pattern} released after {st['released_ms']} ms ({st['held']} request(s) held)")
        self.hold_task = asyncio.ensure_future(watch())

    async def run(self):
        from patchright.async_api import async_playwright
        if self.dir.exists(): shutil.rmtree(self.dir)
        self.dir.mkdir(parents=True)
        async with async_playwright() as pw:
            b = await pw.chromium.launch(headless=True, args=ARGS, ignore_default_args=["--hide-scrollbars"])
            try:
                opts = dict(viewport={"width": self.w, "height": self.h}, device_scale_factor=self.dpr, timezone_id="Europe/London", locale="en-GB",
                            reduced_motion="reduce" if self.kind == "reduced" else "no-preference")
                if self.mobile: opts.update(is_mobile=True, has_touch=True)
                ctx = await b.new_context(**opts)
                await ctx.add_init_script(CLOCK_JS); await ctx.add_init_script(RANDOM_JS)
                if self.theme == "dark": await ctx.add_init_script("try { localStorage.setItem('wm:theme', 'dark'); } catch (e) {}")
                self.page = page = await ctx.new_page()
                page.on("console", lambda m: m.type in ("error", "warning") and self.errs.append(f"{m.type}: {m.text[:200]}"))
                page.on("pageerror", lambda e: self.errs.append(f"pageerror: {str(e)[:200]}"))
                page.on("request", lambda r: setattr(self, "inflight", self.inflight + 1))
                page.on("requestfinished", lambda r: setattr(self, "inflight", self.inflight - 1))
                page.on("requestfailed", lambda r: setattr(self, "inflight", self.inflight - 1))
                if HOLD: await self.hold(page, *HOLD)
                await self.enter(gate=self.kind == "stops")
                if self.kind == "stops":
                    for s in await self.ev(STOPS_JS):
                        if not NAMES or s["name"] in NAMES: await self.shoot(s["name"], s["y"])
                    await self.clock_proof()
                elif self.kind == "dense":
                    ys = {s["name"]: s["y"] for s in await self.ev(STOPS_JS)}; y0, y1 = ys["OPEN"], ys["W00"]; dy = 0.25 * self.h
                    pts = [round(y0 + k * dy) for k in range(int((y1 - y0) / dy) + 1)]
                    if pts[-1] != y1: pts.append(y1)
                    for k, y in enumerate(pts): await self.shoot(f"D{k:03d}", y)
                else:
                    t0 = time.time()
                    while time.time() - t0 < 90:
                        ready = await self.ev(RM_READY_JS, RM_STILLS)
                        if all(r["ok"] for r in ready): break
                        await page.wait_for_timeout(500)
                    self.notes["stills_ready"] = ready
                    missing = [r["n"] for r in ready if not r["ok"]]
                    if missing: self.errs.append(f"reduced stills not shown: {missing}"); print("   ! reduced stills not shown:", missing)
                    for s in await self.ev(STOPS_JS): await self.shoot(s["name"], s["y"])
                    for n, sel, i in RM_STILLS:
                        y = await self.ev(RM_Y_JS, [sel, i])
                        if y is not None: await self.shoot(n, y)
            finally:
                if getattr(self, "hold_task", None) and not self.hold_task.done(): self.hold_task.cancel()
                await b.close()
        (self.dir / "frames.json").write_text(json.dumps({"batch": self.name, "size": [self.w, self.h, self.dpr, self.mobile], "theme": self.theme, "kind": self.kind,
            "frames": self.frames, "errors": self.errs, "notes": self.notes}, indent=1), encoding="utf-8")


def shoot_all(out, only):
    out.mkdir(parents=True, exist_ok=True)
    sha0 = sha_list(); (out / "sha256.txt").write_text(sha0, encoding="utf-8")
    run = {"commit": git("rev-parse", "HEAD"), "dirty": git("status", "--porcelain"), "started": datetime.datetime.now().isoformat(timespec="seconds"), "batches": {}}
    done = True
    for name in only:
        print(f"== {name}"); t0 = time.time()
        for attempt in (1, 2):
            try:
                bt = Batch(name, out)
                with BrowserLock(): asyncio.run(bt.run())
                run["batches"][name] = {"frames": len(bt.frames), "seconds": round(time.time() - t0), "attempts": attempt, "errors": len(bt.errs)}
                print(f"   {len(bt.frames)} frames in {round(time.time() - t0)} s" + (f", {len(bt.errs)} console errors/warnings" if bt.errs else ""))
                break
            except Exception as e:
                print(f"   ! {name} died (attempt {attempt}): {str(e)[:300]}")
                run["batches"][name] = {"died": str(e)[:300], "attempts": attempt}
        if "died" in run["batches"][name]: done = False; print("   stopping: a batch died twice"); break
    run["ended"] = datetime.datetime.now().isoformat(timespec="seconds"); run["complete"] = done
    run["sha_unchanged_during_run"] = sha_list() == sha0
    (out / "run.json").write_text(json.dumps(run, indent=1), encoding="utf-8")
    return run


def health(d, only):
    """what makes a run unusable as evidence (each fails baseline and compare by itself): a batch missing or dead, an
    unsettled frame, a console or page error (warnings are reported, not failed), a failed or missing clock proof (stops
    batches), the site's sha256 list changing during the run. A different sha256 between base and run is only reported."""
    probs = []
    rj = json.loads((d / "run.json").read_text(encoding="utf-8")) if (d / "run.json").exists() else None
    if rj is None: probs.append("no run.json")
    else:
        if not rj.get("complete", False): probs.append("run incomplete (a batch died twice)")
        if rj.get("sha_unchanged_during_run") is not True: probs.append("the site's sha256 list changed during the run")
    for name in only:
        fj = d / name / "frames.json"
        if not fj.exists(): probs.append(f"{name}: no frames.json"); continue
        j = json.loads(fj.read_text(encoding="utf-8"))
        uns = [f["file"] for f in j["frames"] if not f["settled"]]
        if uns: probs.append(f"{name}: unsettled {uns}")
        errs = [e for e in j.get("errors", []) if not e.startswith("warning:")]
        if errs: probs.append(f"{name}: errors {errs[:5]}" + (f" (+{len(errs) - 5})" if len(errs) > 5 else ""))
        cp = j.get("notes", {}).get("clock_proof")
        if j.get("kind") == "stops" and not (cp and cp.get("ok")): probs.append(f"{name}: clock proof {'FAILED' if cp else 'missing'}")
    return probs


def diff_pair(fa, fb, rects, out_img):
    """two frames under rules 1 and 2: real pixels (> NOISE: count, max, box, and the map for the allowances), noise pixels.
    Writes before | after | difference (real red, noise yellow, over the dimmed before) when anything differs."""
    import numpy as np
    from PIL import Image
    ia, ib = Image.open(fa).convert("RGB"), Image.open(fb).convert("RGB")
    if ia.size != ib.size: return {"result": "SIZE", "sizes": [ia.size, ib.size]}
    a0 = np.asarray(ia, dtype=np.int16).copy()
    d = diff_map(ia, ib, rects); real = d > NOISE; n, nn, mx = int(real.sum()), int((d == NOISE).sum()), int(d.max())
    score = blur_score(ia, ib) if (n or nn) else 0.0   # diff_map blanked both images in place: the same masked pictures
    if (n or nn) and out_img:
        w, h = ia.size; vis = (a0 * 0.25 + 40).astype(np.uint8); vis[d == NOISE] = [255, 220, 0]; vis[real] = [255, 0, 0]
        sheet = Image.new("RGB", (w * 3, h)); sheet.paste(Image.fromarray(a0.astype(np.uint8)), (0, 0)); sheet.paste(ib, (w, 0)); sheet.paste(Image.fromarray(vis), (2 * w, 0))
        out_img.parent.mkdir(parents=True, exist_ok=True); sheet.save(out_img)
    ys, xs = np.nonzero(real)
    return {"result": "same" if not n and not nn else "noise" if not n else "DIFF", "pixels": n, "noise": nn, "max": mx, "real": real, "score": score,
            "box": [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1] if n else None}


def same_spot_check(run_dir, lines):
    """LOCK, W00 and P04 share one scroll position: how far apart are their frames (within each stops batch)? Under rules 1
    and 2 (a finding about the site, reported, never failed): real pixels, their box, and noise pixels"""
    for bd in sorted(p for p in run_dir.iterdir() if p.is_dir() and (p / "frames.json").exists()):
        fr = json.loads((bd / "frames.json").read_text(encoding="utf-8"))
        if fr["kind"] != "stops": continue
        by = {f["name"]: f for f in fr["frames"]}
        if not all(k in by for k in ("LOCK", "W00", "P04")): continue
        res = []
        for x, y in (("LOCK", "W00"), ("LOCK", "P04"), ("W00", "P04")):
            r = diff_pair(bd / by[x]["file"], bd / by[y]["file"], [], run_dir / "samespot" / bd.name / f"{x}_vs_{y}.png")
            res.append(f"{x}/{y} {r['pixels']} px (max {r['max']}){' box ' + str(r['box']) if r['box'] else ''}, noise {r['noise']}")
        lines.append(f"  {bd.name}: y {by['LOCK']['scrollY']}/{by['W00']['scrollY']}/{by['P04']['scrollY']}; " + "; ".join(res))


def compare(base, run_dir, only):
    allow = load_allow(); used = []; noisy = []; near = []; failing = []; differs = noise_only = 0
    lines, bad, total, same, mask_rows, unsettled, spec = [], 0, 0, 0, {}, [], []
    rb, rr = [json.loads((d / "run.json").read_text(encoding="utf-8")) if (d / "run.json").exists() else {} for d in (base, run_dir)]
    lines += [f"frame check: {run_dir}", f"  base {base} (commit {rb.get('commit', '?')[:7]}), run commit {rr.get('commit', '?')[:7]}", ""]
    sb, sr = (base / "sha256.txt").read_text(encoding="utf-8"), (run_dir / "sha256.txt").read_text(encoding="utf-8")
    lines.append(f"site sha256 (index.html, dist, js, css): {'identical' if sb == sr else 'DIFFERENT'} between base and run"); lines.append("")
    if NAMES: lines += [f"--names: only these stops, matched by stop name (each must be in base and run): {', '.join(sorted(NAMES))}", ""]
    for name in only:
        fb, fr = base / name / "frames.json", run_dir / name / "frames.json"
        if not fb.exists() or not fr.exists(): lines.append(f"[{name}] MISSING ({'base' if not fb.exists() else 'run'})"); bad += 1; failing.append(f"{name}: batch missing"); continue
        jb, jr = json.loads(fb.read_text(encoding="utf-8")), json.loads(fr.read_text(encoding="utf-8"))
        dpr = jb["size"][2]; mb = {f["file"]: f for f in jb["frames"]}; mr = {f["file"]: f for f in jr["frames"]}
        if NAMES:   # a quick-mode run numbers its frames differently: match by stop name, only the named ones
            mb = {f["name"]: f for f in jb["frames"] if f["name"] in NAMES}; mr = {f["name"]: f for f in jr["frames"] if f["name"] in NAMES}
            for n in sorted(NAMES - set(mb) - set(mr)): lines.append(f"  {n:28s} MISSING in base and run"); total += 1; bad += 1; failing.append(f"{name}/{n}: missing")
        lines.append(f"[{name}] {len(mb)} frames in base, {len(mr)} in run")
        if jr.get("notes", {}).get("clock_proof"): lines.append(f"  clock proof: {jr['notes']['clock_proof']}")
        for e in jr.get("errors", []): lines.append(f"  console: {e}")
        for f in sorted(set(mb) | set(mr)):
            total += 1
            if f not in mb or f not in mr: lines.append(f"  {f:28s} MISSING in {'base' if f not in mb else 'run'}"); bad += 1; failing.append(f"{name}/{f}: missing"); continue
            a, b = mb[f], mr[f]; fa, fbn = a["file"], b["file"]
            for x in (a, b):
                if not x["settled"]: unsettled.append(f"{name}/{f}")
            from PIL import Image
            W, H = Image.open(base / name / fa).size
            masks = a["masks"] + b["masks"]; rects = dev_rects(masks, dpr, W, H)
            for m in masks: mask_rows.setdefault(m["reason"], set()).add(f"{name}/{f}")
            for sel, label in SPEC_VALUES.items():
                tb, tr = [next((m["text"] for m in x["masks"] if m["sel"] == sel), None) for x in (a, b)]
                if tb is not None or tr is not None: spec.append(f"  {name}/{f} {label}: base {tb if tb is not None else 'not recorded'}, run {tr if tr is not None else 'not recorded'}")
            r = diff_pair(base / name / fa, run_dir / name / fbn, rects, run_dir / "diff" / name / fbn)
            nz = f", noise {r['noise']} px" if r.get("noise") else ""
            if r.get("noise"): noisy.append((r["noise"], f"{name}/{f}"))
            # the exact numbers (information; the verdict with --exact)
            if r["result"] == "SIZE": tag, exact_over = "SIZE " + str(r["sizes"]), True
            elif r["result"] == "same": tag, exact_over = "same", False; same += 1
            elif r["result"] == "noise": tag, exact_over = f"noise only ({r['noise']} px)", False; noise_only += 1
            else:
                tag, exact_over = f"differs {r['pixels']} px, max {r['max']}, box {r['box']}{nz}", True; differs += 1
                for al in (x for x in allow if x["batch"] == name and x["frame"] == a["name"]):
                    x0, y0, x1, y1 = al["rect"]; inside = r["real"][y0:y1, x0:x1]
                    n_in, n_out = int(inside.sum()), r["pixels"] - int(inside.sum())
                    if n_out == 0 and n_in <= al["pixels"] and r["max"] <= al["max"]:
                        exact_over = False; tag += f" - allowed ({al['reason']})"; used.append(f"{name}/{f}: {n_in} px max {r['max']} within {al['rect']} <= {al['pixels']} px max {al['max']} ({al['reason']})"); break
                    tag += f" - allowance {al['rect']} <= {al['pixels']} px max {al['max']} not met ({n_out} px outside)"
            # the verdict
            sc = r.get("score")
            if r["result"] == "SIZE": over = True
            elif EXACT: over = exact_over
            else: over = sc > THRESHOLD
            if sc is not None and sc > NEAR:
                tag += f"  | blur {sc:.3f}"
                if not over and not EXACT: near.append(f"{name}/{f}: blur {sc:.3f} ({r['pixels']} px, max {r['max']})")
            if over: bad += 1; failing.append(f"{name}/{f}" + (f": blur {sc:.3f}" if sc is not None else ""))
            mk = f"  masks {len(rects)}" if rects else ""
            lines.append(f"  {f:28s} y {str(a['scrollY']):>6s}  {'FAIL  ' if over else ''}{tag}{mk}")
        lines.append("")
    if EXACT:
        lines.append(f"verdict (--exact, the old strict rule): a frame fails when it differs by more than {NOISE} level outside a named allowance ({ALLOW.name})")
    else:
        lines.append(f"verdict (visible differences only): a frame fails when its blur score is above {THRESHOLD:g} (the signed per-channel difference, "
                     f"its {BLUR} x {BLUR} device-pixel mean, the largest absolute value, 0-255); scores above {NEAR:g} are shown beside the frame")
        lines.append(f"information (not the verdict): exact pixels: a pixel {NOISE} level apart is noise; 'allowed' = inside a named allowance in {ALLOW.name}")
    lines.append("masking (both): the outermost device row at the top and the bottom ignored, and the masks below, in both frames")
    lines.append("masks (each the text's own box; none on the hallway's or the security page's WebGL picture):")
    for reason, fs in mask_rows.items(): lines.append(f"  {reason}: {len(fs)} frames ({', '.join(sorted(fs)[:6])}{' ...' if len(fs) > 6 else ''})")
    if not mask_rows: lines.append("  none applied")
    lines += ["", "the spec sheet's page weight and files loaded (masked; the values in base and run):"] + (spec or ["  not on screen in any compared frame"])
    lines += ["", f"allowances used ({len(used)} of {len(allow)} in {ALLOW.name}):"] + [f"  {u}" for u in used] + ([] if used else ["  none"])
    lines += ["", f"noise: {len(noisy)} frames with noise pixels; the ten noisiest:"] + [f"  {f}: {n} px" for n, f in sorted(noisy, reverse=True)[:10]]
    lines += ["", "same scroll position (LOCK, W00, P04), in the run:"]; same_spot_check(run_dir, lines)
    if unsettled: lines += ["", f"frames stored as unsettled (no settled screenshots within {SETTLE_LIMIT} ms when shot): {unsettled}"]
    hp = [f"base: {p}" for p in health(base, only)] + [f"run: {p}" for p in health(run_dir, only)]
    lines += ["", "health (unsettled frames, console/page errors, the clock proof, the site changing during a run; any line fails): " + ("ok" if not hp else f"{len(hp)} FAILED")] + [f"  {p}" for p in hp]
    if not EXACT:
        lines += ["", f"near misses (passing, blur score above {NEAR:g}): {len(near)}"] + [f"  {x}" for x in near] + ([] if near else ["  none"])
    lines += ["", f"failing ({len(failing)}):"] + [f"  {x}" for x in failing] + ([] if failing else ["  none"])
    exact = f"exact: {same} identical, {noise_only} noise only, {differs} differ ({len(used)} of them allowed)"
    verdict = (f"verdict --exact: {bad} failing" if EXACT else f"verdict blur > {THRESHOLD:g}: {bad} failing, {len(near)} near misses")
    summary = f"{total} frames: {verdict}; {exact}" + (f", {len(unsettled)} unsettled" if unsettled else "") + (f", health FAILED ({len(hp)})" if hp else ", health ok")
    lines += ["", "summary: " + summary]
    (run_dir / "report.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    for p in hp: print("  !", p)
    print(summary); print("report:", run_dir / "report.txt")
    return bad + len(hp)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("mode", choices=["baseline", "compare"])
    ap.add_argument("--base", help="the baseline folder (compare)"); ap.add_argument("--run", help="compare: an existing run folder (shoots nothing)")
    ap.add_argument("--out", help="baseline: the folder (default tools/shots/framecheck/<commit>)"); ap.add_argument("--only", default=",".join(BATCHES))
    ap.add_argument("--names", help="baseline: only these stops (a quick look; needs --out); compare: only these stops, matched by name")
    ap.add_argument("--hold", help="quick mode only: hold requests matching this URL pattern (e.g. **/fonts/dm-mono-500.woff2) until --release")
    ap.add_argument("--release", default=RELEASE_DEFAULT, help=f"with --hold: the page-side signal, a JS function (default: {RELEASE_DEFAULT})")
    ap.add_argument("--exact", action="store_true", help="compare: the old strict verdict (exact pixels above noise, outside the named allowances)")
    a = ap.parse_args()
    global NAMES, HOLD, EXACT
    EXACT = a.exact
    if a.names:
        if a.mode == "baseline" and not a.out: sys.exit("--names needs --out (never a partial baseline in the commit folder)")
        if a.mode == "compare" and not a.run: sys.exit("compare --names needs --run (it compares a finished quick-mode run)")
        NAMES = set(a.names.split(","))
    if a.hold:
        if not a.names or a.mode != "baseline": sys.exit("--hold is a quick-mode option: baseline --names ... --out ...")
        HOLD = (a.hold, a.release)
    only = [b for b in a.only.split(",") if b]
    for b in only:
        if b not in BATCHES: sys.exit(f"unknown batch {b}; batches: {', '.join(BATCHES)}")
    commit = git("rev-parse", "--short=7", "HEAD")
    if a.mode == "baseline":
        out = Path(a.out) if a.out else SHOTS / commit
        run = shoot_all(out, only)
        lines = []; same_spot_check(out, lines)
        print("same scroll position (LOCK, W00, P04):"); print("\n".join(lines))
        hp = health(out, only)
        for p in hp: print("  !", p)
        print("baseline:", out, ("complete" if run["complete"] else "INCOMPLETE") + (", health ok" if not hp else f", health FAILED ({len(hp)})"))
        sys.exit(2 if not run["complete"] else 1 if hp else 0)
    if not a.base: sys.exit("compare needs --base")
    base = Path(a.base)
    if a.run: run_dir = Path(a.run)
    else:
        run_dir = SHOTS / "runs" / f"{commit}-{datetime.datetime.now():%Y%m%d-%H%M%S}"
        run = shoot_all(run_dir, only)
        if not run["complete"]: print("run INCOMPLETE: comparing what completed")
    bad = compare(base, run_dir, only)
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
