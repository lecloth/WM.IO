# The street: render kit

- `street.py`: builds the street in Blender (more than 5,000 pieces that put themselves together, the walk, the city that turns
  back into the site's dots), renders it, and writes what the page needs: the pictures, `screens.json` and `shape.bin`.
- `render.ps1`: the real render on a PC with an NVIDIA card. `-Test` makes six pictures into `_incoming/street-test/`;
  without it, all of them into `assets/street/`. Stop and restart any time: finished pictures are skipped.
- `cats.py`: the four cats, skin, fur and all. `street.py` calls it. `python3 cats.py bayouthi out.png` draws one on its own.
- `sign.ttf`: Gelasio, for the shop signs, and `midnight.ttf`: Space Grotesk, for [midnight_club] (open licences, next to them).
- [midnight_club] is real: it's Wajih's, in l'Aouina, built from photos of it. So are the cats. Nobody introduces them: their names are
  on what's next to them. Farhood (bakery, his cap) waves. Zitouni (over the salon's door, last row of the booking list) blinks.
  Hassan (on top of the third sign, the made-up review inside it) bats with her paw. Bayouthi (his own table at the club, where you stop as well: `CLUB`) looks at you, then away.
  `wave`, `blink`, `paw` and `snub` + a number are small pictures of only the piece that moves (`ACTS` in `street.py`).
- The clock over the red door is Grace Hopper's: it runs backwards and it's right. It's rendered without hands, `js/walk.js` puts them on. Nobody explains it.
- Something new in the street also has to be in `shape.bin` (`TRI` in `street.py`), as deep as it really is, or it smears when you walk past.
- `SCENE` in `street.py` is the street's version. If it changes, the pictures of the old street are moved to `_incoming/street-before/`
  and everything is rendered again: two versions never mix.
- The walk (`path` in `street.py`) goes up to each of the three signs, stops, turns to it, and moves on, with one more stop at the club; the sign you're heading for is
  the one that's lit. The signs are blank here: the page puts their words up itself (`board0-2.webp`, printed by
  `boards.py`: run it again when a word on a sign changes), so those can change without a new render. Moving a sign, or where you stand, does need one.

**For upright phones** `phone.py` cuts the middle strip out of every picture into `assets/street-phone`, because that's all a phone held upright can show. `render.ps1`
runs it after a full render. `SLIM.w` in `js/hall.js` has to say the same width.

**What people see outside the site** `share.py` paints the headline on the bakery's sign for the picture under a shared link, and cuts the icons from `favicon.svg`, all into
`assets/share`. Run it again after a new render.
