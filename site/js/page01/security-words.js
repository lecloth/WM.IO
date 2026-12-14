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
    tag: '03.0 · FIRST PRINCIPLES',
    title: 'Look inside first.',
    sub: 'A new surface cannot fix a jammed operation.',
  },
  // Beat 3 · Exploded Components
  breakdown: {
    tag: 'FIG. 05',
    title: 'Every part exposed.',
    sub: 'Keep what carries load. Cut the rest.',
  },
  // Compatibility alias for roomHeadHTML callers
  room: {
    eyebrow: '03.0 · FIRST PRINCIPLES',
    line: 'Look inside first.',
    sub: 'A new surface cannot fix a jammed operation.',
  },
  // Beat 4–5 · Three inspection looks + final brushed brass precision hold
  looks: {
    x: {
      e: 'FIG. 06',
      l: 'Find the friction.',
      s: 'Map how work actually moves.',
    },
    m: {
      e: 'FIG. 07',
      l: 'Nothing spare.',
      s: 'Tighter tolerances. Fewer moving parts.',
    },
    b: {
      e: 'FIG. 08',
      l: 'Built to hold.',
      s: 'Now see it in software.',
    },
  },
  // Beat 4's five numbered operational callouts (01–05, ordered top-to-bottom on screen): part name, X-ray friction (weak), Matte fix (fix)
  spots: [
    { name: 'Springs', weak: 'Blind spots', fix: 'Live state' },
    { name: 'Pins', weak: 'Slow approvals', fix: 'Direct routing' },
    { name: 'Plug', weak: 'Split sheets', fix: 'One ledger' },
    { name: 'Key', weak: 'Manual handoffs', fix: 'Single entry' },
    { name: 'Housing', weak: 'Patchwork tools', fix: 'One system' },
  ],
  // Beat 5 final precision headline (compatibility alias)
  locked: 'Built to hold.',
  // Screen-reader summary of the 3D Lock sequence
  sr: 'The walk enters the brushed brass lock. Look inside first: a new surface cannot fix a jammed operation. Every part exposed: keep what carries load, cut the rest. X-ray view maps friction across five points (blind spots, slow approvals, split sheets, manual handoffs, patchwork tools); matte cutaway shows the rebuilt tolerances (live state, direct routing, one ledger, single entry, one system); brushed brass rebuild turns cleanly. Built to hold. Now see it in software.',
};
