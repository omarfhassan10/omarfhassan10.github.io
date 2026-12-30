// Squat, bench press and deadlift together: one number, the best estimate of each added up. No screen of its own: numbers.js shows it
import * as C from './coach.js';
import { EX } from './catalog.js';
export const THREE = [['Squat', ['back-squat']], ['Bench press', ['bench-press']], ['Deadlift', ['deadlift', 'sumo-deadlift']]];
// each lift with its best estimated max of the last 12 weeks (else the last one before that), and the total over time: a point on every day with one of the three, once all three are known
export function total(S, now = Date.now()) {
  const L = THREE.map(([name, ids]) => ({ name, P: ids.flatMap(id => C.trendKind(EX[id], C.history(S, id).flatMap(h => h.sets)) === 'orm' ? C.trend(S, id).filter(p => p.v > 0).map(p => ({ t: p.t, v: p.v, id })) : []).sort((a, b) => a.t - b.t) }));
  const at = (P, t) => { const Q = P.filter(p => p.t <= t); if (!Q.length) return 0; const R = Q.filter(p => t - p.t < 84 * C.DAY); return Math.max(...(R.length ? R : [Q[Q.length - 1]]).map(p => p.v)); };
  const days = [...new Set(L.flatMap(l => l.P.map(p => p.t)))].sort((a, b) => a - b), line = days.map(t => ({ t, a: L.map(l => at(l.P, t)) })).filter(p => p.a.every(v => v > 0)).map(p => ({ t: p.t, v: p.a.reduce((x, y) => x + y, 0) }));
  const parts = L.map(l => ({ name: l.name, v: at(l.P, now), id: l.P.length ? l.P[l.P.length - 1].id : null })); return { parts, line, sum: parts.every(p => p.v > 0) ? parts.reduce((x, p) => x + p.v, 0) : 0, some: parts.some(p => p.v > 0) };
}
