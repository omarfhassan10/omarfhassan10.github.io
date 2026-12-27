// "I feel it in the wrong place": what is known about a feeling, in likely words. Only pairs with a checked text get an answer (research/safety.json g-table).
//   ask(id, g, o)   g = muscle that was tapped, o = { pain, have, hurts, level }
//        gives { kind: 'pain' }                                                pain, not effort: go on to "Something hurts"
//              { kind: 'main', say }                                           it is a muscle this exercise trains
//              { kind: 'normal' | 'helper', say, why, by, tips, mistake, other }   a checked answer
//              { kind: 'none', say, tips, mistake, other }                     no checked answer. Never called wrong
//        tips = at most two short lines, mistake = the name of a mistake that has a moving picture and fits, or null, other = an exercise with less help from that muscle, or null
//   listed()        all pairs [exercise id, muscle] with a checked answer
import { EX, NAMES, main } from './catalog.js';
import { pattern } from './pattern.js';
import { num, why, EVIDENCE } from './evidence.js';
import { mistakes } from './mistakes.js';
import { nearest, simple } from './kit.js';
import { allowed } from './joints.js';
const is = re => e => re.test(e.id), pat = (...p) => e => p.includes(pattern(e)), bar = e => /^(barbell|smith)$/.test(e.kind), flat = e => pattern(e) === 'press' && /bench-press|push-up/.test(e.id) && !/close|diamond|narrow|incline|decline|one-arm|single-arm|band/.test(e.id);
// row of the table, which exercises, which muscles, kind, words. The rows are in the order of data.pairs, so the test can compare them
const T = [
  [0, flat, ['triceps'], 'normal', 'The back of your upper arm works about as hard as the chest here.'], [1, flat, ['fdelt'], 'helper', 'The front of the shoulder helps here, less than the chest.'],
  [2, pat('over'), ['triceps', 'sdelt', 'traps'], 'normal', 'These muscles work in every overhead press.'], [3, e => ['side', 'upright'].includes(pattern(e)), ['traps'], 'normal', 'The neck side always works hard here, even with a light weight.'],
  [4, pat('front'), ['chest'], 'helper', 'The upper chest helps to lift the arm to the front.'], [5, pat('pulldown', 'row'), ['biceps'], 'normal', 'The front of the upper arm bends the elbow in every pull.'],
  [6, is(/^(barbell-row|pendlay-row|underhand-barbell-row|t-bar-row|smith-row|two-arm-dumbbell-row)$/), ['lowback'], 'normal', 'The lower back holds your body up here.'], [7, is(/^(deadlift|trap-bar-deadlift|deficit-deadlift|paused-deadlift|dumbbell-deadlift|kettlebell-deadlift)$/), ['lowback', 'quads'], 'normal', 'Lower back and front thighs work hard in a deadlift.'],
  [8, is(/romanian-deadlift/), ['lowback'], 'helper', 'The lower back holds your body up here. Most of the work is in the back of the legs.'], [9, e => pattern(e) === 'squat' && bar(e), ['lowback'], 'helper', 'The lower back helps, and more the deeper you go.'],
  [10, pat('legpress'), ['glutes', 'hams'], 'helper', 'They help here, and more with the feet high and wide.'], [11, is(/hip-thrust/), ['lowback', 'hams'], 'helper', 'Both help the glutes here.'],
  [12, e => /sit-up|leg-raise|knee-raise/.test(e.id) && ['crunch', 'legraise'].includes(pattern(e)), ['hipflex'], 'normal', 'The front of the hip bends the body here.'], [13, pat('curl'), ['forearm', 'fdelt'], 'helper', 'Forearm and front shoulder often help in curls.']
];
// a fitting mistake that has a moving picture: only when its name is in mistakes.js for this exercise
const FIT = { traps: ['shrug'], lowback: ['back-swings', 'round-back', 'hips-up', 'back-arch', 'swing'], biceps: ['shrug'], fdelt: ['elbows-out', 'elbows-forward'] };
export const rows = T;
const row = (e, g) => T.find(r => r[2].includes(g) && r[1](e)); export const listed = () => Object.values(EX).filter(e => !e.own).flatMap(e => [...new Set(T.filter(r => r[1](e)).flatMap(r => r[2]))].filter(g => !main(e).includes(g)).map(g => [e.id, g]));
const LIGHT = 'Use a lighter weight, go slowly and think of the muscle.';
export function ask(id, g, o = {}) {
  if (o.pain) return { kind: 'pain' }; const e = EX[id], r = row(e, g), M = mistakes(id) || [], mistake = (FIT[g] || []).find(n => M.some(m => m[0] === n)) || null, src = why('g-table'), target = main(e)[0];
  if (r) return { kind: r[3], say: `${r[3] === 'normal' ? 'That is normal.' : 'That is a normal helper.'} ${r[4]}`, why: src.text, by: src.by, tips: target && !main(e).includes(g) && r[3] !== 'normal' ? [LIGHT] : [], mistake, other: main(e).includes(g) ? null : less(e, g, o) };
  if (main(e).includes(g)) return { kind: 'main', say: `This exercise trains your ${NAMES[g].toLowerCase()}.`, tips: [], mistake: null, other: null };
  return { kind: 'none', say: 'There is no checked answer for this place. A feeling is a hint, not proof.', tips: [LIGHT], mistake, other: less(e, g, o) };
}
// an exercise for the same main muscle where the tapped muscle works less
function less(e, g, o) { const was = e.work[g] || 0; if (!was) return null; const L = nearest(e, o.have ?? null, { n: 20, ok: x => allowed(x, o.hurts) && !x.hard && simple(x, e) && pattern(x) === pattern(e) && (x.work[g] || 0) <= was - .2 && main(x).includes(main(e)[0]) }).map(x => x.id || x.e?.id || x); return L[0] || null; }
