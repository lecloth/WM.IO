// Every word on the 3D Lock sequence (page 3: beats 1–5 in dive.js), reframed around first-principles business
// problem solving. Every lock beat reads only from this single source of truth (full motion and reduced motion).
export const SECURITY_WORDS = {
  // Beat 1–2 · Door / Lock Entry (Grid -> Solid Brass)
  entry: {
    tag: '03 · FIRST PRINCIPLES',
    title: 'Start beneath the surface.',
    sub: 'Most agencies repaint the casing while the operation underneath stays jammed.',
  },
  // Beat 3 · Exploded Components
  breakdown: {
    tag: 'FIG. 05 · BREAKDOWN',
    title: 'Strip it to working parts.',
    sub: 'We isolate every handoff, approval, and bottleneck—and cut whatever doesn’t earn its place.',
  },
  // Compatibility alias for roomHeadHTML callers
  room: {
    eyebrow: '03 · FIRST PRINCIPLES',
    line: 'Start beneath the surface.',
    sub: 'Most agencies repaint the casing while the operation underneath stays jammed.',
  },
  // Beat 4–5 · Three inspection looks + final brass precision hold
  looks: {
    x: {
      e: 'FIG. 06 · DIAGNOSIS',
      l: 'See where the friction lives.',
      s: 'Before writing code, we map how your business actually moves—not how the brochure says it does.',
    },
    m: {
      e: 'FIG. 07 · RE-ENGINEERED',
      l: 'Zero slack. Zero guesswork.',
      s: 'Every component earns its tolerance—built simpler, faster, and tighter than what it replaces.',
    },
    b: {
      e: 'FIG. 08 · PRECISION',
      l: 'Clicks on the first turn.',
      s: 'Now watch that discipline build a real product—from raw sketch to finished system.',
    },
  },
  // Beat 4's five numbered operational callouts (01–05): part name, X-ray friction diagnosis (weak), Matte re-engineered fix (fix)
  spots: [
    { name: 'Key', weak: 'Manual workarounds', fix: 'One clean entry point' },
    { name: 'Pins', weak: 'Stalled approvals', fix: 'Aligned handoffs' },
    { name: 'Plug', weak: 'Siloed spreadsheets', fix: 'Single live ledger' },
    { name: 'Housing', weak: 'Patchwork tools', fix: 'Built to fit the workflow' },
    { name: 'Springs', weak: 'Hidden bottlenecks', fix: 'Real-time visibility' },
  ],
  // Beat 5 final precision headline (compatibility alias)
  locked: 'Clicks on the first turn.',
  // Screen-reader summary of the 3D Lock sequence
  sr: 'Then the walk carries straight into the door’s brushed brass lock—start beneath the surface: most agencies repaint the casing while the operation underneath stays jammed. The mechanism strips to its working parts, isolating every handoff, approval, and bottleneck to cut whatever does not earn its place. Three ways to inspect the reassembled mechanism: X-ray diagnosis maps where friction lives across five operational points (manual workarounds, stalled approvals, siloed spreadsheets, patchwork tools, hidden bottlenecks); matte inked cutaway shows the re-engineered build with zero slack and zero guesswork (one clean entry point, aligned handoffs, single live ledger, built to fit the workflow, real-time visibility); brushed brass rebuild turns smoothly on the first turn—now watch that discipline build a real product, from raw sketch to finished system.',
};
