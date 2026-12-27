// "Find my weight": a first weight for an exercise that is not in the log yet. Only pairs of exercises that were measured in a study give a number. Everything else is found from light in 2 or 3 sets.
//
//   find(id, o)          o = { S, hi, unit, level, now, hurts }   hi = the most reps planned for a set
//        null                      the exercise is in the log already: the coach knows better
//        { kind: 'pair', w, hand, from: { id, w, r, t }, say, sure }   w = weight to load (for dumbbells: in ONE hand, then hand = true)
//        { kind: 'low', from, say }                                    the answer is under the empty bar: take a lighter version
//        { kind: 'light', say }                                        no measured pair: start light and find it
//   after(e, set, o)     after the first set: { w, say } with the weight for the next set, or null when nothing should change. o = { unit, lo, kind }
//   PAIRS                the table with our exercise ids. The numbers come from research/safety.json (b-table)
import { pattern } from './pattern.js';
import { EX, lowName } from './catalog.js';
import * as C from './coach.js';
import { num, EVIDENCE } from './evidence.js';
import { LIMITS as ST } from './stats.js';
import { how, allowed } from './joints.js';
import { comp } from './clock.js';
export const LIMITS = {
  weeks: { v: 8, id: 'b-method', why: 'The known lift must be from the last 8 weeks.' }, left: { v: 3, id: 'b-method', why: 'The weight leaves 2 to 3 reps.' },
  careful: { v: .9, id: 'b-method', why: 'Another 10% off for somebody who has lifted less than 6 months, or who did not say.' }, down: { v: .9, id: 'b-method', why: '10% less when the first set was too hard.' }, up: { v: 1.1, id: 'b-method', why: 'At most 10% more after an easy first set.' }, one: { v: 1.2, id: 'b-none', why: 'If the next weight that exists is more than 20% heavier, first do more reps.' }, find: { v: 1.2, id: 'b-none', why: 'When the weight is found from light: 10 to 20% more after an easy set.' }
};
const TWO = 2, ids = { // the words of the study table -> [our exercise, how many of the logged weights make the study's number]. We log the weight of ONE dumbbell, the studies count both
  'barbell bench press': [['bench-press', 1]], 'dumbbell bench press (both dumbbells together)': [['dumbbell-bench-press', TWO]], 'dumbbell bench press (both together)': [['dumbbell-bench-press', TWO]], 'Smith machine bench press': [['smith-bench-press', 1]], 'incline barbell bench press': [['incline-bench-press', 1]], 'close-grip bench press': [['close-grip-bench', 1]],
  'seated or standing dumbbell shoulder press (both together)': [['seated-dumbbell-press', TWO], ['standing-dumbbell-press', TWO]], 'barbell biceps curl': [['barbell-curl', 1]], 'hammer curl (both together)': [['hammer-curl', TWO]], 'overhead triceps extension with one dumbbell': [['overhead-triceps-extension', 1]], 'standing barbell shoulder press': [['overhead-press', 1]], 'standing dumbbell shoulder press (both together)': [['standing-dumbbell-press', TWO]],
  'seated dumbbell shoulder press': [['seated-dumbbell-press', 1]], 'standing dumbbell shoulder press': [['standing-dumbbell-press', 1]], 'conventional deadlift': [['deadlift', 1]], 'hex bar deadlift': [['trap-bar-deadlift', 1]], 'back squat': [['back-squat', 1]], 'barbell lunge': [['barbell-lunge', 1]], 'step-up': [['barbell-step-up', 1]], 'leg extension machine': [['leg-extension', 1]]
};
const need = k => ids[k] || (() => { throw Error('unknown pair: ' + k); })();
export const PAIRS = num('b-table').ratios.flatMap(q => need(q.from).flatMap(([from, a]) => need(q.to).map(([to, b]) => ({ from, to, k: q.times * a / b, sure: q.sure }))));
const HARD = { moderate: 2, weak: 1 }, down = (w, s) => s ? Math.floor(w / s + 1e-9) * s : w, tidy = x => Math.round(x * 100) / 100;
const max1 = q => q.r === 1 ? q.w : q.w * (1 + q.r / 30);
// the best set of the known lift: 1 to 10 reps, not marked as a typing mistake, in the last 8 weeks
export function source(S, id, now = Date.now()) { let b = null; for (const h of C.history(S, id)) if (h.t > now - LIMITS.weeks.v * 7 * C.DAY && h.t <= now) for (const q of h.sets) if (q.w > 0 && q.r >= 1 && q.r <= ST.maxReps.v) { const m = max1(q); if (!b || m > b.m) b = { id, w: q.w, r: q.r, t: h.t, m }; } return b; }
const LIGHT = e => e.assist ? null : e.step && e.kind !== 'body' && !e.cardio && !e.quiet && !e.time && !e.dist;
export function find(id, o = {}) {
  const e = EX[id], unit = o.unit || 'kg', now = o.now ?? Date.now(); if (!e || !LIGHT(e) || C.history(o.S || {}, id).length) return null; const hi = o.hi || e.reps[1], st = C.stepOf(e, unit), u = ' ' + unit;
  if (Object.entries(o.hurts || {}).some(([, h]) => how(h)) && !allowed(e, o.hurts)) return { kind: 'light', say: 'Not while it hurts there. Find the weight when it is better.' };
  const L = PAIRS.filter(p => p.to === id).map(p => ({ p, s: source(o.S || {}, p.from, now) })).filter(q => q.s).sort((a, b) => HARD[b.p.sure] - HARD[a.p.sure] || b.s.t - a.s.t), x = L[0];
  if (!x) return { kind: 'light', say: C.isBar(e) ? `Start with the empty bar (${C.fmt(C.barOf(unit))}${u}). Do 8 reps, then add weight until 2 or 3 reps are left.${comp(e) && pattern(e) !== 'upright' ? '' : ' Too heavy? Take dumbbells.'}` : 'Take a weight you could surely lift 15 times. Do 8 reps, then go up until 2 or 3 are left.' };
  const care = o.level === 'middle' || o.level === 'long' ? 1 : LIMITS.careful.v, w = tidy(down(x.s.m * x.p.k * care / (1 + (hi + LIMITS.left.v) / 30), st)), bar = C.isBar(e) ? C.barOf(unit) : 0, hand = e.kind === 'dumbbell' && !e.one && id !== 'overhead-triceps-extension', from = { id: x.s.id, w: x.s.w, r: x.s.r, t: x.s.t }, name = lowName(EX[x.s.id]);
  if (C.isBar(EX[x.s.id]) && x.s.w <= C.barOf(unit)) return { kind: 'light', say: bar ? `Start with the empty bar (${C.fmt(bar)}${u}), like your ${name}. Do 8 reps, then add weight until 2 or 3 reps are left.` : `Your ${name} with the empty bar only shows that you can lift at least that. Take a weight you could surely lift 15 times, do 8 reps, then go up until 2 or 3 are left.` };
  if (w < Math.max(bar, st)) return { kind: 'low', w: w > 0 ? w : 0, from, say: bar ? `The empty bar (${C.fmt(bar)}${u}) is most likely too heavy. Take dumbbells or a lighter version.` : 'Take the lightest weight there is.' };
  return { kind: 'pair', w, hand, from, sure: x.p.sure, say: `From your ${name}, ${C.fmt(x.s.w)}${u} × ${x.s.r}.` };
}
export function after(e, s, o = {}) {
  const unit = o.unit || 'kg', st = C.stepOf(e, unit), h = C.feelOf(s), lo = o.lo || e.reps[0], bar = C.isBar(e) ? C.barOf(unit) : st; if (!st || !(s?.w > 0) || !(s.r > 0) || s.k === C.WARM) return null; const say = w => ({ w, say: `Next set: ${C.fmt(w)} ${unit}` });
  if (h >= 3 || s.r < lo && !h) { const w = Math.max(bar, tidy(down(s.w * LIMITS.down.v, st))); return w < s.w ? say(w) : null; }
  if (h === 1) { const top = tidy(down(s.w * (o.kind === 'light' ? LIMITS.find.v : LIMITS.up.v), st)), w = Math.max(tidy(s.w + st), top); return w > s.w * LIMITS.one.v + 1e-9 ? { w: s.w, say: `Next set: ${C.fmt(s.w)} ${unit} again, with 2 more reps` } : say(w); } return null;
}
export const words = () => EVIDENCE['b-table'].why;
