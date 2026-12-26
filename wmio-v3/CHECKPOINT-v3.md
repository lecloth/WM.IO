# WM.IO v3 · handout for a new chat · 26 Dec 2026

You're picking up Wajih's studio website **WM.IO**. You are its **lead designer and builder** (his words): your ideas are welcome, earlier work is a draft, and he wants "ultimate homogenous solid serious quality".

The site is built from top to bottom and he loves how it looks. What's left is **the words, the finishing touches and the launch**.

Before anything else: read this whole file, then answer the **sanity check** at the bottom from this file and the repo. Wajih checks your answers with the old chat. Don't plan, build or test until he says go.

---

## 1. Working agreement (follow all of it)

**Talking to him**
- Short. He won't read walls of text: a few plain lines, then the one thing he has to do, at the very bottom.
- Direct, no padding, no jargon. Say what you did, what you checked, and what you didn't check.
- When he gives an instruction, say plainly whether you agree and why.
- When he's deciding: 2 or 3 options, your pick and why, then pros and cons of each. No "X over Y" comparisons.
- He can't describe a look, so don't ask him to. **Show pictures side by side and he points.**
- If an idea is yours, say so. If you use a new file name or method, say it's new.
- Raise a problem once, briefly. Don't invent problems.
- No ASCII boxes. Grey blocks only for things he pastes.

**One step at a time (hard rules)**
- One instruction per message. Wait for the result. Never pre-write the next step.
- One piece at a time: pictures first → he points → small build of just that piece. When he says "keep cooking", build the piece, test it, and show it.
- Never write a prompt for another model until he clearly asks.

**Build and check**
- Technical calls are yours: decide, with a one-line why. Taste calls are his.
- Quality never drops for speed: same pixel ratio, dots, image quality and frame rate.
- Do it yourself when you have the tools. If something is blocked, ask him to approve, then retry.
- Test it yourself first, then he looks, then he commits.
- Every task ends with one block for **his PowerShell** (say laptop or desktop, and "the git window, not the one running the site"): `cd`, `git add` with **named files**, `git commit -m "…"`, `git push`, `git status -s .`
- He pastes everything it prints and you verify it. "Done" isn't enough. If he forgets to paste, check the repo yourself before moving on.
- Never `git add .`. No placeholders to fill in. No `hostname` lines. Don't suggest Tailscale.
- Check JS as modules: `node --input-type=module --check < file.js`
- Legal, hosting and launch steps: only once 100% sure.
- When a chat ends, rewrite this file fresh: only what's true then, never mid-chat.

---

## 2. The words (this is where he's hardest to please, and he's right)

He called the visuals **S tier** and the text **"a solid C"**. After several rounds, this is the formula he landed on:

> **Big idea, small example.** The big line is about us and is true for any business. The small line is the example.

If a stranger skips the example completely, they still get what we do.

**Rules, each one from something he rejected:**
- **Assume no context.** Nobody knows our story. Say what it is first, joke second.
- **No film-trailer confidence.** Rejected: "Nobody leaves without a croissant." His words: "very AI", "kind of heavy", "weird confidence".
- **No unexplained numbers.** Rejected: 196, then 150, "52 people", "gone at 10:04".
- **No jargon.** Rejected: "till". He didn't know the word, so visitors won't either.
- **Nothing that makes us sound lazy.** Rejected: "pick the easiest".
- **Very few words.** "Too much reading, it's almost impossible in the attention economy." Think Feynman: clear, short, obvious.
- **The test:** would a person say this out loud to a stranger? If not, rewrite it. If he says a line his own way, use his words.
- **Keep the jokes he liked:** "Our logo's broken. Run your cursor over it." · "(or maybe it will)" · "We take it personally." · "You complain, we ask annoying questions." · "Nobody wants to count croissants at 5 a.m." · "The bride, and five friends" · "Nour, if she shows up" · "Fringe. She's sure." · "NO NUTS this time" · "Don't go anywhere. (Sorry.)" · "He's asleep. For now." · "Room to complain properly." · the talk about the contact form (Fourteen. …Four?).
- **The third sign's words are locked** ("sign 3 is good, do not change it").
- Only fictional businesses. Never his real clients. The two exceptions he asked for are Midnight Club and his four cats.
- No Arabic text in the demos.

---

## 3. Where everything is

- **Folder:** `C:\wajih-mansouri-studio - review\wmio-v3`, and nothing outside it. The parent folder is old history: don't touch it.
- **Repo:** https://github.com/lecloth/WM.IO.git, branch **`v3`**. The git root is the parent folder. **The repo is public**, so nothing private goes in it, this file included.
- **State:** everything described here is in the commit that also brought this file ("Big idea and small example, …"). The one before it is `473b263` (the new ending).
- **Run it:** in his PowerShell, `cd "C:\wajih-mansouri-studio - review\wmio-v3"`, then `python serve.py`, then http://localhost:8080. Ctrl+C stops it. After a change to `serve.py`, it has to be restarted.
- **Live test link:** https://wmio-studio.pages.dev still shows the **old** site.
- **Never in git, on his laptop only:**
  - `_incoming/`: working files. The useful ones:
    - `_incoming/checks/`: the test scripts of the last chat
    - `_incoming/midnight-front/`: an idea for Midnight Club, see section 6
    - `_incoming/CHECKPOINT-v3-archive.md`: the older handout, for the history
    - `_incoming/deploy-v3/` is **out of date: don't upload it**
  - `assets/phones-unverified/`: the iPhone and Galaxy models (see section 6).
- **His machines:** laptop ASUS G14 (the browser sees 1440 wide at pixel density 2, 120 Hz), desktop with a 4080 for renders, phone Galaxy S23.

---

## 4. The site, top to bottom

One material tells the whole story: **the dots**. Petrol night background, pale text, Inter Tight. **Pink only where the visitor touches.** The dots build while you're still scrolling, never in front of a still screen. One set of dots, on a 16 px grid. Exactly three ripples per visit (`gather`, `turn`, `form`).

| # | What you see | Files |
|---|---|---|
| 1 | **Top.** "Tell us what's broken. We'll build the fix." The logo is broken into nine pieces; touch them and they mend. | `opening.js`, `main.js` |
| 2 | **Here's how we work**, with a bakery as the example. "We_" and a drum that turns: listen, compare, design, build, improve, simplify, deliver. Each step has a big line (`BIG`), a dot picture, and a small line (`SMALL`). The big button can be pressed. | `steps.js` (words), `opening.js` (pictures) |
| 3 | **The street** builds itself out of the dots, then you walk it. It's a Blender render, scrubbed by scroll. Three live signs: *Open 24/7* (salon, booking), *No more typing up orders* (bakery, automation), *Made by AI in a minute. It shows.* (the slider). Midnight Club and the cats are easter eggs: names hidden in signs, no counter. | `hall.js`, `walk.js`, `demo1-3.js`, `tools/street/` |
| 4 | **The phones**, iPhone and Galaxy in 3D. First job: somebody's stuck in a lift, press the yellow button, the technician wakes up. They turn to show their backs, then come round with the second job, **social media**: an ad for the bakery. Press Order and orders land on the baker's phone. | `finale.js`, `phones.js` |
| 5 | **The city turns back into dots**, which write "Your turn." | `shapes.js`, `main.js` |
| 6 | **The ending** ("genius FUCKING GENIUS"). A talk about a contact form nobody fills in → it gets designed → the parts drop into place → it turns to face you, and it's the real form. | `console.js` |
| 7 | **A wrong address** gets a 404 page: the 0 is a moon with Zitouni in front of it. His eyes follow the cursor; click him and he closes them. | `404.html`, `lost.js` |

Also there: the link picture and the icons (`assets/share/`), and links ending in `/#contact`, `/#how` or `/#what` land in the right place.

**What we sell, as the site says it:** websites, booking, apps, automation (orders, stock, invoices), redesigning AI slop, and social media (posts, videos, ads). First talk free, one price, one deadline.

---

## 5. How it works inside

- **`clock.js`** is the only loop. `<main id="top">` is one fixed layer that it slides. Every scene draws from **`state.y`**, never from the scroll position.
- **`pace.js`** makes `state.y` follow the scroll at a capped speed: 2.4 screens a second, slower near each stop. **One push, one stop.** Jumps of more than 6 screens fast-forward in about 2 s. Turning a phone keeps your place.
- **Stops** (`state.beats`): how we work 9, gather 1, street built 1, street and phones 6 (three signs, lift, backs, ad), city 1, turn 1, ending 4.
- **Slow zones** (`state.zones`): street building 0.45, walking 0.31, phones 0.5, "Your turn." 0.5.
- **The phones' timeline** is `FT` in `hall.js`, in units of `FIN` (330): rise 19, front 36, turn 72, drift 114, end 150, face 194, gone 268.
- **Real phones or ours:** `phones.js` looks for the two model files. If they're missing, it draws our own two phones instead (their backs light up like a lift's display). Nothing breaks either way.
- **Phones held upright** get narrower street pictures (`assets/street-phone/`), and nothing heavy loads before the first scroll.
- **If you change a word on a sign:** run `python tools/street/boards.py`. It reprints the signs you see from a distance.
- **If the headline or the street changes:** run `python tools/street/share.py` for the link picture.
- **The bakery's yellow font** (`gabarito-dough-700.woff2`) only holds the letters it uses. New letters mean cutting it again.

