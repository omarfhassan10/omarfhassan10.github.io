// How long sets and workouts take. An estimate from the speed of each movement and the rest, corrected with the person's own log. No screen, nothing saved.
//   setSec(e, reps)              seconds for one set (both sides, if it is done one side at a time)
//   minutes(ex, o)               minutes for a list [[id, sets, lo, hi, pair]]. o = { rest: seconds set by hand or null, level, S: sessions, warm: false }
//   restOf(e, lo, { rest, level })  seconds of rest after a set. The timer and all lengths use this one rule
//   own(S)                       what the log says: { rest, change } in seconds, or null for each when there is too little
//   LIMITS                       numbers that were chosen, with the reason
import { EX } from './catalog.js';
import { gaps, median } from './stats.js';
import { pattern } from './pattern.js';
import { num, by } from './evidence.js';
const R = num('rest-length'), COMP = new Set(['squat', 'legpress', 'lunge', 'hinge', 'thrust', 'press', 'incpress', 'decpress', 'over', 'dip', 'pullup', 'pulldown', 'row', 'upright']);
export const LIMITS = {
  change: { v: 90, id: null, why: 'Seconds to change exercise until the log says something better. A choice of this app.' },
  rest: { v: R.seconds, id: 'rest-length', why: 'Seconds of rest for big and small lifts by experience, when nothing is set by hand.' }, heavy: { v: R.heavy, id: 'rest-length', why: 'Seconds before sets of 5 reps or fewer.' }, floor: { v: R.floor, id: 'rest-length', why: 'Small lifts never get less than 60 seconds by themselves.' },
  small: { v: .7, id: null, why: 'With a rest time set by hand, small lifts take 70% of it, in steps of 15 seconds. A choice of this app.' },
  enough: { v: 10, id: null, why: 'Pauses needed in the log before it replaces the numbers above. A choice of this app.' },
  warmup: { v: 45, id: null, why: 'Seconds for one warm-up set with the pause after it. A choice of this app.' }
};
const MIN = 60;
export const setSec = (e, reps) => { const both = e.each ? 2 : 1; return e.cardio ? reps * MIN : e.time ? reps * both : e.dist ? reps * 1.2 : Math.max(10, reps * e.tempo.reduce((a, b) => a + b, 0)) * both; };
export const comp = e => COMP.has(pattern(e)), big = e => !!e.heavy || comp(e);
// seconds of rest after a set. rest = what the person set by hand (0 = off), null or undefined = by experience
export function restOf(e, lo, o = {}) { if (o.rest === 0) return 0; const own = o.rest > 0; if (big(e)) return own ? o.rest : lo && lo <= 5 && !e.time ? LIMITS.heavy.v : by(LIMITS.rest.v, o.level)[0]; return own ? Math.max(Math.min(LIMITS.floor.v, o.rest), Math.round(o.rest * LIMITS.small.v / 15) * 15) : by(LIMITS.rest.v, o.level)[1]; }
export function own(S) { const a = [], b = []; for (const s of Object.values(S || {})) if (!s.x) for (const g of gaps(s)) if (!g.long && !g.warm) (g.kind === 'same' ? a : g.kind === 'change' ? b : []).push(g.ms / 1000); return { between: a.length >= LIMITS.enough.v ? median(a.slice(-300)) : null, change: b.length >= LIMITS.enough.v ? median(b.slice(-300)) : null }; }
export const minutes = (ex, o = {}) => Math.round(seconds(ex, o) / MIN);
export function seconds(ex, o = {}) {
  const w = pace(o.S); return span(ex.filter(x => EX[x[0]]).map(x => ({ ...one(EX[x[0]], x[2], x[3], w, o), k: x[1], ss: x[4], warm: o.warm && EX[x[0]].heavy })), w);
}
export const pace = S => { const w = S ? own(S) : { between: null, change: null }; return { between: w.between, change: w.change ?? LIMITS.change.v }; };
// one set and the pause after it, in seconds
export function one(e, lo, hi, w, o = {}) { const s = setSec(e, Math.round((lo + hi) / 2)); return { s, gap: e.cardio || e.quiet ? 20 : w.between !== null && o.rest === undefined ? Math.max(20, w.between - s) : restOf(e, lo, o) }; }
// the seconds of a list [{ s, gap, k: sets, ss: paired with the next, warm: with warm-up sets }]. "Less time", "Minutes left" and the length on Today all use this one sum
export function span(Q, w) {
  let t = 0; Q.forEach((q, i) => { const nx = Q[i + 1], pair = q.ss && nx; t += q.k * q.s + (pair ? Math.max(0, q.k - nx.k) : Math.max(0, q.k - 1)) * q.gap; /* in a pair the partner's set is the rest */ if (!pair && nx) t += w.change; if (q.warm && !(i && Q[i - 1].ss)) t += 3 * LIMITS.warmup.v; }); return t;
}
