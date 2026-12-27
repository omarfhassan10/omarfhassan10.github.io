// "Stronger" on the man: how much the lifts for a muscle rose since the person's own start: the first 3 workouts against the last 3, by the same function as the statistics page (real in stats.js). Never against other people.
//   grown(S, o)   o = { level, now }  gives { [muscle]: { pct, clear, tone, lifts: [{ id, kind: 'max' | 'reps', from, to, pct, days, clear }] } }. A muscle that is missing stays white: not enough yet
//   words(g)      one line for a tapped muscle, or "not enough yet"
import { EX, NAMES, main } from './catalog.js';
import * as X from './stats.js';
import * as C from './coach.js';
import { line } from './stuck.js';
import { num } from './evidence.js';
export const LIMITS = { workouts: { v: 6, id: 'real-change', why: 'First 3 against last 3 workouts, so 6 with the lift, over at least 3 weeks.' }, clear: { v: num('real-change').three, id: 'real-change', why: 'Percent that is more than the usual ups and downs, by experience.' }, tones: { v: [10, 20, 40, 60], id: null, why: 'Percent for the four shades of red. A choice of this app.' } };
const f = C.fmt;
export function grown(S, o = {}) {
  const now = o.now ?? Date.now(), ids = new Set(Object.values(S).filter(s => !s.x && s.t0 <= now).flatMap(s => s.ex.filter(x => !x.x).map(x => x.id))), G = {};
  for (const id of ids) { const e = EX[id]; if (!e || !C.trains(e)) continue; const { kind, L: all } = line(S, id), L = all.filter(p => p.t <= now); if (!kind) continue; const r = X.real(L, o.level); if (r.state === 'need') continue; const m = a => a.reduce((t, p) => t + p.v, 0) / a.length, one = { id, kind, from: m(L.slice(0, 3)), to: m(L.slice(-3)), pct: r.pct, days: L.length, state: r.state, clear: r.state === 'up' }; for (const g of main(e)) (G[g] ||= { lifts: [] }).lifts.push(one); }
  for (const g in G) { const q = G[g], M = q.lifts.filter(l => l.kind === 'max'); q.lifts.sort((a, b) => b.days - a.days); q.pct = M.length ? M.reduce((a, l) => a + l.pct, 0) / M.length : null; q.down = (M.length ? M : q.lifts).every(l => l.state === 'down'); q.clear = (M.length ? M : q.lifts).some(l => l.clear) && !(q.pct < 0); q.tone = !q.clear ? 0 : M.length ? 1 + LIMITS.tones.v.filter(t => q.pct >= t).length : 1; } return G; // tone 0 = measured, no clear rise. 1 to 5 = paler to deeper. For reps only the palest: reps are not a max
}
export const words = (g, q, unit = 'kg') => { const n = NAMES[g]; if (!q) return `${n}: not enough yet. A lift counts from ${LIMITS.workouts.v} workouts over 3 weeks on.`; if (q.down) return `${n}: lower than at your start.`; if (!q.clear) return `${n}: about the same so far.`; return q.pct === null ? `${n}: more reps than at your start.` : `${n}: ${Math.round(q.pct)}% up since your start.`; };
export const liftLine = (l, unit = 'kg') => l.kind === 'reps' ? `${EX[l.id].name}: ${f(Math.round(l.from))} to ${f(Math.round(l.to))} reps` : `${EX[l.id].name}: ${f(Math.round(l.from * 2) / 2)} to ${f(Math.round(l.to * 2) / 2)} ${unit}, estimated max`;
