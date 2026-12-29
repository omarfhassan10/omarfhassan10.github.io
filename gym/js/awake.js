// The screen stays on, but only while it is wanted and the app is in front. An iPhone stops the page when the screen goes off, and then the sound at the end of a rest never comes.
// The system takes the lock away by itself when the app goes to the background or the battery is low; it is asked for again when the app is back, and after a refusal at most every ten seconds
let lock = null, asking = false, wanted = false, again = 0;
export const canStay = () => !!navigator.wakeLock?.request;
const drop = () => { const l = lock; lock = null; try { l?.release()?.catch?.(() => { }); } catch { } };
export function stayOn(want) {
  wanted = !!want; if (!wanted) { again = 0; if (lock) drop(); return; }
  if (!canStay() || asking || document.hidden || lock && !lock.released || Date.now() < again && again - Date.now() < 1e4) return; asking = true;
  try { navigator.wakeLock.request('screen').then(l => { lock = l; if (!wanted) drop(); }, () => { again = Date.now() + 1e4; }).finally(() => { asking = false; }); } catch { asking = false; again = Date.now() + 1e4; }
}