**Testing**
- In the page: `const {state} = await import('/js/grid.js'); state.jump = true; scrollTo(0, y)` lands at once. `state.beats.steps()` and the others give the positions.
- **Your own container** is the best place to test: clone the repo, run `serve.py`, use Playwright with Chrome. The phone models aren't in the repo; bring them in from the laptop. The scripts in `_incoming/checks/` show how. Your server stops between messages: start it again.
- **The browser pane on his laptop** runs at about 30 frames a second when it's hidden. Don't trust its smoothness then. Measure the time per frame instead (`onFrame` at order -1 and 99): it's about 2 to 3 ms now.
- **Sending files to the laptop:** a file you haven't read there is refused. Stage it, compare it with the last commit, then send it with its `mtimeMs`. You can't delete files there. Pictures sent this way get a hidden "made with Claude" label; he knows.
- Sizes to check: 1440×767, 390×844, 844×390, 375×600, 820×1180, 1024×768, 2560×1080.

---

## 6. What's left, in order

1. **He reads the new words on the real site.** He pointed at the "big idea, small example" version and fixed one line, but he has only seen it in pictures. The lines are Claude's: if one sounds like AI, ask how he'd say it and use that.
2. **The same check for the rest of the words:** the signs (not the third), the phones, the ending. Show the lines in pictures, one screen at a time.
3. **How people reach us.** Two things only he can answer: who receives the messages from the form (the real `/api/lead` doesn't exist yet, `serve.py` only stands in for it), and whether there should be another way to write to us. Today there's no footer and no contact detail anywhere.
4. **Keyboard and screen readers, from top to bottom.** Not tested. Known risk: tabbing to something off screen doesn't bring it into view, because the page is one fixed layer. Reduced motion was only checked on the ending and the 404 page.
5. **Clean-up with `git rm`** (about 30 MB nobody loads): `assets/walk`, `assets/walk-p`, `assets/hdri`, `tools/hall`, `vendor/three/addons/loaders/HDRLoader.js`. Check again that nothing uses them. Keep `GLTFLoader`, `meshopt_decoder` and `addons/utils`: the phone models need them.
6. **The phones' licence.** The iPhone file's own data names a company that sells phone models, so the person who put it on Sketchfab probably didn't own it. He has said the licences are settled, and he was told about this. **Don't put those two files online until he confirms it.** Without them the page shows our own phones, but he clearly prefers the real ones, so a licensed pair would be the best fix.
7. **The big render, at the very end** (`POLISH.md`), on the 4080, overnight:
   - cuter cats ("they look like cheap polygons"), one cat first so he can point at it
   - Midnight Club more visible ("this is all you get")
   - the doubled edges there when you stop between two signs
   - Claude's idea, **he hasn't seen it yet**: a stop facing the club, with the four cats in front of the open door. A rough test picture is in `_incoming/midnight-front/`. It looks very promising: show it to him first.
8. **Launch:** the "On launch day" list in `POLISH.md`, a fresh clean copy to upload, a test on his S23, his own full check ("i will check everything else on the end"), then the tag `v3-final`.

---

## 7. What he loves, what he doesn't

**Loves:** the dots. The croissant. The street ("that's actually fucking insane"). The cats. The interactive bits ("S tier"). The ending. The real phones, front and back. Everything assembling itself. Smooth transitions between scenes.

**Doesn't:** endless scrolling, so it has to be paced. Anything vague. Names and numbers that come out of nowhere. Text that sounds like AI. Phones that aren't real. Being asked to imagine something instead of seeing it.

---

## 8. Sanity check (answer these before anything else)

1. Which folder do you work in, which branch, and what must you never touch?
2. What's the formula for the words, and what are the two lines on every step?
3. Name four things he rejected in the text, and why.
4. Which words on the site are locked?
5. What happens on the phones, from the moment they appear to the moment they leave?
6. What does the page do when the two phone models aren't there, and why does that matter for the launch?
7. What are the dots' rules, and when is pink allowed?
8. What is `state.y`, and what does "one push, one stop" mean?
9. You change a word on the second sign. What else do you have to run, and why?
10. What does every task end with, and what do you do when he only says "done"?
11. What's the first thing left to do, and which two questions can only he answer?
12. What waits for the very end, and what has he not seen yet?
