# For the very end

Parked on purpose, 25 December 2026. Everything here changes the street's pictures, so it's one job and one long render on the desktop's 4080, after the rest of the site is finished.

## Ready, waiting for the big render (26 December 2026)
1. **Cuter cats**, all four, with real fur (`tools/street/cats.py`).
2. **Midnight Club is a stop now**, between the bakery and the third sign: the name, the open door, and Bayouthi at his table. He looks at you, then away. `(=¬_¬=)`
3. **Grace Hopper's clock** over the red door. It runs backwards and it's right. The page puts the hands on.
4. **Doubled edges at Midnight Club:** gone in the rough test. Look once more with the real pictures.

The page works with the old pictures too: no stop, no clock, the old cats. Everything appears by itself when the new ones are in `assets/street`.

## Good to know
- **The opening moment** (the clock that winds back, `index.html` and `js/wind.js`) hides the heavy set-up. One round at least, 2.6 seconds at most, and any scroll, key or tap skips it.
- **The dots are drawn by the graphics card** (`js/dots.js`). Drawn the ordinary way, they alone made the page stutter on a sharp laptop screen.
- **Vibration** works on Android. iPhones don't let a website vibrate.

## On launch day

1. **The address.** The share tags at the top of `index.html` (`og:url` and `og:image`) say `wmio-studio.pages.dev`. Put the real address there, or the picture under a shared link won't show.
2. **What goes online.** The clean copy now also needs `404.html`, `favicon.ico` and `site.webmanifest`, next to `index.html`, `favicon.svg`, `css`, `js`, `assets` and `vendor`.
3. **The share picture.** After the big render, run `python tools/street/share.py` again, so the picture under the link is cut from the new street.
4. **The phones.** Wajih has the approval for the iPhone and Galaxy models (26 December 2026), so `assets/phones-unverified` goes into the clean copy. The files still stay out of git, because the repo is public.
