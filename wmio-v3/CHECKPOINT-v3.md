# WM.IO v3 · handout for a new chat · 24 Dec 2026

You are picking up Wajih's studio website **WM.IO**, "a design and engineering studio". The site is built and works end to end. Your job is to **refine it until it is impossibly smooth and unmistakably crafted**, and you have full freedom to do that: nothing is off limits (see section 2).

Before anything else: read this whole file, then answer the **sanity check** at the bottom from this file and the repo. Wajih verifies your answers with the old chat. Don't plan, build, test or write any prompt until he says go.

---

## 1. Working agreement (how Wajih works; follow all of it)

**Talking to him**
- Conversational, direct, no padding. Short explanation first, then the answer. Lead with the action.
- When he's deciding: 2–3 options, recommend one and say why it's best on its own merits, then pros and cons of each. No "X over Y" pairwise comparisons.
- When he gives an instruction or rule, say plainly whether you agree or disagree and why.
- Flag flaws directly, once. Don't invent problems.
- He can't describe a look, so don't ask him to. Show distinct options side by side and he points.
- If an idea is yours (or another model's), say so up front. Never pass it off as agreed or as his. His own ideas are suggestions, not fixed truth: push back when a better path exists.
- No walls of text for him to review. He reviews hands-on: on the screen, on the phone.
- No ASCII "YOUR TURN" boxes. Grey code blocks only for things he pastes or runs.
- When you mention a numbered item, add what it is in brackets, e.g. "item 3 (the step cards)".
- Real-life examples and numbers beat analogies when you explain something.

**One step at a time (HARD RULES)**
- One instruction per message. Wait for its result, then the next. Never pre-write the following step or prompt.
- Never write a prompt for Claude Code or another model until he clearly says to. Explain → agree → then the prompt.
- Before each task, check the plan is still the best path. If a clearly better path exists, flag it with options and a recommendation first.
- Never build several pieces in one big run. Demo in chat first → he points and refines → small build of just that piece.
- If you adopt a new naming scheme, file or method, flag it as new up front.

**Build and verify**
- You take the technical calls: decide and give a one-line why. Bring him only taste/design calls, or choices that would cost quality or look. Extra work is fine; never a shortcut that hurts quality or look.
- Design and a seamless experience are core, never minor. Real minor details (rare edge cases) never stop work: make the simplest sound call or log it.
- Quality never drops to win speed: no lower pixel ratio, no fewer dots, no lower image quality, no lower frame rate.
- Do it yourself when you have the tools (edit files through the device bridge, test in the browser pane). If a write or folder access is blocked, ask him to approve and retry yourself.
- Test it yourself first, then he hard-refreshes (Ctrl+Shift+R) and looks.
- Stickler on verification: he pastes the **full** terminal/git output and you check it before moving on. "Done" isn't enough.
- Every task ends with what to do with the result: the file saved, then the exact `git add` / `git commit -m "…"` / `git push`, saying where it runs ("your PowerShell"). No placeholders like `<port>` anywhere: ask for the data, then give the finished command.
- Say where every block goes ("your PowerShell", "Claude Code") and, for Claude Code or a chat, whether it's the same session or a new one. Say when to start or close something.
- Claude Code briefs: start with a sanity check it answers from the files and then stops; recommend **high effort**; anything Wajih must do goes at the very bottom of its messages, in one block. When Claude Code reports, give Wajih a super-brief bullet summary first, then the calls. He pastes git output to the chat (not to Claude Code); you verify it and give him a one-line confirmation to send Claude Code.
- Before any safety/config change: say what the current rule protects and must keep allowing, and everything else the change touches; prove it with a harmless test.
- Syntax-check JS as modules: `node --input-type=module --check < file.js`. Plain `node --check` let a broken file through once.
- No `hostname` lines in command blocks. Don't suggest Tailscale.

**Taste rules he set**
- Avoid the recognisable AI-made look (navy-to-violet glows, pill buttons, glassy blobs, generic dashboards, filler copy). Unique, not alien. Text readable in light and dark.
- Solve empty space with design principles (proportion, rhythm, alignment), never with filler. Near-empty "lazy minimalism" makes him anxious; stuffing space is just as bad.
- Copy comes from his own voice: direct, human, no buzzwords. Keep every joke he approved. No Arabic text in demos.
- Demos use fictional businesses only (Maison Sable, a bakery; Atelier Vela, a salon). Never his real past builds or client names.
- When this chat ends, write a fresh lean checkpoint (only what's true then) for the next one; never mid-chat.

---

## 2. Your mandate: what we want to reach

**The goal:** a site that wins a client's trust in the first seconds, through sleek, premium design and one continuous story told with a single material (the dots). It must feel **impossibly smooth** on every screen, and every element must look deliberately made for this studio, never like a template.

**Who it's for and what it says** (his words and decisions):
- The studio fixes and builds: "Tell us what's broken. We'll build the fix." It designs backwards: from what the customer lives and feels, back to the design and the engineering.
- Five capabilities: Web and portals · Mobile apps · Operations systems · Workflow automation · AI slop fix. Three steps: free first call → paid blueprint → fixed-price build. Voice: "direct with the builder". Benchmark line: "Client comes first. Solving the problem cleanly is our only benchmark."
- Why pick them, in his words: "We take it personal, our work defines us as a human being, we investigate and we love solving puzzles", especially puzzles that make money and make someone happy.

**Your freedom: nothing is off limits.** You may rethink the scroll technique, the pacing, the choreography of any scene, the structure and order of sections, the copy, the visuals, the cards and the screens. Two things stay fixed:
- **The method:** demo first, side-by-side options, his pick, small builds, measured.
- **His standards:** quality never drops, no AI look, empty space solved with design.

What he has loved so far is a strong signal (section 6), not a cage. If you'd change something he loved, say so and show why.

**His latest feedback (24 Dec), the starting point:**
1. **It's rough around the edges.**
2. **"People don't know what's moving and what's not."**
3. **"Sometimes one scroll just speeds up everything so quickly."**
4. **"What shows on the menu and boards seems generic and very AI-like."** The "menu" is the example cards in How we work (the 7-verb drum). The "boards" are most likely the hallway screens and demos. Confirm with him which ones he means.

The old chat's read on each, marked as **its own hypotheses**: test them, don't trust them.
- (3) comes from the chase (section 5). The clock follows the scroll with a 60 ms ease up to 2.4 screens a second, so a flick keeps the story moving after the hand stops. The phones and "Your turn." run at half speed while the parts around them run at full, so the pace changes under the same hand. Big jumps (more than 6 screens) fast-forward in about 2 s. Outside the story there's no cap at all. Cause and effect aren't consistent.
- (2): nothing signals when the page is pinned (scrolling drives a scene) versus scrolling normally. Interactive bits (the booking demo on the phone, the screen 2 flow, the screen 3 slider, the form) look like animation, and some animation looks interactive.
- (4): the step cards use slogan-like key/value lines ("time back → to chase new markets", "result → won't break on you") and placeholder visuals (skeleton boxes, four identical full bars saying "pass", a grey bar chart). The fix discussed: each card becomes a real artifact of one fictional project, specific and true to its step (the actual first message, real sketches with the losers crossed out, a designed screen with notes, a test log with real numbers, the interaction itself, the cut list with reasons, the result). Show 2–3 directions side by side first.

---

## 3. Where everything is

- **Folder to work in:** `C:\wajih-mansouri-studio - review\wmio-v3`. Through the device bridge it's `$HOME/mnt/wajih-mansouri-studio - review/wmio-v3`. This is the folder Wajih gives you access to.
- **Repo:** https://github.com/lecloth/WM.IO.git, branch **`v3`**. The git root is the parent folder `C:\wajih-mansouri-studio - review`, so paths in git show as `wmio-v3/…`.
- **Don't touch the parent folder.** It holds the old "Take 2" build (`site/`, `src/`, `tools/`, `STATE.md`, `STUDIO_BRIEF.md`) and some untracked leftovers (`.wrangler/`, `node_modules/`, `REVIEW-GEMINI.md`, a stray file named like a commit message, "tep 5: executive work-slip close…"). It's history.
- **Latest commit:** `5211c5d` "Audit 6 …". Nothing has been committed after it (checked 24 Dec).
- **Uncommitted in the working tree:** piece 1 (the dots) of the performance pass, in `js/main.js` (about +80/−50 lines), `js/grid.js` and `js/console.js`. It's built and measured, but **not proven and not committed** (section 4). Don't `git add .`: commit only what you've verified.
- **Run it locally:** in his PowerShell, `cd "C:\wajih-mansouri-studio - review\wmio-v3"`, then `python serve.py`, then open http://localhost:8080.
  - The server sends no-cache headers and queues 128 connections.
  - Ctrl+C in that window stops it, which has happened by accident once. If the browser says "connection refused", ask him to start it again.
  - `POST /api/lead` is a local stand-in for the backend: 5 per 10 min per IP, a honeypot field `company`, a speed trap `elapsed` < 2.5 s, and it appends to `_incoming/leads.jsonl`.
- **Live test link:** https://wmio-studio.pages.dev (Cloudflare Pages project `wmio-studio`, on his account; wrangler is already logged in).
  - **Deploy a clean copy, never the project folder.** Copy `index.html`, `favicon.svg`, `css/`, `js/`, `assets/`, `vendor/` into `_incoming/deploy/` and add a `_headers` file containing `/*` and `  X-Robots-Tag: noindex`. Then, in his PowerShell, from `wmio-v3`:

    ```
    npx.cmd wrangler@latest pages deploy "_incoming\deploy" --project-name wmio-studio --branch main
    ```

    Use `npx.cmd`, not `npx` (PowerShell blocks the plain one).
  - Upload directly, not through GitHub: the phone models and `hall_env.hdr` are git-ignored, so a GitHub-linked deploy would arrive without them.
  - The form can't send there (405); the real backend doesn't exist yet.
- **Git-ignored:**
  - `_incoming/`: audit tools and reports, the deploy copy, `phone-lab.html`, `leads.jsonl`, a moved `pycache-leftover/`.
  - `assets/phones-unverified/`: `iphone18.glb`, `s26.glb`. Wajih says their licences are settled; the folder name is historical.
  - The `.blend` and `hall_env.hdr` render files.
  - `wmio-v3/.gitignore` itself adds `.wrangler/` and `__pycache__/`.
- **Testing tools:**
  - **The built-in browser pane on his laptop.** Good for correctness and screenshots. It's throttled to 2–35 frames a second whenever it's hidden, so **never trust timings from it**.
    - In the page, `await import('/js/grid.js')` gives you `state` (`state.y` is the clock, `state.beats.<section>()` gives the beats' scroll positions, `state.zones` lists the slow zones, and `state.jump = true` before a `scrollTo` makes the clock land at once).
    - For phone size, use `resize_window` preset `mobile` and **reset to `desktop` afterwards**.
    - Wait for real frames (`requestAnimationFrame` ×3) before reading or screenshotting.
  - **Claude Code on his PC** for anything performance: puppeteer-core with his installed Chrome. The harness is in `_incoming/audit/scripts/` and re-runnable. The report `_incoming/audit/AUDIT-REPORT.md` holds the 15-finding "before" plus an "After Audit 2" section. Keep `_incoming/audit/node_modules`.
  - **`_incoming/phone-lab.html`:** a standalone demo of three phone choreographies with the real models (the hero three-quarter is the one he chose).
- **His devices:**
  - Laptop: an ASUS G14 (RTX 5060), screen 2880×1800 at 200%. The browser sees a 1440-wide window at pixel density 2, 120 Hz, so the frame budget is 8.3 ms.
  - A Galaxy S23 (Android; test over wireless debugging, ask him for IP:port).
  - His girlfriend's iPhone, which is who the live link was for.

---

## 4. The work so far (this audit chat, 16–17 Dec)

| commit | what it did |
|---|---|
| `56b2c7f` Audit 1 | The small card's native "When" menu became a **segmented bar** in the same box; arrow keys and screen-reader radio roles for both "When" groups; focus ring on chips; a guard that shrinks the bar's text if a font makes it too wide; full-height tap area on phones. The small card now says "Exploring", matching the full form (for the wording review). |
| `8bb5e86` Audit 2 | **One master frame**, `js/clock.js`: every scene draws in one loop, from one scroll value. The page and the canvases had been a frame apart in 81–97% of frames; now 0% (measured). |
| `72a944a` Audit 3 | **A fixed stage**: `<main id="top">` is one fixed layer the clock slides. The body keeps the page height, so the scrollbar, keys and touch stay native. The five pins are held by the clock instead of `position:sticky`, and every scene reads `state.y`. |
| `3f28296` Audit 4 | **The chase** (`js/pace.js`): the clock follows the scroll at a capped speed for every input (details in section 5). Space pressed fast went from 10/19 beats seen to 19/19; End from 0/19 to a fast-forward through every scene in order. |
| `bbbc103` Audit 5 | **The phones, hero three-quarter**: a longer finale, the turn to three-quarter with a tilt, a push-in capped at 84% of the screen height, and a drift across the back. An idle **warm-up** render removed the 145–571 ms freeze on arrival. The phones **dissolve** into their dots over 380 ms. **"Your turn."** got the phones' half-speed zone. |
| `5211c5d` Audit 6 | **The growing box made cheaper**: the sheet's big shadow is on its own moved layer, the card and corners are measured once, an unused per-frame measurement is gone, and the width no longer runs under the scrollbar. Dark scrollbars on the page and the form (`color-scheme: dark`). `serve.py` queue raised to 128. New `wmio-v3/.gitignore`. |

**After that: the Claude Code performance pass, status unknown here.** On 17 Dec, Claude Code got a brief for 7 pieces, run one at a time, each measured before and after (at 1440×900 DPR 1, 2560×1440 DPR 2 and his real screen, at 1× and 4× CPU) and pixel-diffed against frozen-time captures:
1. Dots, target 3 ms a frame or less at 2560×1440 DPR 2. Sprites are allowed only with edge-only differences, max 6/255, plus 400% crops.
2. Hallway frames decoded off the main thread, in a window around the current frame.
3. Finale: loaded later, rendered only when something changes, warm-up kept.
4. Console: no layout reads after style writes, no per-frame objects.
5. Everything else per frame, plus fixing the stale "pace 0" comment in `clock.js`.
6. First load.
7. Proven-dead code.

**Where it stopped: piece 1 (the dots) is built, measured, not proven, not committed.**
- **The approach:** the same `arc` calls as before (no sprites). Nothing is allocated per frame: each group of dots filled together goes into preallocated `Float64Array` buffers, and the fill styles that never change are written once.
- **The numbers so far** (`_incoming/audit/perf/dots/table.md`, before → after):
  - On his screen (1440×767 at pixel density 2, 1× CPU), the dots' own work at the form went from 5.1 to 2.1 ms a frame, and in the console from 4.0 to 2.8.
  - Sitting still at the form, CPU went from 679 to 390 ms a second (the dots alone from 491 to 232). Garbage-collection pauses went from 220 to 93 per sweep.
  - At 4× CPU on his screen, the form's frames went from 41.9 to 25 ms (p50).
  - The hero hardly moved: its p95 frame is about 75–84 ms both before and after, a separate cost worth finding.
- **Still missing:**
  - The 2560×1440 DPR 2 run (the 3 ms target).
  - The before/after pixel diff. Only a noise baseline exists, `diff-noise-17/`, two "before" captures compared with each other.
  - Claude Code's piece 1 report itself.
- **Your first job:** prove piece 1. Run the frozen-time pixel diff before and after (it should be 0, since the arcs are unchanged) and the 2560 run. Then have Wajih commit it as "Audit 7: …", or fix it. Then continue with pieces 2–7.

**Measured facts worth knowing** (from the audit, before the perf pass):
- **The dot field is the main cost.** It redraws every dot every frame (about 5,400 at 1440 wide, about 15,000 at 2560) as `arc` + `fill`, with per-dot colour strings for the hot dots. That's 3.8 ms a frame at 1440 DPR 1 and 11–18 ms at 2560 DPR 2, and 449–600 ms of CPU a second while nothing moves.
- **The finale loads up front:** about 2.3 s of main-thread blocking at load (HDR, PMREM, shaders). `hall.js` awaits `import('./finale.js')` before it even fetches its frames.
- **The hallway** requests all 240 frames at start (14.3 MB wide, 7.7 MB tall), decodes them on the main thread, and keeps about 414 MB decoded.
- **First load:** 22 MB and 290 requests on desktop. Lighthouse 70 desktop / 62 mobile.

---

## 5. The site as it stands

**Look:** "Petrol night + powder pink": a deep petrol background and pale text, with **pink only where the visitor touches or hovers**. Inter Tight (headlines and body) and JetBrains Mono (labels), self-hosted via `css/fonts.css`. The favicon is the wave mark.

**The rules he set for the dots:**
- The dots are the site's single building material. The hallway, the phones' outlines, "Your turn." and the console sketch are all drawn by the dots, refine into the real thing, and break back into dots.
- One set of dots, always ("ultimate consistency"). No ready-made copies hidden behind flying dots.
- Dots never wait for the visitor to stop and then form in front of a still screen. They build while the visitor is still scrolling towards them.
- The dot grid (16 px) is the measuring system: elements sit and space on it.
- Ripples are ear candy, exactly three once per visit: `gather` (the hallway drawing finishing), `turn` ("Your turn." forming) and `form` (the form building). Click ripples and the occasional idle ripple on the hero stay.

**The engine:**
- **`js/clock.js`**: the only loop. Each frame it runs its jobs in order:
  - the stage at order 2: `state.y = nextY(...)`, then it slides `<main id="top">` and holds the pins;
  - steps at 10, the hallway at 20, the console at 30;
  - the dots at 40, last, because they read what the other scenes set.

  `docTop()` in `grid.js` measures positions against the stage. It's still missing: tabbing to an off-screen element, and find-in-page, don't bring it into view, since the stage is a fixed layer.
- **`js/pace.js`, the chase.** The scroll position is where the visitor wants to be; `state.y` follows it.
  - **In the story:** up to SPEED 2.4 screens a second, slowing to 30% within 0.4 of a screen of each beat. Easing is 60 ms (35 ms on touch). The frame step is capped at 50 ms.
  - **Zones** (`state.zones`): `phones` and `turn` run at k 0.5, eased over a third of a screen.
  - **Big jumps** (more than 6 screens) fast-forward at one speed for about 2 s.
  - **The queue:** wheel, trackpad, Space, PageUp/PageDown and the arrow keys can't run more than 1.2 screens ahead (`preventDefault` + `scrollTo`). End, Home and scrollbar drags stay native and are chased.
  - **Instant landings:** nav links set `state.jump` and land at once; until the first input (or load + 300 ms) the clock snaps, so a reload restores in place.
  - **Touch:** the page settles onto a beat within 0.18 of a screen, 160 ms after scrolling stops.
  - **Reduced motion:** no chase.

  There are 20 beats in total: steps 7, gather 1, hallway 3 screens + 2 phones beats, turn 1, console 6. Wajih was asked whether End or a long scrollbar drag should fast-forward (what's built) or stop briefly at every beat (End would take about 8 s), and never answered.
- **`js/main.js`**: the dot field canvas, the pointer, the ripples (the `rippled` Set), trails, carried dots, and the console dot stages. **`js/grid.js`**: the shared `state`, the pins, `docTop`, `effScroll`. **`js/shapes.js`**: the gather and turn forms, and the turn zone. **`js/haptics.js`**: vibration only after user activation.

**The sections, in order** (`index.html`):
1. **Header** (`js/bar.js`): its backdrop goes solid on scroll; on phones it hides when you scroll down. Nav jumps via the `JUMP` map:
   - `#contact` goes to the console's end and focuses the story box;
   - `#what` goes to the first hallway screen;
   - `#how` goes to the steps;
   - `#top` goes to 0.

   No element actually has `id="what"` or `id="contact"`, so links shared with those hashes land at the top (audit finding 14).
2. **Hero**: "Tell us what's broken. We'll build the fix." The subline and intro are done (wording pass 1).
3. **How we work** (`js/steps.js`): "We_" plus a drum of seven verbs (understood, imagined, designed, built, tuned, refined, delivered), each with a definition and an **example card**. The cards follow one story, "one owner · one system": a quote, options, a wireframe, tests, the feel, the trim list, a dashboard. **This is the "menu" he finds generic.** Off screen, the drum keeps its count but skips its style writes.
4. **Gather**: the dots draw the hallway's first frame from the floor up, then hand over to the render.
5. **Hallway** (`js/hall.js`): Blender WebP frames scrubbed by scroll, wide in `assets/walk/` (1600×900) and tall in `assets/walk-p/` (720×1280), **240 frames each** (the 241st file is `screens.json`). Its timeline: walk, then a hold of 70 units at each screen, then the finale (FIN 200 units), then a dash. One unit is 1.6% of a screen of scroll. Three screens pop out:
   - **d1** (`js/demo1.js`): the customer path.
   - **d2** (`js/demo2.js`): a WhatsApp order chat for Maison Sable next to an n8n-style flow that runs by itself.
   - **d3** (`js/demo3.js`): the AI slop fix slider, a broken "SableAI™" site against a restrained rebuild, with four meters.

   `screens.json` holds the frames plus `field` (the floor-to-screen mapping), `draw` (frame 1's dots) and `wall` (the wall's dots at the finale). **If the hallway is ever re-rendered, these must be re-extracted, or the dot hand-offs break.**
6. **Finale** (`js/finale.js`, three.js). The phones' outlines are drawn by the wall's dots, then the iPhone and the Galaxy rise into them. Its timeline `FT` (in `hall.js`):

   | progress | what happens |
   |---|---|
   | 0–.095 | the outlines draw |
   | .095–.18 | the phones rise |
   | .18–.36 | front, with the **booking demo live**: book on the iPhone (Atelier Vela), and the Galaxy buzzes with the booking |
   | .36–.57 | the turn to three-quarter, with the tilt |
   | .57–.91 | the drift across the back while the camera closes in |
   | .915 | the burst into dots |

   The burst takes the phones' outline in any pose. The warm-up render runs at idle.
   - **On phones** the Galaxy sits behind the iPhone and is cut off by the right edge (audit finding 15). That's a design call still open: show phone-size layouts.
7. **"Your turn."**: written by the same wall dots during the dash; those exact dots become live carried dots (`getTurnPlan`). It has a half-speed zone.
8. **Console** (`js/console.js`), 850svh (7.5 screens of scroll).
   - **The build:** the dots draw "every how needs a valid why", a bubble, three layouts, a sketch and dense outlines. The glass fuses and the card turns to face you.
   - **The small form:** chips, the segmented "When" bar, the story box, contact fields.
   - **The growth:** the card grows into the full page. The sheet's shadow is on its own layer.
   - **The full form** `.cf-main`, then a thank-you screen.

---

## 6. Wajih's feedback log

**Loved:**
- The segmented "When" bar ("fucking clean").
- The one-loop fix ("beautiful").
- The **hero three-quarter** phones ("beautiful"). He wants to see the bodies, the backs and the texture: "the front is a screen, the body of the phones is the fun part."
- The phones as the wow moment overall ("floating phones are crazy, they need more screen time").

**Disliked or asked for:**
- **Scrolling:** fast scrolling used to skip whole scenes (fixed). It must "feel good to scroll, smooth, and every scene acts like we want it; we can't predict how the user will scroll".
- **The phones:** they snapped and spun too fast (fixed with the warm-up and the new choreography), and they vanished suddenly (fixed with the dissolve).
- **"Your turn."** disappeared too quickly after the slower phones (half-speed zone added).
- **The growing box** feels laggy and sluggish. He suggested lengthening it, it was tried, and he said it **made it worse** ("it was just a strategy from my side"), so it was reverted. The likely real cause is the dot field's cost on his screen (the perf pass).
- **The step cards and boards** are generic and AI-like, "random words just to get something done". He wants a better representation in both text and visuals.
- **Haptics:** "place them when you feel they fit, especially in the drum, felt and obvious". The browser facts to design around:
  - Android only vibrates after the visitor has tapped something once, so scrolling alone can't buzz before that.
  - iPhones have no web vibration API. A known trick (toggling a hidden `<input type="checkbox" switch>`) may tick them; test it.
  - Today's ticks are 4–30 ms (`tick(n)`), too subtle.
- **Never:** quality dropped to buy speed. "Do not change anything in quality."
- Overall: "impossibly smooth".

---

## 7. Open items and known issues

1. **Cards and boards redesign** (item 4 of his feedback): show 2–3 directions side by side, then build all seven cards; then the boards.
2. **Scroll feel** (items 2 and 3 of his feedback): predictable cause and effect, clear "pinned or moving" signals, a consistent pace.
3. **The perf pass:** prove and commit piece 1 (the dots, uncommitted in the working tree), then pieces 2–7 (section 4).
4. **Haptics:** placement and strength, the drum first (section 6).
5. **1d (the clock's last piece):** tabbing to off-screen elements and find-in-page with the fixed stage, nav-jump polish, and touch tuning on his S23.
6. **Phone-size phones layout:** the Galaxy is cut off at the right (finding 15).
7. **Wording review part 3:** "Your turn.", the console narration, the small form, the full form, the thank-you screen, every error message (and "Exploring" against "Just exploring"). Show the lines in context, one screen at a time. Part 4 if needed.
8. **Tag `v3-final`** only after the wording is final.
9. **Hosting and backend:** the test link is live. The real `/api/lead` backend (where leads go, notifications) isn't decided. The legal rule applies: act only once 100% sure.
10. **Reduced motion:** never tested end to end.
11. **CREDITS.md is stale:** the hallway rows still name `assets/hall/` and `assets/hall-p/`, and the HDRI row needs checking.
12. **The audit test lead** in `_incoming/leads.jsonl`, marked "AUDIT TEST from Claude": Wajih deletes that line.
13. **Accessibility logged in Audit 1:** the small form's name and contact fields have no label for screen readers; chips are small to tap on phones; the margin slider in d1 is the only remaining native control.
14. **Small things:**
    - An empty strip above the small card's "When" bar (the chips' box is sized for 3 rows but they fit in 2). That's an empty-space rule case.
    - The `hall.js` header comment still says `assets/hall/`.
    - A doubled position on reload, seen once and never reproduced: keep an eye out.
15. **Dead code proven by the audit:** `line()` and `txt()` in `console.js`, the non-baked branches in `hall.js`, `.pop-k`, `.pop-h`, `.pop-tag`, `.ph`, five font files never requested, and three copies of the projective maths.

---

## 8. Sanity check (answer these before anything else)

1. Which folder do you work in, which branch, what's the latest commit, and what uncommitted work is in the tree (what is it, and what's still missing before it can be committed)?
2. What is `state.y`, how does it differ from the browser's scroll position, and what are the chase's main numbers (top speed, near beats, zones, fast-forward, queue)?
3. How does the phones finale run now, from the outlines to the burst?
4. Which three moments ripple the dot field, and how often?
5. What are the dots' rules (the material, consistency, timing, the grid)?
6. How do you put a test version on the live link, and what must never be uploaded?
7. What happened when the growing box was lengthened, and what is its likely real cause?
8. What are Wajih's four points from 24 Dec?
9. Which demo businesses are allowed, and what's never allowed in demos?
10. How many instructions per message, and when may you write a prompt for another model?
11. What does "nothing is off limits" let you change, and what still applies?
