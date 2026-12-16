# Hallway render kit

- `walk.py`: builds the hallway in Blender (room, baked screens, dot lines, the build that condenses out of the dots,
  the walk, the opening onto the dot field), renders it, and writes `screens.json` for the site.
- `screen0-2.png`: the three demo screens as they look before anyone touches them, baked into the frames.
- `render.ps1`: the full-quality render on the desktop GPU, into `assets/walk/` (wide), `assets/walk-p/` (portrait)
  and `assets/hdri/hall_env.hdr` (the phones' reflections). Stop and restart any time: finished frames are skipped.
- Preview on any machine (CPU, low quality): `blender -b -P walk.py -- <outdir> preview 3`
