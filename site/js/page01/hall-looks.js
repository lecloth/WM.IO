// The hallway's look (Part 5 "Hallway rebuild", 26 Nov, pass 1: the space). One look, the "dark hall", the same in
// light and dark mode (only the sketch it starts from follows the theme: white paper in light mode, dark paper in dark):
// walls about #1C1E22, floor about #111215 with a soft polished sheen, ceiling about #16181B with one light strip down
// its middle, a spotlight pool and a small fixture above each frame, a skirting line. No warm tones. Light and shine are
// painted into the surfaces once (dive.js paintHall: no live lights, shadows or reflections), so the hall costs about
// what the sketch costs. Pass 2: the lit art is the brightest thing, then the plaques; the strip is a soft line.
export const HALL = 'D';
export const LOOKS = {
  D: {
    id: 'D', name: 'Dark hall',
    wall: '#101216', floor: '#0A0B0D', ceiling: '#0C0E11', end: '#13161B', door: '#1A1D24',
    light: [0.92, 0.95, 1.0],           // crisp architectural cool-neutral light
    gain: 0.96,                         // sculpted architectural contrast
    shade: 0.78,                        // deep Anodized Carbon foreground/corner falloff
    strip: ['#14161A', '#A8B2C2'],      // crisp architectural ceiling light seam
    fixture: '#25282E', lens: ['#25282E', '#CED4DE'],
    edges: { sketch: 0.42, dressed: 0.14, dressedColor: '#B8BEC8' },
    grid: { sketch: 0.068, dressed: 0.032, dressedColor: '#D2D6DE' },
    surface: { tile: 2.6, wall: [0.075, 0.24], floor: [0.065, 0.34], ceiling: [0.04, 0.14], end: [0.07, 0.22], door: [0.025, 0.12] },
    exposure: 1.08,
  },
};
