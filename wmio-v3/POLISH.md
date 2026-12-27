# For the very end

The street's big render is done and in the site (27 December 2026): the new cats, the stop at Midnight Club and Grace Hopper's clock.

## Good to know
- **At every stop the page shows the picture exactly as it was rendered.** To fill the screen it zooms, it doesn't step closer (`stepIn` in `js/hall.js`). Stepping closer left small specks around the cats. Between two stops the page still patches what no picture has seen.
- **The opening moment** (the clock that winds back, `index.html` and `js/wind.js`) hides the heavy set-up. One round at least, 2.6 seconds at most, and any scroll, key or tap skips it.
- **The dots are drawn by the graphics card** (`js/dots.js`). Drawn the ordinary way, they alone made the page stutter on a sharp laptop screen.
- **Scrolling** (`js/pace.js`): one swipe or one push plays the page to its next stop, however small or hard it was. On touch screens the page handles swipes down itself, because the browser's own momentum fought with it, on iPhones above all. Swipes up are the browser's.
- **Vibration** works on Android. iPhones don't let a website vibrate.

## On launch day

1. **The address.** The share tags at the top of `index.html` (`og:url` and `og:image`) say `wmio-studio.pages.dev`. Put the real address there, or the picture under a shared link won't show.
2. **What goes online.** The clean copy now also needs `404.html`, `favicon.ico` and `site.webmanifest`, next to `index.html`, `favicon.svg`, `css`, `js`, `assets` and `vendor`.
3. **The share picture** is cut from the new street (27 December 2026). If the headline or the street changes, run `python tools/street/share.py` again.
4. **The phones.** Wajih has the approval for the iPhone and Galaxy models (26 December 2026), so `assets/phones-unverified` goes into the clean copy. The files still stay out of git, because the repo is public.
