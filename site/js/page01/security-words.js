// Every word on the 3D Lock sequence (page 3: beats 1–5 in dive.js).
// Single source of truth for full motion and reduced motion.
export const SECURITY_WORDS = {
  // Shut door stop threshold cue (16.0m corridor end, before Beat 1 pushes into the lock)
  door: {
    tag: '02.5 · STATION 16.0M',
    title: '03 · The lock',
    sub: 'Continue scrolling to inspect the mechanism.',
  },
  // Beat 1–2 · Door / Lock Entry
  entry: {
    tag: '03.0 · THE LOCK',
    title: 'Take the problem apart first.',
    sub: 'Who actually uses it, what breaks today, and why this fix—before line one of code.',
  },
  // Beat 3 · Exploded Components
  breakdown: {
    tag: 'FIG. 05',
    title: 'Hunt the blind spots early.',
    sub: 'Map every failure mode before it costs you money.',
  },
  // Compatibility alias for roomHeadHTML callers
  room: {
    eyebrow: '03.0 · THE LOCK',
    line: 'Take the problem apart first.',
    sub: 'Who actually uses it, what breaks today, and why this fix—before line one of code.',
  },
  // Beat 4–5 · Three inspection looks + final brushed brass precision hold
  looks: {
    x: {
      e: 'FIG. 06',
      l: 'Find the real friction.',
      s: 'See how work moves on a busy day—not on a pitch deck.',
    },
    m: {
      e: 'FIG. 07',
      l: 'Every extra part is a liability.',
      s: 'Disciplined, tested code doing the same job with fewer pieces that can break.',
    },
    b: {
      e: 'FIG. 08',
      l: 'Built to outlast trends.',
      s: 'Clean for the backend, obvious for the person clicking it.',
    },
  },
  // Beat 4's five numbered operational callouts (01–05, ordered top-to-bottom on screen): part name, X-ray friction (weak), Matte fix (fix)
  spots: [
    { name: 'Key', weak: 'Scattered requests', fix: 'Single intake' },
    { name: 'Pins', weak: 'Manual chasing', fix: 'Automated routing' },
    { name: 'Plug', weak: 'Split sheets', fix: 'One ledger' },
    { name: 'Housing', weak: 'Bloated tools', fix: 'Lean architecture' },
    { name: 'Springs', weak: 'Tunnel vision', fix: 'Recursive feedback' },
  ],
  // Beat 5 final precision headline (compatibility alias)
  locked: 'Built to outlast trends.',
  // Screen-reader summary of the 3D Lock sequence
  sr: 'The walk enters the brushed brass lock. Take the problem apart first: who actually uses it, what breaks today, and why this fix before line one of code. Hunt the blind spots early: map every failure mode before it costs you money. X-ray view maps friction across five points (scattered requests, manual chasing, split sheets, bloated tools, tunnel vision); matte cutaway shows disciplined low-part-count architecture (single intake, automated routing, one ledger, lean architecture, recursive feedback); brushed brass rebuild turns cleanly. Built to outlast trends: clean for the backend, obvious for the person clicking it.',
};
