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
// The most a person can surely lift once, as a share of the body weight, by experience: new, under 6 months, 6 months to 2 years, longer. Already 25% (measured lifts) or 35% (guess: 1) under the average of the studies
// Heavy people lift less for each kilo, so body weight counts only up to CAP. research/women.md, women.json
export const BODY = {
  'bench-press': { w: [0.34, 0.41, 0.49, 0.53], m: [0.6, 0.71, 0.82, 0.9] },
  'back-squat': { w: [0.49, 0.64, 0.79, 0.9], m: [0.71, 0.9, 1.01, 1.12] },
  'deadlift': { w: [0.68, 0.86, 1.01, 1.12], m: [0.9, 1.12, 1.27, 1.39] },
  'incline-bench-press': { w: [0.23, 0.29, 0.34, 0.36], m: [0.42, 0.49, 0.57, 0.62], guess: 1 },
  'overhead-press': { w: [0.18, 0.21, 0.25, 0.27], m: [0.31, 0.37, 0.43, 0.47], guess: 1 },
  'machine-shoulder-press': { w: [0.14, 0.17, 0.2, 0.22], m: [0.23, 0.29, 0.36, 0.39], guess: 1 },
  'barbell-row': { w: [0.23, 0.29, 0.34, 0.36], m: [0.42, 0.49, 0.57, 0.62], guess: 1 },
  'lat-pulldown': { w: [0.39, 0.44, 0.46, 0.47], m: [0.39, 0.49, 0.55, 0.62], guess: 1 },
  'seated-cable-row': { w: [0.34, 0.42, 0.46, 0.49], m: [0.49, 0.58, 0.65, 0.71], guess: 1 },
  'machine-chest-press': { w: [0.31, 0.38, 0.44, 0.47], m: [0.55, 0.65, 0.75, 0.81], guess: 1 },
  'leg-press': { w: [0.55, 0.68, 0.81, 0.91], m: [0.75, 0.91, 1.07, 1.2], guess: 1 },
  'leg-extension': { w: [0.46, 0.55, 0.62, 0.65], m: [0.58, 0.71, 0.81, 0.88], guess: 1 },
  'seated-leg-curl': { w: [0.33, 0.39, 0.42, 0.46], m: [0.42, 0.52, 0.58, 0.62], guess: 1 },
  'lying-leg-curl': { w: [0.33, 0.39, 0.42, 0.46], m: [0.42, 0.52, 0.58, 0.62], guess: 1 },
  'barbell-curl': { w: [0.23, 0.27, 0.3, 0.32], m: [0.3, 0.36, 0.41, 0.45], guess: 1 },
  'dumbbell-curl': { w: [0.09, 0.1, 0.12, 0.12], m: [0.12, 0.14, 0.16, 0.18], guess: 1 },
  'triceps-pushdown': { w: [0.18, 0.22, 0.25, 0.27], m: [0.33, 0.39, 0.44, 0.49], guess: 1 },
  'hip-thrust': { w: [0.65, 0.84, 1.14, 1.27], m: [0.78, 1.04, 1.36, 1.53], guess: 1 },
  'dumbbell-bench-press': { w: [0.11, 0.14, 0.16, 0.17], m: [0.2, 0.23, 0.27, 0.29], guess: 1 },
  'seated-dumbbell-press': { w: [0.07, 0.09, 0.1, 0.11], m: [0.13, 0.16, 0.18, 0.2], guess: 1 }
}, CAP = { w: 63.6, m: 79.5 }, ALSO = { 'machine-row': 'seated-cable-row', 'high-bar-squat': 'back-squat' };
// a first weight from the body weight, in the unit of the log, or null. Without "woman or man" the lighter numbers count
export function fromBody(id, o = {}) { const t = BODY[ALSO[id] || id], e = EX[id], b = o.body; if (!t || !e || !(b?.kg > 0)) return null; const sex = b.sex === 'm' ? 'm' : 'w', i = Math.max(0, ['new', 'early', 'middle', 'long'].indexOf(o.level)), unit = o.unit || 'kg', max = Math.min(b.kg, CAP[sex]) * t[sex][i] * (unit === 'lb' ? 2.20462 : 1); return tidy(down(max / (1 + ((o.hi || e.reps[1]) + LIMITS.left.v) / 30), C.stepOf(e, unit))); }
const HARD = { moderate: 2, weak: 1 }, down = (w, s) => s ? Math.floor(w / s + 1e-9) * s : w, tidy = x => Math.round(x * 100) / 100;
const barWords = (w, bar, unit) => { const L = (unit === 'lb' ? [35, 25] : [15, 10]).filter(b => b < bar && b <= w * 1.3); return L.length ? `Many gyms have a lighter bar of ${L[0]} ${unit}: choose it in the settings. Or take dumbbells.` : 'Take dumbbells or a machine first.'; };
const max1 = q => q.r === 1 ? q.w : q.w * (1 + q.r / 30);
// the best set of the known lift: 1 to 10 reps, not marked as a typing mistake, in the last 8 weeks
export function source(S, id, now = Date.now()) { let b = null; for (const h of C.history(S, id)) if (h.t > now - LIMITS.weeks.v * 7 * C.DAY && h.t <= now) for (const q of h.sets) if (q.w > 0 && q.r >= 1 && q.r <= ST.maxReps.v) { const m = max1(q); if (!b || m > b.m) b = { id, w: q.w, r: q.r, t: h.t, m }; } return b; }
const LIGHT = e => e.assist ? null : e.step && e.kind !== 'body' && !e.cardio && !e.quiet && !e.time && !e.dist;
export function find(id, o = {}) {
  const e = EX[id], unit = o.unit || 'kg', now = o.now ?? Date.now(); if (!e || !LIGHT(e) || C.history(o.S || {}, id).length) return null; const hi = o.hi || e.reps[1], st = C.stepOf(e, unit), u = ' ' + unit;
  if (Object.entries(o.hurts || {}).some(([, h]) => how(h)) && !allowed(e, o.hurts)) return { kind: 'light', say: 'Not while it hurts there. Find the weight when it is better.' };
  const L = PAIRS.filter(p => p.to === id).map(p => ({ p, s: source(o.S || {}, p.from, now) })).filter(q => q.s).sort((a, b) => HARD[b.p.sure] - HARD[a.p.sure] || b.s.t - a.s.t), x = L[0];
  const guess = !x ? fromBody(id, { ...o, hi, unit }) : null; if (guess !== null) {
    const bar = C.isBar(e) ? C.barOf(unit) : 0, hand = e.kind === 'dumbbell' && !e.one, by = `A careful first weight for ${C.fmt(Math.round((unit === 'lb' ? o.body.kg * 2.20462 : o.body.kg) * 10) / 10)}${u} body weight.`, feel = ' Do 8 reps, then add weight until 2 or 3 reps are left.';
    const near = bar && guess < bar && guess >= bar * .75 && (o.level === 'middle' || o.level === 'long'); /* somebody who trains already can take the bar when it is only a little more */
    if (bar && guess < bar && !near) return { kind: 'low', w: guess >= st ? guess : 0, body: 1, bar, say: `${by} The bar alone (${C.fmt(bar)}${u}) may be too heavy. ${barWords(guess, bar, unit)}` };
    return { kind: 'body', w: Math.max(guess, st, near ? bar : 0), hand, say: `${by}${/^(machine|cable)$/.test(e.kind) ? ' Machines are very different, so go by feel.' : ''}${feel}` };
  }
  if (!x) return { kind: 'light', say: C.isBar(e) ? `Start with the empty bar (${C.fmt(C.barOf(unit))}${u}). Do 8 reps, then add weight until 2 or 3 reps are left.${comp(e) && pattern(e) !== 'upright' ? '' : ' Too heavy? Take dumbbells.'}` : 'Take a weight you could surely lift 15 times. Do 8 reps, then go up until 2 or 3 are left.' };
  const care = o.level === 'middle' || o.level === 'long' ? 1 : LIMITS.careful.v, w = tidy(down(x.s.m * x.p.k * care / (1 + (hi + LIMITS.left.v) / 30), st)), bar = C.isBar(e) ? C.barOf(unit) : 0, hand = e.kind === 'dumbbell' && !e.one && id !== 'overhead-triceps-extension', from = { id: x.s.id, w: x.s.w, r: x.s.r, t: x.s.t }, name = lowName(EX[x.s.id]);
  if (C.isBar(EX[x.s.id]) && x.s.w <= C.barOf(unit)) return { kind: 'light', say: bar ? `Start with the empty bar (${C.fmt(bar)}${u}), like your ${name}. Do 8 reps, then add weight until 2 or 3 reps are left.` : `Your ${name} with the empty bar only shows that you can lift at least that. Take a weight you could surely lift 15 times, do 8 reps, then go up until 2 or 3 are left.` };
  if (w < Math.max(bar, st)) return { kind: 'low', w: w > 0 ? w : 0, from, say: bar ? `The empty bar (${C.fmt(bar)}${u}) is most likely too heavy. Take dumbbells or a lighter version.` : 'Take the lightest weight there is.' };
  return { kind: 'pair', w, hand, from, sure: x.p.sure, say: `From your ${name}, ${C.fmt(x.s.w)}${u} × ${x.s.r}.` };
}
export function after(e, s, o = {}) {
  const unit = o.unit || 'kg', st = C.stepOf(e, unit), h = C.feelOf(s), lo = o.lo || e.reps[0], bar = C.isBar(e) ? C.barOf(unit) : st; if (!st || !(s?.w > 0) || !(s.r > 0) || s.k === C.WARM) return null; const say = w => ({ w, say: `Next set: ${C.fmt(w)} ${unit}` });
  if (h >= 3 || s.r < lo && !h) { const w = Math.max(bar, tidy(down(s.w * LIMITS.down.v, st))); return w < s.w ? say(w) : null; }
  if (h === 1) { const top = tidy(down(s.w * (o.kind === 'light' || o.kind === 'body' ? LIMITS.find.v : LIMITS.up.v), st)), w = Math.max(tidy(s.w + st), top); return w > s.w * LIMITS.one.v + 1e-9 ? { w: s.w, say: `Next set: ${C.fmt(s.w)} ${unit} again, with 2 more reps` } : say(w); } return null;
}
export const words = () => EVIDENCE['b-table'].why;
