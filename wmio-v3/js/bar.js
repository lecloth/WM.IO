// top bar: a soft petrol backdrop only once content runs under it; on phones it slides away while scrolling down
export function initBar() {
  const bar = document.querySelector('.bar');
  if (!bar) return;
  const phone = matchMedia('(max-width:719px)');
  let last = scrollY, down = 0;
  const run = () => {
    const y = scrollY, dy = y - last; last = y;
    bar.classList.toggle('solid', y > 8);
    if (!phone.matches || y < 80) { bar.classList.remove('away'); down = 0; return; }
    down = dy > 0 ? down + dy : 0;
    if (down > 24) bar.classList.add('away');
    if (dy < -6) bar.classList.remove('away');
  };
  addEventListener('scroll', run, { passive: true }); // cheap: two class toggles
  bar.addEventListener('focusin', () => bar.classList.remove('away'));
  run();
}
