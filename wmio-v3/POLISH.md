# For the very end

Parked on purpose, 25 December 2026. Everything here changes the street's pictures, so it's one job and one long render on the desktop's 4080, after the rest of the site is finished.

## From Wajih
1. **Cuter cats.** They look like cheap polygons. All four: Zitouni (the salon), Farhood (the bakery), Bayouthi (Midnight Club's table) and Hassan (the third sign).
2. **Midnight Club, more visible.** Right now you walk past it between two signs and that glimpse is all you get.

3. **Grace Hopper's clock**, on a wall of the street. It runs backwards and tells the right time, like the one made of dots.
4. **Bayouthi** gets something to do when you tap him, and his own face, like the other three.

## Seen in his screenshots
5. **Doubled edges at Midnight Club.** If you stop scrolling between two signs, the open door, the chairs and the table legs show twice, faintly, Bayouthi's whiskers break up, and the windows on the left have ragged edges.

## Ideas, not decided
- Cats: short fur, rounder heads, softer ears and bigger eyes, one cat first so he can point at it before the other three. Keep each one's own markings and act.
- Midnight Club: make it a real stop, with the sign clear of the menu bar. A stop is a picture of its own, so the doubled edges would go there too.

## On launch day

1. **The address.** The share tags at the top of `index.html` (`og:url` and `og:image`) say `wmio-studio.pages.dev`. Put the real address there, or the picture under a shared link won't show.
2. **What goes online.** The clean copy now also needs `404.html`, `favicon.ico` and `site.webmanifest`, next to `index.html`, `favicon.svg`, `css`, `js`, `assets` and `vendor`.
3. **The share picture.** After the big render, run `python tools/street/share.py` again, so the picture under the link is cut from the new street.
4. **The phones.** Wajih has the approval for the iPhone and Galaxy models (26 December 2026), so `assets/phones-unverified` goes into the clean copy. The files still stay out of git, because the repo is public.
