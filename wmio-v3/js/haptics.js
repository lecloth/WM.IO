// Short taps of vibration. Works on Android browsers; iPhone Safari ignores it (logged for later).
const can = typeof navigator !== 'undefined' && 'vibrate' in navigator;
// browsers refuse vibration until the visitor has tapped once; skip it until then instead of logging errors
const live = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;
let last = -1e9, until = 0;                                                       // the last one, and when it's over
export function tick(ms = 8){
  if (!can || !live()) return;
  const now = performance.now();
  if (now - last < 40 || now < until) return;                                    // a small tick never cuts a longer pattern short
  last = now;
  try { navigator.vibrate(ms); } catch (_) {}
}

/** a vibration pattern, e.g. a notification: [30, 70, 30] (Android; iPhone Safari ignores it) */
export function buzz(p){ if (!can || !live()) return; last = performance.now(); until = last + p.reduce((a, b) => a + b, 0); try { navigator.vibrate(p); } catch (e) {} }


/** nothing has been felt for this long (ms) */
export const quiet = ms => { const now = performance.now(); return now - last > ms && now > until; };
