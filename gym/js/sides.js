// Counted sets for each muscle and for each side of the body, used by the plan maker, "Balance", "Surprise me" and "Something hurts". One truth for all of them.
//   sets(list)       list = [[id, sets]]: main muscle 1, helping muscle a half
//   PAIRS, sides(list)   pushing and pulling, front and back of the legs, upper body and legs: [big or small side, ...]. A set counts once for a side
//   hold(was, is)    true when a changed day keeps the muscles of the old one: nothing falls by more than a quarter, nothing goes over 11 sets because of the change
import { EX, main, help } from './catalog.js';
import { trains } from './coach.js';
import { num } from './evidence.js';
export const LIMITS = { most: { v: num('sets-session').max, id: 'sets-session', why: 'Counted sets for a muscle in one workout.' }, keep: { v: .75, id: null, why: 'A swap may take at most a quarter of the sets of a muscle that had 3 or more. A choice of this app.' }, from: { v: 3, id: null, why: 'Fewer sets than this are not looked at. A choice of this app.' } };
export function sets(list) { const m = {}; for (const x of list) { const e = EX[x[0]]; if (!e || !trains(e)) continue; for (const g of main(e)) m[g] = (m[g] || 0) + x[1]; for (const g of help(e)) m[g] = (m[g] || 0) + x[1] / 2; } return m; }
const PUSH = ['chest', 'fdelt', 'sdelt', 'triceps'], PULL = ['lats', 'midback', 'rdelt', 'biceps'], FRONT = ['quads'], BACK = ['hams', 'glutes'], ARM = ['shoulder', 'elbow', 'wrist', 'neck', 'upperback'], LEG = ['hip', 'knee', 'ankle', 'lowerback'];
export const PAIRS = [['pushpull', ['pushing', PUSH, ARM], ['pulling', PULL, ARM]], ['legs', ['the front of the legs', FRONT, LEG], ['the back of the legs', BACK, LEG]], ['updown', ['the upper body', [...PUSH, ...PULL], ARM], ['the legs', [...FRONT, ...BACK, 'calves'], LEG]]];
export function sides(list) { const c = {}; for (const [k] of PAIRS) c[k] = [0, 0]; for (const [id, n] of list) { const e = EX[id]; if (!e || !n || !trains(e)) continue; const m = main(e), h = help(e); for (const [k, a, b] of PAIRS) [a, b].forEach((q, i) => c[k][i] += n * (q[1].some(g => m.includes(g)) ? 1 : q[1].some(g => h.includes(g)) ? .5 : 0)); } return c; }
export function hold(was, is) { const a = sets(was), b = sets(is); for (const g in a) if (a[g] >= LIMITS.from.v && (b[g] || 0) < a[g] * LIMITS.keep.v) return false; for (const g in b) if (b[g] > LIMITS.most.v && b[g] > (a[g] || 0)) return false; return true; }
