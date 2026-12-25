# WM.IO v3 · credits and licences

| What | Where | Licence | Notes |
|---|---|---|---|
| three.js r183 (core, GLTFLoader, HDRLoader, meshopt decoder, BufferGeometryUtils) | `vendor/three/` | MIT (`vendor/three/LICENSE.txt`) | Copied unmodified from the old build's `site/vendor/three/` |
| Studio Small 09 HDRI, 1k | `assets/hdri/studio_small_09_1k.hdr` | CC0 (Poly Haven) | The phones' studio reflections, if `hall_env.hdr` is missing |
| Old hallway light map | `assets/hdri/hall_env.hdr` | Ours | The phones' reflections, rendered from our old hallway |
| iPhone 18 Pro Max and Galaxy S26 Ultra models | `assets/phones-unverified/` | **Unverified, local only, git-ignored** | Same files as `site/media/phones-unverified/` (logos removed). Must be replaced by licensed models before any public hosting |
| The street, [midnight_club] and the four cats | `assets/street/` | Ours | Modelled and rendered by our own Blender script (`tools/street/`). The club and the cats are Wajih's, built from his photos |
| Lettering in the street: Gelasio (shop signs), Space Grotesk (the club, Farhood's cap, Bayouthi's card) | `tools/street/sign.ttf`, `tools/street/midnight.ttf` | SIL OFL 1.1 (licences next to them) | Only used by Blender: the site itself doesn't load them |
| The croissant on the third sign | `assets/dough/croissant.webp` | Ours | Modelled and rendered by our own script (`tools/street/croissant.py`) |
| Gabarito Bold (the bakery's website on the third sign), cut down to the letters it uses | `assets/fonts/gabarito-dough-700.woff2` | SIL OFL 1.1, © 2023 The Gabarito Project Authors | https://github.com/naipefoundry/gabarito |
| The old hallway's renders | `assets/walk/`, `assets/walk-p/` | Ours | No longer used by the page |
| Fonts: Inter Tight, JetBrains Mono (400, 500; latin + latin-ext), `assets/fonts/` | npm `@fontsource/inter-tight` 5.3.1, `@fontsource/jetbrains-mono` 5.3.1 | SIL OFL 1.1 | Self-hosted, unmodified |
