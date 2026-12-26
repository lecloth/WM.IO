# WM.IO v3 · credits and licences

| What | Where | Licence | Notes |
|---|---|---|---|
| three.js r183 (core) | `vendor/three/` | MIT (`vendor/three/LICENSE.txt`) | Unmodified. The page uses `GLTFLoader` and `meshopt_decoder` from `vendor/three/addons/` for the phone models |
| Studio Small 09 HDRI, 1k | `assets/hdri/studio_small_09_1k.hdr` | CC0 (Poly Haven) | No longer used by the page |
| Old hallway light map | `assets/hdri/hall_env.hdr` | Ours | No longer used by the page |
| iPhone 18 Pro Max and Galaxy S26 Ultra models | `assets/phones-unverified/` | **Unverified, local only, git-ignored** | Logos removed. Must be replaced by licensed models, or left out, before any public hosting |
| Our own two phones, and the light all four stand in | `js/phones.js` | Ours | Our own design, drawn by code. The page uses these two whenever the files above aren't there |
| The street, [midnight_club] and the four cats | `assets/street/`, `assets/street-phone/` | Ours | Modelled and rendered by our own Blender script (`tools/street/`). The club and the cats are Wajih's, built from his photos |
| Lettering in the street: Gelasio (shop signs), Space Grotesk (the club, Farhood's cap, Bayouthi's card) | `tools/street/sign.ttf`, `tools/street/midnight.ttf` | SIL OFL 1.1 (licences next to them) | Only used by Blender: the site itself doesn't load them |
| The croissant on the third sign | `assets/dough/croissant.webp` | Ours | Modelled and rendered by our own script (`tools/street/croissant.py`) |
| Gabarito Bold (the bakery's website on the third sign), cut down to the letters it uses | `assets/fonts/gabarito-dough-700.woff2` | SIL OFL 1.1, © 2023 The Gabarito Project Authors | https://github.com/naipefoundry/gabarito |
| The old hallway's renders | `assets/walk/`, `assets/walk-p/` | Ours | No longer used by the page |
| Fonts: Inter Tight, JetBrains Mono (400, 500; latin + latin-ext), `assets/fonts/` | npm `@fontsource/inter-tight` 5.3.1, `@fontsource/jetbrains-mono` 5.3.1 | SIL OFL 1.1 | Self-hosted, unmodified |
