# WM.IO v3 · checkpoint (handout for a new chat) · 16 Dec 2026

You are picking up Wajih's studio website, WM.IO ("a design and engineering studio"). The site is built and polished. Your job in this chat is the **deep audit**: find everything that can go wrong (every device, browser, input, network state, edge case), fix it, refine it, and make it faster. Then finish the wording review and tag the final version.

Before anything else: answer the **sanity check** at the bottom, from these files and the repo. Wajih will verify your answers with the old chat. Don't plan, build or write any prompt until he says go.

---

## 1. Working agreement (how Wajih works; follow all of it)

**Talking to him**
- Conversational, direct, no padding. Short explanation first, then the answer. Lead with the action.
- When he's deciding: 2–3 options, recommend one and say why it's best on its own merits, then pros and cons of each. No "X over Y" pairwise comparisons.
- When he gives an instruction or rule, say plainly whether you agree or disagree and why.
- Flag flaws directly, once. Don't invent problems.
- He can't describe a look, so don't ask him to. Show distinct options side by side and he points.
- If an idea is yours (or another model's), say so up front. Never pass it off as already agreed or as his.
- No walls of text for him to review. He reviews hands-on: on the screen, on the phone.
- No ASCII "YOUR TURN" boxes. Grey code blocks only for things he pastes or runs.
- When you mention a numbered item, add what it is in brackets, e.g. "item 4 (native dropdown)".

**One step at a time (HARD RULE)**
- One instruction per message. Wait for its result, then the next. Never pre-write the following step or prompt.
- Never write a prompt for Claude Code or another model until he clearly says to. Explain → agree → steps.
- Before each task, check the plan is still the best path. If a clearly better path exists, flag it with options and a recommendation before steps.
- Never build several pieces in one big run. Demo in chat first → he points and refines → small build of just that piece.
- If you adopt a new naming scheme or method, flag it as new up front.

**Build and verify**
- You take the technical calls: decide and give a one-line why. Bring him only taste/design calls, or choices that would cost quality or look. Extra work is fine; never a shortcut that hurts quality or look.
- Design and a seamless experience are core, never minor. Real minor details (rare edge cases nobody sees) never stop work for his call: make the simplest sound call or log it.
- Do it yourself when you have the tools (edit files through the device bridge, test in the built-in browser pane). If a write or folder access is blocked, ask him to approve and retry yourself.
- Test it yourself first, then he hard-refreshes (Ctrl+Shift+R) and looks.
- Stickler on verification: he pastes the **full** terminal/git output and you check it before moving on. "Done" isn't enough.
- Every task ends with what to do with the result: the file is saved, then the exact git add / commit (with message) / push, saying where it runs ("your PowerShell").
- Before any safety/config change: say what the current rule protects and must keep allowing, and everything else the change touches; prove it with a harmless test.
- No `hostname` lines in command blocks. No placeholders like `<port>` in commands or prompts: ask for the data, then give the finished command.
- Don't suggest Tailscale.
- Visual design: avoid the recognisable AI-made look (navy-to-violet glow gradients, pill buttons, glassy blobs). Unique, not alien. Text colours readable in light and dark.
- Copy: keep every joke he approved. No Arabic text in demos. Demos use fictional businesses only (Maison Sable, Atelier Vela); never his real past builds or client names.
- When this chat ends, write a fresh lean checkpoint (only what's true then) for the next one, never mid-chat.

---

## 2. Where everything is

- **Repo:** https://github.com/lecloth/WM.IO.git · branch **`v3`** · folder **`C:\wajih-mansouri-studio - review\wmio-v3`**. Through the device bridge it's `$HOME/mnt/wajih-mansouri-studio - review/wmio-v3`.
- The parent folder holds the older "Take 2" build (`site/`, `src/`, `tools/`, `STATE.md`, `STUDIO_BRIEF.md`). It's history: **don't touch it**. v3 lives only in `wmio-v3/`.
- **Last commit:** `8ffc1f3` "Ripples: only three big reveals, once per visit", pushed and clean. Before it: `5a9c223` (Polish 8), `0cde5c0` (Polish 7), `cd2cd6d`, `c3ddb8e`.
- **Run it:** in his PowerShell, `cd "C:\wajih-mansouri-studio - review\wmio-v3"` then `python serve.py` → http://localhost:8080. The server sends no-cache headers. `POST /api/lead` is a local stand-in for the real backend: it rate-limits (5 per 10 min per IP), has a honeypot (`company`) and a speed trap (`elapsed` < 2.5 s), validates lengths, and appends to `_incoming/leads.jsonl`.
- **If the server dies** (Ctrl+C, the PC sleeping): ask him to run it again. The PC sleeping also disconnects the bridge mid-edit; check whether the edit landed before redoing it.
- **Testing:** the built-in browser pane on his laptop. What works:
  - Read the canvases from JS. Draw them into an offscreen canvas; to save a big result, pad the output and decode it in the container.
  - Scroll with `scrollTo({top, behavior:'instant'})` and wait for two `requestAnimationFrame`s. Screenshots can lag a frame.
  - For phone size, `resize_window` preset `mobile` (375×812). **Always reset to `desktop` afterwards.**
  - `state.beats.<section>()` gives the scroll Y of each story moment. Import it with `await import('/js/grid.js')`.
- **Git-ignored:** `_incoming/` (helper zips, `hall_draw.json`, `hall_wall.json`, `leads.jsonl`), `assets/phones-unverified/`, the `.blend` and `hall_env.hdr` render files.

---

## 3. The site, top to bottom

Palette: **Petrol night + powder pink**. Deep petrol background, pale text; pink only where the visitor touches or hovers. Fonts: Inter Tight (headlines/body) and JetBrains Mono (labels), self-hosted in `assets/fonts` via `css/fonts.css`. Favicon is `favicon.svg` (the wave mark).

**The rules he set for the whole site**
- The dots are the site's single building material. The hallway drawing, the phones' outlines, "Your turn." and the console sketch are all drawn by the dots, which refine into the real thing and break back into dots.
- One set of dots, always ("ultimate consistency"). No pre-formed duplicates hiding behind flying dots.
- Dots never wait for the visitor to stop and then form in front of a still screen. They build while the visitor is still scrolling towards it, so there are no dull frames.
- Ripples through the field are ear candy, used rarely: **exactly three, once per visit**: the hallway drawing finishing (`gather`), "Your turn." forming (`turn`), and the form building at the end of the console (`form`). Click ripples and the occasional idle ripple on the hero also stay.

**Sections in order** (`index.html`)
1. **Header** (`js/bar.js`): backdrop goes solid on scroll; on phones it hides when scrolling down. Nav jumps through the `JUMP` map: `#contact` → console end and focus the story box; `#what` → hallway beat 0; `#how` → the steps pin; `#top` → 0.
2. **Hero** `#hero`: headline "Tell us what's broken. We'll build the fix." The subline and intro are wording pass 1, done.
3. **How we work** `#how` (`js/steps.js`): "We_" plus a drum of seven verbs (understood, imagined, designed, built, tuned, refined, delivered), each with a definition and an example card.
4. **Gather** `#gather`: the dots draw the hallway's first frame from the floor up (`hallGeo.draw`), then hand over to the render.
5. **Hallway** `#hall` (`js/hall.js`): Blender WebP frames scrubbed by scroll. Wide frames are in `assets/walk/` (1600×900), tall ones in `assets/walk-p/` (720×1280), 241 each. Segments: walk / hold (70) / finale (120) / dash.
   - Three screens pop out (`.pop.d1`, `.d2`, `.d3`):
     - **d1:** the customer path.
     - **d2** (`js/demo2.js`): a WhatsApp order chat (Maison Sable) next to an n8n-style flow that runs by itself: order understood → stock out / invoice / social post → butter reorder / monthly report.
     - **d3** (`js/demo3.js`): the AI slop fix slider. The left side is a deliberately broken AI site ("SableAI™"); the right side is a restrained editorial rebuild ("Out of the oven at seven. On your desk by eight."). Below it are four meters: loads in / Google speed score / easy to read for everyone / sounds like.
6. **Finale** (`js/finale.js`, three.js): on the approach, the wall dots draw the phones' outlines; the iPhone and Galaxy rise into them, spin once more up close, then burst into render-quality dots.
7. **"Your turn."** `#turn`: the same wall dots write it during the dash. Those exact dots become live carried dots in the page field (`getTurnPlan` in `js/shapes.js`).
8. **Console** `#console` (`js/console.js` + main.js stages): the dots draw "every how needs a valid why", then a bubble, three layouts, a sketch and dense outlines. The glass box fuses, the dots blast out with the `form` ripple, and it becomes the real form.
   - Small card form: needs chips, "When" select, story, contact.
   - Full form `.cf-main`.
   - Thank-you screen.

**Engine bits**
- `js/main.js`: the dot field canvas (16 px grid), pointer, the three ripples (`rippled` Set), trails, carried dots, the console dot stages.
- `js/grid.js`: the shared `state`.
- `js/pace.js`: the wheel speed governor (cap about 0.022 × screen height per frame, slower near beats, queue ≤ 1.2 screens) and the touch settle onto beats.
- `js/shapes.js`: the dot forms (`gather`, `turn`).
- `js/haptics.js`: vibration only after user activation.
- **Hallway data in `screens.json`** (both folders): besides the frames, it holds the `field` homography, `draw` (the dots of frame 1) and `wall` (the wall dots at the finale frame). **If the hallway is ever re-rendered in Blender, these must be re-extracted or the dot hand-offs break.**

---

## 4. Open items (already known)

1. **Native "When" dropdown** in the console's small form (`.cs-when select`). It opens the browser's plain OS menu: blue highlight, square, right-aligned, off-brand (Wajih's screenshot, 16 Dec). Replace it with a custom listbox in the site's style: keyboard (arrows, Enter, Esc, type-ahead), screen reader roles, a touch-friendly size, closes on outside tap, works inside the console's transforms. Check the full form for any other native controls too.
2. **Wording review part 3:** "Your turn.", the console narration, the small form, the full form, the thank-you screen, every error message. Then part 4 if needed. Show him the lines in context, one screen at a time; he refines.
3. **Tag `v3-final`** only after the wording is final.
4. **Phone model licences.** The iPhone 18 Pro Max and Galaxy S26 Ultra models in `assets/phones-unverified/` are unverified, local only and git-ignored. They must be replaced by licensed models before any public hosting.
5. **CREDITS.md is stale.** The hallway rows still name `assets/hall/` and `assets/hall-p/`; those were removed, and the renders are now `assets/walk/` and `assets/walk-p/`. Check the HDRI row against what's actually loaded.
6. **The audit test lead** in `_incoming/leads.jsonl` is marked "AUDIT TEST from Claude"; Wajih deletes that line.
7. **Hosting and backend:** not decided. He wants a free host to test on his iPhone. The real `/api/lead` backend (where leads go, notifications) comes with that. Follow the legal/company rule: act only once 100% sure.
8. **Reduced motion:** the code keeps things static, but it has never been tested end to end.

---

## 5. The audit (the mission of this chat)

Go section by section and category by category. For each finding:
- Reproduce it.
- Measure it (numbers: ms, MB, px, fps).
- Say what the visitor would actually see.
- Propose the fix, with a demo first if it's visual.
- After his OK: build it small, test it yourself, get his hard refresh, then commit.

Log anything minor instead of stopping for it. Start by sending him the audit plan as a short list and let him reorder it.

**A. Performance (make it faster)**
- **First load weight:** what loads before the hero is usable (fonts, three.js 952 KB vendor, the HDRI folder at 5.7 MB, the phone GLBs at 2.2 MB, 241 WebP frames at 15 MB wide / 7.7 MB tall). Lazy-load everything below the fold; load hallway frames progressively, nearest first; never block the hero.
- **Memory on phones:** how many decoded frames/ImageBitmaps are alive at once. Cap and evict. Watch for iOS Safari tab crashes on big canvases.
- **Frame time:** profile the main loop on desktop, with the CPU throttled 4×, and at phone size.
  - Look for allocations every frame (e.g. new `Path2D` objects each frame in the console stages) and GC churn.
  - Check the dot count on big screens (2560×1440 at DPR 2).
  - Check that the loop and three.js idle when offscreen or the tab is hidden.
- **Big gap when the tab comes back:** cap delta-time so nothing jumps.
- **Layout thrash:** no `getBoundingClientRect` or style reads inside hot loops after writes.
- **Lighthouse / Core Web Vitals:** LCP, CLS (fonts, pins), INP (form, dropdown).

**B. Scroll and pins (what can go wrong)**
- **The governor (`pace.js`)** with every input:
  - macOS trackpad inertia and high-resolution mice.
  - Keyboard: Space, PageDown, End, arrows.
  - Dragging the scrollbar, Ctrl+zoom, find-in-page, the nav jumps, browser back/forward.
  - It must never fight the visitor or feel stuck.
- **Reload mid-page and scroll restoration:** landing in the middle of the hallway, the finale or the console must show the correct state immediately (dots, frames, phones, form).
- **Resize or rotate mid-section:** the `hallGeo`, `turnPlan` and console target caches must rebuild without jumps.
- **iOS Safari:** the address bar collapsing changes the viewport height (svh/lvh vs innerHeight). Pins must not jump. Check touch settle, momentum scrolling and WebGL context loss.

**C. Browsers and devices**
- Chrome, Edge, Firefox and Safari (macOS and iOS).
- Android Chrome on his Galaxy S23 over wireless debugging, and an iPhone once it's hosted.
- Screen sizes from 360 px wide phones to 2560×1440, including his laptop's scaled window. Phones in landscape.
- No-WebGL fallback for the phones.

**D. Accessibility**
- Keyboard-only path through the whole page: focus order, visible focus, no traps inside pins, skip to the form.
- Screen reader: what's announced for the canvases (`aria-hidden`), the steps list, the demos, the form (labels, errors via `aria-live`, the success state).
- Contrast of the pale and muted text on petrol, and of the pink.
- Reduced motion end to end: static but complete, nothing missing.

**E. The form and leads**
- Validation messages and wording, required fields, very long input, emoji and pasted text, double submit, offline or server down, slow network, the 429 rate limit.
- Bot traps still work.
- Nothing personal ever goes in a URL.
- Contact type handling (email, phone, WhatsApp).

**F. Robustness**
- Errors in the console during a full slow and fast sweep, both directions.
- Failed resource loads: one hallway frame missing, the GLB failing, fonts blocked. Each must degrade gracefully.
- Event listeners and three.js resources disposed; no leaks after long sessions.
- Haptics never throw.

**G. Polish and SEO**
- Meta title and description, Open Graph image, `lang`, favicon sizes, `robots`, a sitemap for when it's hosted.
- What shows with JS off.
- No external requests at all (currently true: keep it).

**H. Copy:** the wording review in item 2 (wording review part 3).

Known good, as of 16 Dec:
- Full desktop sweep 0 → 20075 px and back: no errors, no failed resources, no external requests.
- The governor caps a 4000 px flick and slows near beats.
- Nav jumps land correctly.
- Mobile 375×812 walkthrough fits.
- Test lead accepted.
- The three ripples fire once each.

---

## 6. Sanity check (answer these from the files before anything else)

1. Branch and latest commit (hash and message)?
2. The local server's command, port, and where leads are saved?
3. The site's palette, and where the accent colour is allowed to appear?
4. Which three moments ripple the dot field, and how often?
5. What are the dots' three rules (building material, consistency, timing)?
6. What's in `screens.json` besides the frames, and what must happen if the hallway is re-rendered?
7. Can the phone models go public? Why or why not?
8. What business do the demos on screens 2 and 3 use, and what's never allowed in demos?
9. What's open item 1 (native dropdown), and what must its replacement handle?
10. When does the `v3-final` tag happen?
11. How many instructions per message, and when may you write a prompt for another model?
