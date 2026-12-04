"""The top-left corner through the first load, as a contact sheet (4 Dec, the first-load glitch in the top left): from
an arrivalrec.py --film folder, the corner (14 x 5 cells from the screen's top left) of every frame whose corner differs
from the frame before, enlarged, each labelled with its time from navigation and the page's state then (phase, arrive);
frames after the arrival starts are left out past the first two (the arrival is not this run's subject).
  python -I tools/cornerfilm.py out.png FILM_DIR [FILM_DIR ...]   (several folders: one row block each, titled)
  python -I tools/cornerfilm.py --side out.png BEFORE_DIR AFTER_DIR [BEFORE_DIR AFTER_DIR ...]   (before | after, one row per
  pair: the first frame the page painted, and a frame 0.3 s into the hold: the frame every first paint should already be)
Also prints, per folder, every change in the corner: when, how many pixels, and the box they're in (CSS px)."""
import sys, json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont

CW, CH, OUTW, COLS = 14, 5, 420, 4
def font(n):
    for f in ("C:/Windows/Fonts/consola.ttf", "C:/Windows/Fonts/arial.ttf"):
        try: return ImageFont.truetype(f, n)
        except OSError: pass
    return ImageFont.load_default()
F, FT = font(15), font(20)
def state_at(marks, ms):
    s = "(no state yet)"
    for k, t in marks:
        if k.startswith("arrive=") and t <= ms: s = k
    return s

def tiles(d):
    J = json.loads((d / "film.json").read_text()); w, h, dpr = J["size"]; u = J["u"]
    out, prev, log, after_run = [], None, [], 0
    t_run = next((t for k, t in J["marks"] if k.startswith("arrive=run")), None)
    for fr in J["frames"]:
        im = Image.open(d / fr["f"]).convert("RGB"); sc = im.width / w
        c = im.crop((0, 0, round(CW * u * sc), round(CH * u * sc)))
        if t_run is not None and fr["ms"] > t_run and after_run >= 2: continue
        if prev is not None:
            diff = ImageChops.difference(c, prev).convert("L").point(lambda v: 255 if v > 24 else 0); bb = diff.getbbox()
            if not bb: out[-1][2] += 1; continue
            n = sum(diff.histogram()[255:])
            log.append(f"  {fr['ms']:6d} ms  {state_at(J['marks'], fr['ms']):28s} {n:7d} px changed, box (CSS px) {tuple(round(v / sc) for v in bb)}")
        else: log.append(f"  {fr['ms']:6d} ms  first frame in the recording ({state_at(J['marks'], fr['ms'])})")
        if t_run is not None and fr["ms"] > t_run: after_run += 1
        out.append([c, fr["ms"], 1, state_at(J["marks"], fr["ms"])]); prev = c
    return J, out, log

def key_frames(d):
    J = json.loads((d / "film.json").read_text()); w, h, dpr = J["size"]; u = J["u"]
    t_hold = next((t for k, t in J["marks"] if k.startswith("arrive=hold")), None); t_page = next((t for k, t in J["marks"] if "phase=loading" in k), 0)
    out = []
    for label, pick in (("first paint", lambda f: f["ms"] >= t_page), ("in the hold", lambda f: t_hold is not None and f["ms"] >= t_hold + 300)):
        fr = next((f for f in J["frames"] if pick(f)), None)
        if not fr: continue
        im = Image.open(d / fr["f"]).convert("RGB"); sc = im.width / w
        out.append((im.crop((0, 0, round(CW * u * sc), round(CH * u * sc))), f"{label}, {fr['ms']} ms"))
    return J, out

def side(dst, dirs):
    rows = list(zip(dirs[0::2], dirs[1::2])); tw, th = 330, round(330 * CH / CW)
    sheet = Image.new("RGB", (4 * (tw + 10) + 30, 40 + len(rows) * (th + 62)), (128, 128, 128)); dr = ImageDraw.Draw(sheet)
    dr.text((10, 8), "BEFORE", fill=(255, 255, 255), font=FT); dr.text((20 + 2 * (tw + 10), 8), "AFTER", fill=(255, 255, 255), font=FT)
    for r, (b, a_) in enumerate(rows):
        y = 40 + r * (th + 62); J, fb = key_frames(b); _, fa = key_frames(a_); w, h, dpr = J["size"]
        dr.text((10, y), f"{w}x{h} @{dpr}{', dark' if J['dark'] else ', light'}{', 4x CPU + Fast 4G' if J['throttle'] else ', normal'}", fill=(255, 255, 255), font=F)
        for i, (c, lab) in enumerate(fb + fa):
            x = 10 + i * (tw + 10) + (10 if i >= 2 else 0); sheet.paste(c.resize((tw, th), Image.LANCZOS), (x, y + 20)); dr.text((x, y + 22 + th), lab, fill=(235, 235, 235), font=F)
    sheet.save(dst); print(dst)

def main():
    if sys.argv[1] == "--side": return side(Path(sys.argv[2]), [Path(x) for x in sys.argv[3:]])
    dst, dirs = Path(sys.argv[1]), [Path(x) for x in sys.argv[2:]]
    blocks = []
    for d in dirs:
        J, ts, log = tiles(d)
        w, h, dpr = J["size"]
        title = f"{d.name}   ({w}x{h} @{dpr}{', dark' if J['dark'] else ', light'}{', 4x CPU + Fast 4G' if J['throttle'] else ''}; corner {CW} x {CH} cells)"
        print(title); print("\n".join(log))
        blocks.append((title, ts))
    th = round(OUTW * CH / CW) + 44
    H = sum(34 + th * ((len(ts) + COLS - 1) // COLS) for _, ts in blocks) + 10
    sheet = Image.new("RGB", (COLS * (OUTW + 10) + 10, H), (128, 128, 128)); dr = ImageDraw.Draw(sheet); y = 10
    for title, ts in blocks:
        dr.text((10, y), title, fill=(255, 255, 255), font=FT); y += 34
        for i, (c, ms, n, st) in enumerate(ts):
            x, yy = 10 + (i % COLS) * (OUTW + 10), y + (i // COLS) * th
            sheet.paste(c.resize((OUTW, round(OUTW * CH / CW)), Image.LANCZOS), (x, yy))
            dr.text((x, yy + round(OUTW * CH / CW) + 4), f"{ms} ms  {st.replace('arrive=', 'arr=')}", fill=(255, 255, 255), font=F)
            dr.text((x, yy + round(OUTW * CH / CW) + 22), f"#{i + 1}  on screen for {n} frame{'s' if n > 1 else ''}", fill=(230, 230, 230), font=F)
        y += th * ((len(ts) + COLS - 1) // COLS)
    dst.parent.mkdir(parents=True, exist_ok=True); sheet.save(dst); print(dst)
main()
