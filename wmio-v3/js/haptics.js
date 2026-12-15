// Short taps of vibration. Works on Android browsers; iPhone Safari ignores it (logged for later).
const can = typeof navigator !== 'undefined' && 'vibrate' in navigator;
let last = 0;
export function tick(ms = 8){
  if (!can) return;
  const now = performance.now();
  if (now - last < 40) return;
  last = now;
  try { navigator.vibrate(ms); } catch (_) {}
}

/** a vibration pattern, e.g. a notification: [30, 70, 30] (Android; iPhone Safari ignores it) */
export function buzz(p){ try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }
