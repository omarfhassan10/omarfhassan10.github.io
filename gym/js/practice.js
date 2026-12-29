// The walkthrough (tour.js) runs on a practice log. This file is loaded before everything else: with ?tour in the address the page gets a storage of its own, only in memory.
// So nothing that happens in the walkthrough can reach the real log, and closing or reloading the page is always the way back to it: the mark in the address is taken away at once.
const KEY = 'chalkline.v1', DONE = 'chalkline.tour2', asked = new URLSearchParams(location.search).has('tour');
let real = null; try { real = window.localStorage; } catch { }
const read = k => { try { return real.getItem(k); } catch { return null; } };
class Box { #m = new Map(); get length() { return this.#m.size; } key(i) { return [...this.#m.keys()][i] ?? null; } getItem(k) { return this.#m.get(String(k)) ?? null; } setItem(k, v) { this.#m.set(String(k), String(v)); } removeItem(k) { this.#m.delete(String(k)); } clear() { this.#m.clear(); } }
export const PRACTICE = asked && (() => {
  history.replaceState(null, '', location.pathname + '#/');
  try {
    const box = new Box(), shut = { open() { throw new Error('practice'); } }; Object.defineProperty(window, 'localStorage', { value: box, configurable: true }); Object.defineProperty(window, 'indexedDB', { value: shut, configurable: true }); if (window.localStorage !== box || localStorage !== box || indexedDB !== shut) return false;
    addEventListener('storage', e => e.stopImmediatePropagation(), true); // another tab saves something: not for the practice log
    let m = {}; try { m = JSON.parse(read(KEY)).meta || {}; } catch { } const t = read('chalkline.theme'); if (t) box.setItem('chalkline.theme', t);
    box.setItem(KEY, JSON.stringify({ v: 1, meta: { u: 1, unit: m.unit === 'lb' ? 'lb' : 'kg', sound: m.sound !== false, bar: m.bar ?? null, have: m.have || {}, seen: 1, plan: 'p3', dayIx: 0, level: 'early' }, plans: {}, sessions: {}, own: {}, goals: {}, circuits: {} })); return true;
  } catch { return false; }
})();
// a month of made-up workouts, so that the pages have something to show
export const seed = (Db, PLANS, C) => { Db.sampleOn(PLANS, C); for (const t of ['sessions', 'goals']) for (const k in Db.S[t]) delete Db.S[t][k].sample; Db.S.sample = false; /* the last squats went well, so the app has something to advise */ const Q = Object.values(Db.S.sessions).filter(x => x.ex.some(e => e.id === 'back-squat')).sort((a, b) => b.t0 - a.t0)[0].ex.find(e => e.id === 'back-squat'); for (const x of Q.sets) { x.r = Q.hi; x.h = 2; } const d = new Date(), k = n => { const x = new Date(d.getFullYear(), d.getMonth() - n, 1); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`; }; Db.S.meta.rep = { [k(1)]: 1, [d.getFullYear() - 1]: 1 }; };
// it opens by itself until it was done or skipped once. Never where that cannot be remembered, or after a try that did not work: it would come back for ever
const keeps = () => { try { real.setItem(DONE + '.t', '1'); const k = real.getItem(DONE + '.t') === '1'; real.removeItem(DONE + '.t'); return k; } catch { return false; } };
export const due = () => !asked && !location.search && read(DONE) === null && keeps(), tell = () => { try { real.setItem(DONE, '1'); } catch { } };
export const enter = () => location.replace(location.pathname + '?tour=1'), leave = h => { tell(); history.replaceState(null, '', location.pathname + h); location.reload(); };
