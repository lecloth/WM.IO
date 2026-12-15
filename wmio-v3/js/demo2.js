// Hallway frame 2: a WhatsApp order runs itself through stock, invoice, a supplier reorder
// and the month view; the price helper turns costs and a wanted margin into a price.
import { tick } from './haptics.js';

export function initDemo2(){
  const el = document.querySelector('.pop.d2'); if (!el) return;
  const $ = s => el.querySelector(s), sp = [...el.querySelectorAll('.sp')];
  const go = $('.go'), ms = $('.ms');
  let tm = [];
  function price(){ const m = +ms.value, p = 8.5 / (1 - m / 100), z = $('.pz');
    $('.mv').textContent = m + '%'; $('.pr').textContent = p.toFixed(2);
    const out = p < 12 || p > 16; z.textContent = p < 12 ? 'below what shops charge' : p > 16 ? 'above what shops charge' : 'in range';
    z.style.color = out ? 'var(--touch)' : ''; }
  let lastStep = 40;
  ms.addEventListener('input', () => { price(); const v = +ms.value; if (Math.abs(v - lastStep) >= 3){ tick(5); lastStep = v; } });
  go.addEventListener('click', () => {
    if (go.disabled) return; go.disabled = true; go.textContent = 'Running…'; tick(16);
    const at = (t, f) => tm.push(setTimeout(() => { f(); tick(8); }, t));
    at(300, () => sp[0].classList.add('on'));
    at(1000, () => { sp[1].classList.add('on'); $('.s1').style.width = '64%'; $('.s2').style.width = '18%'; $('.s3').style.width = '52%'; });
    at(1700, () => { sp[2].classList.add('on'); el.classList.add('ran'); });
    at(2400, () => { sp[3].classList.add('on', 'pk'); $('.b2').classList.add('lo'); });
    at(3100, () => { sp[4].classList.add('on'); $('.n-sa').textContent = '24,686'; $('.n-mg').textContent = '36%'; go.textContent = 'Done in 3 seconds, by itself'; });
  });
  el.reset = () => { tm.forEach(clearTimeout); tm = []; sp.forEach(s => s.className = 'sp'); el.classList.remove('ran');
    go.disabled = false; go.textContent = 'Send this order'; $('.b2').classList.remove('lo');
    $('.s1').style.width = ''; $('.s2').style.width = ''; $('.s3').style.width = '';
    $('.n-sa').textContent = '24,600'; $('.n-mg').textContent = '35%'; ms.value = 40; lastStep = 40; price(); };
  el.reset();
}
