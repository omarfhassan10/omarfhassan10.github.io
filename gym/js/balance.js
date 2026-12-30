// Part of "Sets per muscle": one sentence when one side gets far less than the other. No ratio, no score. A rule of thumb.
//   check(S, o)   o = { now, level, range: { lo, hi } set by the person or nothing, have, hurts, plan: the plan in use (what the plan itself wants is never criticised), quiet: { pushpull: t, ... } }
//        gives null or { k, less, sets: [big side, small side], g, add: exercise, say, why }
//   quiet for 3 months: save quiet[k] = now when the person taps "I want it like this"
import { EX, lowName } from './catalog.js';
import { sides, PAIRS } from './sides.js';
import { how } from './joints.js';
import * as C from './coach.js';
import { num, by, why } from './evidence.js';
import { suggest } from './planmaker.js';
const N = num('f-ratio'), LV = num('sets-level'), DAY = C.DAY;
export const LIMITS = { workouts: { v: N.minWorkouts, id: 'f-ratio', why: 'Workouts in the last 28 days.' }, sets: { v: N.minSets, id: 'f-ratio', why: 'Hard sets of both sides together.' }, factor: { v: N.factor, id: 'f-ratio', why: 'The smaller side has less than half.' }, days: { v: N.days, id: 'f-ratio', why: 'Days looked at.' }, quiet: { v: N.quietDays, id: 'f-ratio', why: 'Days of silence after "I want it like this".' } };
export { PAIRS };
const listed = L => { const o = []; for (const s of L) for (const x of s.ex) if (!x.x && EX[x.id]) o.push([x.id, C.work(x).length]); return o; }, range2 = (o, g) => o.range?.hi ?? by(LV, o.level)[1];
export function check(S, o = {}) {
  const now = o.now ?? Date.now(), from = now - LIMITS.days.v * DAY, L = Object.values(S).filter(s => !s.x && s.t0 >= from && s.t0 <= now && C.did(s)); if (L.length < LIMITS.workouts.v) return null;
  const c = sides(listed(L)), own = o.plan?.plan ? sides(o.plan.plan.flatMap(d => d.ex)) : null, m = C.muscles(S, from, now + 1).m, lo = o.range?.lo ?? by(LV, o.level)[0], sore = Object.keys(o.hurts || {}).filter(p => how(o.hurts[p])), full = Object.keys(m).filter(g => m[g] / 4 >= range2(o, g)), out = [];
  for (const [k, a, b] of PAIRS) { const [x, y] = c[k], small = x < y ? a : b, big = x < y ? b : a, s = Math.min(x, y), t = Math.max(x, y); if (x + y < LIMITS.sets.v || s >= t * LIMITS.factor.v || now - (o.quiet?.[k] || 0) < LIMITS.quiet.v * DAY || sore.some(p => small[2].includes(p))) continue; if (own) { const i = x < y ? 0 : 1; if (own[k][i] < own[k][1 - i] * LIMITS.factor.v) continue; } // the plan itself is like that
    const under = small[1].map(g => [g, (m[g] || 0) / 4]).filter(([, n]) => n < lo).sort((p, q) => p[1] - q[1]); if (!under.length) continue; const used = L.flatMap(s => s.ex.filter(x => !x.x).map(x => x.id)); let add = null, g = null; for (const [h] of under) { add = suggest(h, { level: o.level, have: o.have, hurts: o.hurts, full }, used) || suggest(h, { level: o.level, have: o.have, hurts: o.hurts, full }); g = h; if (add) break; } if (!add) continue; // nothing can be done about it here
    out.push({ k, less: small[0], sets: [Math.round(t), Math.round(s)], g, add, part: s / t, say: `Last 4 weeks: ${Math.round(t)} sets for ${big[0]}, ${Math.round(s)} for ${small[0]}.${used.includes(add) ? ` More sets of ${lowName(EX[add])}?` : ` Add ${/^(?!one\b)[aeiou]/i.test(EX[add].name) ? 'an' : 'a'} ${lowName(EX[add])}?`}`, why: why('f-ratio') }); }
  return out.sort((p, q) => p.part - q.part)[0] || null;
}
