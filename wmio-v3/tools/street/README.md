# The street: render kit

- `street.py`: builds the street in Blender (nearly 5,000 pieces that put themselves together, the walk, the city that turns
  back into the site's dots), renders it, and writes what the page needs: the pictures, `screens.json` and `shape.bin`.
- `render.ps1`: the real render on a PC with an NVIDIA card. `-Test` makes four pictures into `_incoming/street-test/`;
  without it, all of them into `assets/street/`. Stop and restart any time: finished pictures are skipped.
- `sign.ttf`: Gelasio, for the shop signs (open licence, `sign-licence-OFL.txt`).
- The three boards are blank here. The page puts them up itself, so their words can change without a new render.
