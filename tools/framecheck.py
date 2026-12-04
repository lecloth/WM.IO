"""The frame check (4 Dec, technical run piece 1): proves a refactor changed nothing on screen. Shoots every named stop of
the whole site (window.__p1.stops + what window.__t2stops() adds: pages 4-8) at 384x734 @2.8125 (mobile, touch),
2160x1147 @1.333 and 1440x900 @1, light and dark, each batch opening with one settled frame of the gate (the arrival
done, its beacon paused); the reduced-motion page at 384x734 and 1440x900 (its stops + the hall's stills: the hallway,
beat 1's face, beat 2's room, beat 3's one lock, beat 4's X-ray / matte / brass, beat 5's shut lock); and a dense pass
(one frame every 0.25 screens from OPEN to page 4's first stop) at 384x734 and 2160x1147, light. Beside each frame: its
stop, scrollY and the state the site exposes to the probes (beat1probe.py's fields + pages 4 and 5).
  python -I tools/framecheck.py baseline                      -> tools/shots/framecheck/<commit>/ (frames, sha256.txt, run.json)
  python -I tools/framecheck.py compare --base tools/shots/framecheck/6b3f092
                                                              -> tools/shots/framecheck/runs/<commit>-<time>/ + report.txt;
                                                                 exits 1 if any frame differs beyond the base's floor.json
  python -I tools/framecheck.py compare --base DIR --run DIR  (compare two finished runs, shoot nothing)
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
  scene is settled (page 1's chase, GSAP and CSS animations) and two consecutive screenshots are identical.
- masks (listed in every report): the spec sheet's "ready in" and fps values (measured live) and the slip number's hh:mm
  (the clock runs) - each the text's own box, never any part of the hallway's or the security page's WebGL picture.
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
ARGS = ["--use-gl=angle", "--use-angle=d3d11", "--enable-gpu-rasterization", "--ignore-gpu-blocklist"]
SETTLE_GAP, SETTLE_LIMIT = 250, 20000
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


def where_diff(a, b, masks, dpr):
    """what differs between two screenshots (masks blanked): pixel count, device-px box, rows"""
    import numpy as np
    from PIL import Image
    ia, ib = Image.open(io.BytesIO(a)).convert("RGB"), Image.open(io.BytesIO(b)).convert("RGB")
    if ia.size != ib.size: return {"sizes": [ia.size, ib.size]}
    rects = dev_rects(masks, dpr, *ia.size); blank(ia, rects); blank(ib, rects)
    d = np.abs(np.asarray(ia, dtype=np.int16) - np.asarray(ib, dtype=np.int16)).max(axis=2); ys, xs = np.nonzero(d)
    if not len(xs): return {"pixels": 0}
    return {"pixels": int(len(xs)), "max": int(d.max()), "box": [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())], "rows": sorted(set(ys.tolist()))[:12]}


def edge_key(png):
    """a hash of the top two and bottom two device rows (picks one state of an edge-row two-cycle the same way every run)"""
    from PIL import Image
    im = Image.open(io.BytesIO(png)).convert("RGB"); w, h = im.size
    return hashlib.sha256(im.crop((0, 0, w, 2)).tobytes() + im.crop((0, h - 2, w, h)).tobytes()).hexdigest()


def same_masked(a, b, masks, dpr):
    if a == b: return True
    if not masks: return False
    from PIL import Image
    ia, ib = Image.open(io.BytesIO(a)).convert("RGB"), Image.open(io.BytesIO(b)).convert("RGB")
    if ia.size != ib.size: return False
    rects = dev_rects(masks, dpr, *ia.size)
    return blank(ia, rects).tobytes() == blank(ib, rects).tobytes()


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

    async def shoot(self, name, y=None, extra=None):
        """go to y (CSS px; None = stay), wait for loads and the scene, then two identical screenshots in a row"""
        beat()
        nav = await self.ev(GOTO_JS, y) if y is not None else None
        idle = await self.idle()
        t0 = time.time(); prev = None; tries = 0; settled = False; masks = []; diffs = []; hist = []; edge2 = False
        while True:
            await self.ev(PAUSE_JS)
            masks = await self.ev(MASK_JS, MASKS)
            cur = await self.page.screenshot(); tries += 1; hist = (hist + [cur])[-4:]
            if prev is not None:
                if same_masked(prev, cur, masks, self.dpr): settled = True; break
                wd = where_diff(prev, cur, masks, self.dpr)
                if len(diffs) < 6: diffs.append(wd)
                # Chromium's capture at a fractional device height (734 x 2.8125, 1147 x 1.333): each screenshot can toggle the
                # partial edge row between two states while the scene stands still. A stable two-cycle confined to the top two or
                # bottom two device rows counts as settled; the state kept is chosen by a hash of those rows (the same every run)
                if len(hist) == 4 and same_masked(hist[0], hist[2], masks, self.dpr) and same_masked(hist[1], hist[3], masks, self.dpr) and "rows" in wd:
                    from PIL import Image
                    H = Image.open(io.BytesIO(cur)).size[1]
                    if all(r < 2 or r >= H - 2 for r in wd["rows"]) and len(wd["rows"]) < 12:
                        cur = min(hist[2], hist[3], key=edge_key); settled = True; edge2 = True; break
            if (time.time() - t0) * 1000 > SETTLE_LIMIT: break
            prev = cur; await self.page.wait_for_timeout(SETTLE_GAP)
        i = len(self.frames)
        f = f"{i:03d}_{name}.png"; (self.dir / f).write_bytes(cur)
        info = await self.ev(INFO_JS)
        meta = {"file": f, "name": name, "y": y, "scrollY": info["scrollY"], "nav": nav, "idle": idle, "settled": settled, "shots": tries,
                "settle_ms": round((time.time() - t0) * 1000), "edge_two_cycle": edge2, "diffs": diffs, "masks": masks, "info": info, **(extra or {})}
        (self.dir / f.replace(".png", ".json")).write_text(json.dumps(meta, indent=1), encoding="utf-8")
        self.frames.append({k: meta[k] for k in ("file", "name", "y", "scrollY", "settled", "edge_two_cycle", "shots", "masks")})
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


def diff_pair(fa, fb, rects, out_img):
    import numpy as np
    from PIL import Image
    ia, ib = Image.open(fa).convert("RGB"), Image.open(fb).convert("RGB")
    if ia.size != ib.size: return {"result": "SIZE", "sizes": [ia.size, ib.size]}
    blank(ia, rects); blank(ib, rects)
    a, b = np.asarray(ia, dtype=np.int16), np.asarray(ib, dtype=np.int16)
    d = np.abs(a - b).max(axis=2); n = int((d > 0).sum()); mx = int(d.max())
    if n and out_img:   # before | after | difference (every differing pixel red over the dimmed before)
        w, h = ia.size; vis = (a * 0.25 + 40).astype(np.uint8); vis[d > 0] = [255, 0, 0]
        sheet = Image.new("RGB", (w * 3, h)); sheet.paste(ia, (0, 0)); sheet.paste(ib, (w, 0)); sheet.paste(Image.fromarray(vis), (2 * w, 0))
        out_img.parent.mkdir(parents=True, exist_ok=True); sheet.save(out_img)
    return {"result": "same" if n == 0 else "DIFF", "pixels": n, "max": mx}


def same_spot_check(run_dir, lines):
    """LOCK, W00 and P04 share one scroll position: are their frames identical (within each stops batch)?"""
    import numpy as np
    from PIL import Image
    for bd in sorted(p for p in run_dir.iterdir() if p.is_dir() and (p / "frames.json").exists()):
        fr = json.loads((bd / "frames.json").read_text(encoding="utf-8"))
        if fr["kind"] != "stops": continue
        by = {f["name"]: f for f in fr["frames"]}
        if not all(k in by for k in ("LOCK", "W00", "P04")): continue
        ims = {k: np.asarray(Image.open(bd / by[k]["file"]).convert("RGB"), dtype=np.int16) for k in ("LOCK", "W00", "P04")}
        res = []
        for x, y in (("LOCK", "W00"), ("LOCK", "P04"), ("W00", "P04")):
            d = np.abs(ims[x] - ims[y]).max(axis=2); res.append(f"{x}/{y} {int((d > 0).sum())} px (max {int(d.max())})")
            if (d > 0).any(): diff_pair(bd / by[x]["file"], bd / by[y]["file"], [], run_dir / "samespot" / bd.name / f"{x}_vs_{y}.png")
        lines.append(f"  {bd.name}: y {by['LOCK']['scrollY']}/{by['W00']['scrollY']}/{by['P04']['scrollY']}; " + ", ".join(res))


def compare(base, run_dir, only):
    floor = json.loads((base / "floor.json").read_text(encoding="utf-8")) if (base / "floor.json").exists() else {}
    lines, bad, total, same, mask_rows, unsettled, edge2 = [], 0, 0, 0, {}, [], []
    rb, rr = [json.loads((d / "run.json").read_text(encoding="utf-8")) if (d / "run.json").exists() else {} for d in (base, run_dir)]
    lines += [f"frame check: {run_dir}", f"  base {base} (commit {rb.get('commit', '?')[:7]}), run commit {rr.get('commit', '?')[:7]}", ""]
    sb, sr = (base / "sha256.txt").read_text(encoding="utf-8"), (run_dir / "sha256.txt").read_text(encoding="utf-8")
    lines.append(f"site sha256 (index.html, dist, js, css): {'identical' if sb == sr else 'DIFFERENT'} between base and run"); lines.append("")
    for name in only:
        fb, fr = base / name / "frames.json", run_dir / name / "frames.json"
        if not fb.exists() or not fr.exists(): lines.append(f"[{name}] MISSING ({'base' if not fb.exists() else 'run'})"); bad += 1; continue
        jb, jr = json.loads(fb.read_text(encoding="utf-8")), json.loads(fr.read_text(encoding="utf-8"))
        dpr = jb["size"][2]; mb = {f["file"]: f for f in jb["frames"]}; mr = {f["file"]: f for f in jr["frames"]}
        lines.append(f"[{name}] {len(mb)} frames in base, {len(mr)} in run")
        if jr.get("notes", {}).get("clock_proof"): lines.append(f"  clock proof: {jr['notes']['clock_proof']}")
        for e in jr.get("errors", []): lines.append(f"  console: {e}")
        for f in sorted(set(mb) | set(mr)):
            total += 1
            if f not in mb or f not in mr: lines.append(f"  {f:28s} MISSING in {'base' if f not in mb else 'run'}"); bad += 1; continue
            a, b = mb[f], mr[f]
            for x in (a, b):
                if not x["settled"]: unsettled.append(f"{name}/{f}")
            if a.get("edge_two_cycle") or b.get("edge_two_cycle"): edge2.append(f"{name}/{f}")
            from PIL import Image
            W, H = Image.open(base / name / f).size
            masks = a["masks"] + b["masks"]; rects = dev_rects(masks, dpr, W, H)
            for m in masks: mask_rows.setdefault(m["reason"], set()).add(f"{name}/{f}")
            r = diff_pair(base / name / f, run_dir / name / f, rects, run_dir / "diff" / name / f)
            fl = floor.get(f"{name}/{f}", {"pixels": 0, "max": 0})
            over = r["result"] == "SIZE" or (r["result"] == "DIFF" and (r["pixels"] > fl["pixels"] or r["max"] > fl["max"]))
            tag = "same" if r["result"] == "same" else ("SIZE " + str(r["sizes"])) if r["result"] == "SIZE" else f"DIFF {r['pixels']} px, max {r['max']}" + ("" if over else " (within floor)")
            if r["result"] == "same": same += 1
            if over: bad += 1
            mk = f"  masks {len(rects)}" if rects else ""
            lines.append(f"  {f:28s} y {str(a['scrollY']):>6s}  {tag}{mk}")
        lines.append("")
    lines.append("masks (each the text's own box; none on the hallway's or the security page's WebGL picture):")
    for reason, fs in mask_rows.items(): lines.append(f"  {reason}: {len(fs)} frames ({', '.join(sorted(fs)[:6])}{' ...' if len(fs) > 6 else ''})")
    if not mask_rows: lines.append("  none applied")
    lines += ["", "same scroll position (LOCK, W00, P04), in the run:"]; same_spot_check(run_dir, lines)
    if unsettled: lines += ["", f"frames that never gave two identical screenshots in {SETTLE_LIMIT} ms: {unsettled}"]
    lines += ["", f"frames settled on an edge-row two-cycle (the capture toggling the partial top/bottom device row; one state kept by a hash of those rows): {len(edge2)}"] + [f"  {x}" for x in edge2]
    summary = f"{total} frames: {same} identical, {bad} beyond the floor" + (f", {len(unsettled)} unsettled" if unsettled else "")
    lines += ["", "summary: " + summary]
    (run_dir / "report.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(summary); print("report:", run_dir / "report.txt")
    return bad


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("mode", choices=["baseline", "compare"])
    ap.add_argument("--base", help="the baseline folder (compare)"); ap.add_argument("--run", help="compare: an existing run folder (shoots nothing)")
    ap.add_argument("--out", help="baseline: the folder (default tools/shots/framecheck/<commit>)"); ap.add_argument("--only", default=",".join(BATCHES))
    ap.add_argument("--names", help="only these stops (a quick look; needs --out)")
    a = ap.parse_args()
    global NAMES
    if a.names:
        if not a.out: sys.exit("--names needs --out (never a partial baseline in the commit folder)")
        NAMES = set(a.names.split(","))
    only = [b for b in a.only.split(",") if b]
    for b in only:
        if b not in BATCHES: sys.exit(f"unknown batch {b}; batches: {', '.join(BATCHES)}")
    commit = git("rev-parse", "--short=7", "HEAD")
    if a.mode == "baseline":
        out = Path(a.out) if a.out else SHOTS / commit
        run = shoot_all(out, only)
        lines = []; same_spot_check(out, lines)
        print("same scroll position (LOCK, W00, P04):"); print("\n".join(lines))
        print("baseline:", out, "complete" if run["complete"] else "INCOMPLETE")
        sys.exit(0 if run["complete"] else 2)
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
