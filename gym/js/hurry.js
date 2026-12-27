// "I have to go": what to keep when only a few minutes are left. The list that goes in is not changed, so undo = keep the old one. What is left out was not missed.
//
//   hurry(o)     o = { S, list, minutes, rest, level, now }
//        list = the open workout: [{ id, n: planned sets, done: sets done, lo, hi, ss: 1 when paired with the next }]
//        rest = seconds set by hand, or null: by experience. about = 1: a length that is shown as this many minutes fits
//        gives { fits: true } when everything fits as planned, else
//        { list: [{ ix, id, n, was, ss, rest }], out: [{ ix, id, sets }], minutes, way, say }
//             ix = place in the old list, n = the new number of sets (done ones included), rest = seconds after a set, way = 'rest' (nothing left out) or 'less'
//             list is in the order to do it: main lifts that are not started first
//   LIMITS
// Order of saving time (research, short-*): pairs for different muscles, then small lifts at 60 seconds, then big lifts shorter, then fewer sets. Warm-ups of heavy lifts stay.
import { EX, main, help, lowName } from './catalog.js';
import * as C from './coach.js';
import { pattern } from './pattern.js';
import { num, by } from './evidence.js';
import { big, restOf as restOf0, pace, one, span } from './clock.js';
const R = num('rest-short'), KEEP = num('short-minimum');
export const LIMITS = {
  floor: { v: R.floor, id: 'rest-short', why: 'Never under 60 seconds.' }, small: { v: R.small, id: 'rest-short', why: 'Small lifts first.' }, big: { v: R.big, id: 'rest-short', why: 'Then big lifts, by experience.' }, week: { v: KEEP.week, id: 'short-minimum', why: 'Muscles under 4 sets in the last 7 days come before second sets.' }, heavyReps: { v: 5, id: 'rest-short', why: 'The rest before sets of 5 reps or fewer is never made shorter.' }
};
const LEG = new Set(['squat', 'legpress', 'lunge', 'hinge', 'thrust']), PUSH = new Set(['press', 'incpress', 'decpress', 'over', 'dip']), PULL = new Set(['pullup', 'pulldown', 'row']), sideOf = e => { const p = pattern(e); return LEG.has(p) ? 'leg' : PUSH.has(p) ? 'push' : PULL.has(p) ? 'pull' : null; };
const BAR = e => /^(barbell|smith|trapbar|ezbar)$/.test(e.kind);
const can2 = (a, b, level) => { const A = EX[a.id], B = EX[b.id]; if (A.cardio || B.cardio || A.quiet || B.quiet) return false; const m = new Set([...main(A), ...help(A)]); if (main(B).some(g => m.has(g)) || main(A).some(g => [...main(B), ...help(B)].includes(g))) return false; if (A.heavy && B.heavy) return false; return level === 'middle' || level === 'long' || !BAR(A) && !BAR(B); };
export function hurry(o) {
  const level = o.level, now = o.now ?? Date.now(), own = { rest: o.rest, level }, L = (o.list || []).map((x, ix) => ({ ...x, ix, e: EX[x.id], done: x.done || 0 })).filter(x => x.e), open = L.filter(x => x.done < x.n), T = Math.max(1, o.minutes) * 60; if (!open.length) return { fits: true };
  const restOf = (x, way) => { const base = restOf0(x.e, x.lo, own); if (x.lo && x.lo <= LIMITS.heavyReps.v && big(x.e)) return base; if (way >= 2 && !big(x.e)) return Math.min(base, LIMITS.small.v); if (way >= 3 && big(x.e)) return Math.min(base, by(LIMITS.big.v, level)); return Math.round(base); };
  // seconds for a list [{ x, k: sets still to do, ss }], by the same sum as the length on Today (clock.js)
  const w = pace(o.S), at = (x, way) => { const lo = x.lo || x.e.reps[0], q = one(x.e, lo, Math.max(lo, x.hi || (x.lo ? lo : x.e.reps[1])), w, own), r = restOf(x, way); return way >= 2 && r < restOf(x, 0) ? { ...q, gap: Math.min(q.gap, r) } : q; };
  const cost = (Q, way) => span(Q.filter(q => q.k > 0).map(q => ({ ...at(q.x, way), k: q.k, ss: q.ss, warm: q.x.e.heavy && !q.x.done })), w);
  const all = way => { const Q = open.map((x, i) => ({ x, k: x.n - x.done, ss: x.ss && open[i + 1]?.ix === x.ix + 1 ? 1 : 0 })); return way ? pair(Q) : Q; };
  const pair = Q => { const out = [], rest = [...Q]; while (rest.length) { const a = rest.shift(); out.push(a); if (a.ss) { if (rest.length) out.push(rest.shift()); continue; } if (out[out.length - 2]?.ss) continue; const j = rest.findIndex((b, i) => !b.ss && !rest[i - 1]?.ss && can2(a.x, b.x, level)); if (j >= 0) { a.ss = 1; out.push(rest.splice(j, 1)[0]); } } return out; };
  if (cost(all(0), 0) <= T + (o.about ? 150 : 0)) return { fits: true }; /* about = the length was shown rounded to 5 minutes */ const give = (Q, way, kind) => { const n = new Map(Q.filter(q => q.k > 0).map(q => [q.x.ix, q])), list = []; for (const x of L.filter(x => x.done && !n.has(x.ix))) list.push({ ix: x.ix, id: x.id, n: x.done, was: x.n, ss: 0, rest: restOf(x, way) }); Q.filter(q => q.k > 0).forEach((q, i, A) => list.push({ ix: q.x.ix, id: q.x.id, n: q.x.done + q.k, was: q.x.n, ss: q.ss && A[i + 1] ? 1 : 0, rest: restOf(q.x, way) })); const out = open.map(x => ({ ix: x.ix, id: x.id, sets: x.n - x.done - (n.get(x.ix)?.k || 0) })).filter(x => x.sets > 0), gone = out.filter(x => !n.has(x.ix) && !L.find(y => y.ix === x.ix).done);
    const names = gone.map(x => lowName(EX[x.id])), join = a => a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; return { list, out, minutes: Math.ceil(cost(Q, way) / 60), way: kind, say: kind === 'rest' ? 'Everything fits with shorter rests.' : names.length ? `Left out: ${join(names)}.${out.length > gone.length ? ' Some others get fewer sets.' : ''}` : 'Fewer sets of some exercises.' }; };
  for (const way of [1, 2, 3]) { const Q = all(way); if (cost(Q, way) <= T) return give(Q, way, 'rest'); }
  // not everything fits: give out sets one by one, the most useful first
  const w7 = C.muscles(o.S || {}, now - 7 * C.DAY, now + 1).m, cnt = { ...w7 }, k = new Map(open.map(x => [x.ix, 0])), mains = []; for (const s of ['leg', 'push', 'pull']) { const x = L.find(x => sideOf(x.e) === s); if (x && x.done < x.n) mains.push(x); } mains.sort((a, b) => a.ix - b.ix);
  const order = Q => { const A = Q.filter(q => q.k > 0), first = A.filter(q => mains.includes(q.x) && !q.x.done), r = A.filter(q => !first.includes(q)); return pair([...r.filter(q => q.x.done), ...first, ...r.filter(q => !q.x.done)].map(q => ({ x: q.x, k: q.k, ss: 0 }))); }, build = () => order(open.map(x => ({ x, k: k.get(x.ix) })));
  const add = x => { if (!x || k.get(x.ix) + x.done >= x.n) return false; k.set(x.ix, k.get(x.ix) + 1); if (cost(build(), 3) > T) { k.set(x.ix, k.get(x.ix) - 1); return false; } if (C.trains(x.e)) { for (const g of main(x.e)) cnt[g] = (cnt[g] || 0) + 1; for (const g of help(x.e)) cnt[g] = (cnt[g] || 0) + .5; } return true; };
  for (const x of mains) if (!x.done) add(x); const dead = new Set(); for (let guard = 0; guard < 60; guard++) { const c = open.filter(x => C.trains(x.e) && !dead.has(x.ix) && k.get(x.ix) + x.done < x.n && main(x.e).some(g => (cnt[g] || 0) < LIMITS.week.v)).sort((a, b) => Math.min(...main(a.e).map(g => cnt[g] || 0)) - Math.min(...main(b.e).map(g => cnt[g] || 0)) || a.ix - b.ix)[0]; if (!c) break; if (!add(c)) dead.add(c.ix); }
  for (let set = 2; set <= 6; set++) for (const x of mains) if (x.done + k.get(x.ix) < set) add(x); for (let i = 0; i < 6; i++) for (const x of open) add(x);
  if (![...k.values()].some(v => v)) { const x = mains[0] || open[0]; k.set(x.ix, 1); } return give(build(), 3, 'less');
}
