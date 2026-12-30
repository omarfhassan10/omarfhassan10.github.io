// A plan and the log side by side: what the plan lacks, and three reasons to ask whether it should change. Nothing here changes a plan: every function gives a new list of days, and the person says yes or no.
//   checkPlan(days, o)     o = { level, range: { lo, hi }, have, minutes: the answer in "Make me a plan" or 0, long(day): minutes }   gives { ok, L: [{ k, say, g? , n? }], good: [..] }
//   addSets(days, g, n, o) at most n more counted sets a week for the muscle g: first one set more for what is there, then one new small exercise. gives { days, got, did: [{ id, day, from, to }] } or null
//   replace(days, id, by, o)   drop(days, id, day)
//   ideas(S, p, o)         o = { now, level, range, have, hurts, since: day the plan was taken, quiet: { key: until }, stuck: changes that are being tried, goal }   gives [{ key, k: 'skip' | 'stuck' | 'weak', say, ... }], the most useful first
import { EX, NAMES, main, help, lowName } from './catalog.js';
import * as C from './coach.js';
import * as K from './kit.js';
import * as Sk from './stuck.js';
import * as St from './stronger.js';
import { sets, sides, PAIRS } from './sides.js';
import { suggest, repsOf } from './planmaker.js';
import { allowed, how } from './joints.js';
import { num, by } from './evidence.js';
const DAY = C.DAY, f = C.fmt, low = lowName, MIN = num('plan-sets').min, MOST = num('sets-session').max, HALF = num('f-ratio').factor;
export const LIMITS = {
  rows: { v: 4, id: null, why: 'The last 4 times of a day are looked at. A choice of this app.' }, skips: { v: 3, id: null, why: 'An exercise that was left out 3 of these times, the last one included. A choice of this app.' },
  workouts: { v: 8, id: 'f-ratio', why: 'Workouts in the last 28 days before a muscle is called short of sets.' }, plan: { v: 14, id: null, why: 'Days with the plan before it is judged. A choice of this app.' },
  gap: { v: 2, id: null, why: 'A muscle has to be 2 sets a week or more under the range. A choice of this app.' }, step: { v: 4, id: 'stuck-sets', why: 'At most 4 more sets a week at once: a big jump gave trained people nothing extra.' },
  each: { v: 4, id: null, why: 'At most 4 sets of one exercise. A choice of this app.' }, day: { v: 10, id: null, why: 'At most 10 exercises on a day. A choice of this app.' }, over: { v: 10, id: null, why: 'A day may be 10 minutes longer than the answer before it is said. A choice of this app.' }
};
const copy = D => D.map(d => ({ ...d, ex: d.ex.map(x => [...x]) })), all = D => D.flatMap(d => d.ex), list = a => a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], nm = g => NAMES[g].toLowerCase(), n1 = x => f(Math.round(x * 2) / 2), pl = (n, w) => `${f(n)} ${w}${n === 1 ? '' : 's'}`;
export const weekOf = D => sets(all(D));
const REG = [['chest', 'fdelt', 'sdelt', 'triceps'], ['lats', 'midback', 'rdelt', 'biceps'], ['quads', 'hams', 'glutes', 'calves', 'adductors', 'abductors'], ['abs', 'obliques']], region = g => REG.find(r => r.includes(g)) || [g];

export function checkPlan(D, o = {}) {
  const r = o.range, m = weekOf(D), L = [], good = [], add = (k, say, x = {}) => L.push({ k, say, ...x }), sg = g => m[g] || 0; if (!all(D).length) return { ok: false, L: [{ k: 'empty', say: 'No exercises yet.' }], good };
  const none = C.BIG.filter(g => !sg(g)), few = C.BIG.filter(g => sg(g) && sg(g) < MIN), under = C.BIG.filter(g => sg(g) >= MIN && sg(g) < r.lo), over = C.BIG.filter(g => sg(g) > r.hi), w = g => `${nm(g)} ${n1(sg(g))}`;
  if (none.length) add('none', `No sets for ${list(none.map(nm))}.`, { g: none }); if (few.length) add('few', `Under ${MIN} sets a week: ${list(few.map(w))}. That is too little to build much.`, { g: few });
  if (under.length) add('under', `Under your range of ${r.lo} to ${r.hi} sets: ${list(under.map(w))}.`, { g: under, soft: 1 }); if (over.length) add('over', `Above your range: ${list(over.map(w))}. More than you need, and harder to recover from.`, { g: over, soft: 1 });
  if (!none.length && !few.length) good.push(under.length || over.length ? `Every big muscle gets ${MIN} sets a week or more.` : 'Every big muscle is in your range.');
  for (const d of D) { const q = sets(d.ex), big = C.BIG.filter(g => (q[g] || 0) > MOST).sort((a, b) => q[b] - q[a]); if (big.length) add('day', `${d.name}: ${list(big.map(g => `${n1(q[g])} sets for ${nm(g)}`))}. More than ${MOST} on one day adds little, so spread them.`); if (!d.ex.length) add('blank', `${d.name} has no exercises.`); const ids = d.ex.map(x => x[0]), two = [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))]; if (two.length) add('twice', `${d.name} has ${list(two.map(i => low(EX[i])))} twice.`); }
  const c = sides(all(D)); let even = 1; for (const [k, a, b] of PAIRS) { const [x, y] = c[k], s = x < y ? a : b, t = x < y ? b : a; if (k === 'updown' || Math.max(x, y) < 6 || Math.min(x, y) >= Math.max(x, y) * HALF) continue; even = 0; add('side', `${n1(Math.max(x, y))} sets for ${t[0]}, only ${n1(Math.min(x, y))} for ${s[0]}.`); } if (even) good.push('Pushing and pulling, front and back of the legs: no side gets less than half.');
  if (o.have) { const miss = [...new Set(all(D).map(x => x[0]))].filter(i => EX[i] && !K.can(EX[i], o.have)); if (miss.length) add('kit', `Not possible in your gym: ${list(miss.slice(0, 4).map(i => low(EX[i])))}${miss.length > 4 ? ` and ${miss.length - 4} more` : ''}. The app swaps ${miss.length === 1 ? 'it' : 'them'} on the day.`, { soft: 1 }); }
  if (o.minutes && o.long) { const T = D.map(d => [d.name, o.long(d)]).filter(x => x[1] > o.minutes + LIMITS.over.v); if (T.length) add('long', `Longer than the ${o.minutes} minutes you chose: ${list(T.map(([n, t]) => `${n} about ${t}`))}, warm-up sets included.`, { soft: 1 }); }
  return { ok: !L.some(x => !x.soft), L, good };
}

const fits = (d, was) => { const a = sets(was), b = sets(d.ex); return Object.keys(b).every(g => b[g] <= MOST || b[g] <= (a[g] || 0)); };
export function addSets(D0, g, n, o = {}) {
  const D = copy(D0), did = new Map(), at = () => weekOf(D)[g] || 0, a0 = at(), note = (id, day, from, to) => { const w = did.get(id); did.set(id, { id, day: w?.day ?? day, from: w?.from ?? from, to }); };
  const more = most => { // one set more for an exercise that is there, on all its days, so the coach never sees two lengths of it
    const ids = [...new Set(all(D).filter(x => EX[x[0]] && main(EX[x[0]]).includes(g) && x[1] < most).map(x => x[0]))].map(id => ({ id, X: D.flatMap(d => d.ex.filter(x => x[0] === id).map(x => ({ d, x }))) })).sort((p, q) => p.X[0].x[1] - q.X[0].x[1] || main(EX[p.id]).length - main(EX[q.id]).length || p.X.length - q.X.length);
    for (const { id, X } of ids) { if (at() - a0 + X.length > n + .5) continue; const was = X.map(({ d }) => copy([d])[0].ex), k = X[0].x[1]; for (const { x } of X) x[1]++; if (X.every(({ d }, i) => fits(d, was[i]))) { note(id, D.indexOf(X[0].d), k, X[0].x[1]); return true; } for (const { x } of X) x[1]--; } return false; };
  const fresh = () => { const R = region(g), C1 = D.map((d, i) => ({ d, i, q: sets(d.ex) })).filter(z => z.d.ex.length < LIMITS.day.v && (z.q[g] || 0) + 2 <= MOST).map(z => ({ ...z, r: R.reduce((a, h) => a + (z.q[h] || 0), 0) })).sort((p, q) => (q.r > 0) - (p.r > 0) || (p.q[g] || 0) - (q.q[g] || 0) || q.r - p.r || p.d.ex.length - q.d.ex.length || p.i - q.i); if (!C1.length) return false;
    const m = weekOf(D), full = C.BIG.filter(h => h !== g && (m[h] || 0) >= (o.range?.hi ?? 99)), id = suggest(g, { level: o.level, have: o.have, hurts: o.hurts, full }, all(D).map(x => x[0])); if (!id) return false;
    for (const { d, i } of C1) { const was = d.ex.map(x => [...x]), [lo, hi] = repsOf(id, o.level), z = d.ex.findIndex(x => EX[x[0]] && main(EX[x[0]]).includes('abs') && !main(EX[x[0]]).some(h => h !== 'abs' && C.BIG.includes(h))); let p = z < 0 || g === 'abs' ? d.ex.length : z; while (p > 0 && p < d.ex.length && d.ex[p - 1][4]) p--; /* never between two paired ones */ if (p === d.ex.length && p) d.ex[p - 1][4] = 0; d.ex.splice(p, 0, [id, 2, lo, hi, 0]); if (fits(d, was)) { note(id, i, 0, 2); return true; } d.ex = was; } return false; };
  for (let i = 0; i < 12 && at() - a0 < n - .25; i++) { const left = n - (at() - a0); if (more(3) || left >= 1.5 && fresh() || more(LIMITS.each.v)) continue; break; }
  const got = at() - a0; return got > 0 ? { days: D, got, did: [...did.values()] } : null;
}
export function replace(D0, id, to, o = {}) { const D = copy(D0); let n = 0; for (const d of D) { if (d.ex.some(x => x[0] === to)) { const i = d.ex.findIndex(x => x[0] === id); if (i >= 0) { if (i && d.ex[i - 1][4]) d.ex[i - 1][4] = 0; d.ex.splice(i, 1); n++; } continue; } for (const x of d.ex) if (x[0] === id) { const same = !!EX[to].time === !!EX[id].time && !!EX[to].dist === !!EX[id].dist; x[0] = to; if (!same || !same && x[3] < 1) { x[2] = EX[to].reps[0]; x[3] = EX[to].reps[1]; } n++; } } return n ? D : null; }
export function drop(D0, id, day) { const D = copy(D0), d = D[day], i = d ? d.ex.findIndex(x => x[0] === id) : -1; if (i < 0) return null; if (i && d.ex[i - 1][4]) d.ex[i - 1][4] = d.ex[i][4] && d.ex[i + 1] ? 1 : 0; d.ex.splice(i, 1); return D; }
export const near = (id, D, o = {}) => { const used = new Set(all(D).map(x => x[0])), e = EX[id], x = K.nearest(e, o.have ?? null, { n: 8, ok: x => allowed(x, o.hurts) && K.simple(x, e) && (!x.hard || e.hard) }).map(a => a.id || a.e?.id || a).find(i => EX[i] && !used.has(i)); return x || null; };

// ---- three reasons to ask
export function ideas(S, p, o = {}) {
  const now = o.now ?? Date.now(), out = [], D = p?.plan; if (!D?.length) return out; const L = Object.values(S).filter(s => !s.x && !s.sample && s.t1 && s.t0 <= now && C.did(s)).sort((a, b) => a.t0 - b.t0), calm = k => (o.quiet?.[k] || 0) > now, ofPlan = L.filter(s => s.plan === p.id && !s.short && !s.sore && !s.light && !s.test);
  // 1. in the plan, but nearly always left out
  D.forEach((d, i) => { const R = ofPlan.filter(s => s.day === i); for (const x of d.ex) {
    const id = x[0], key = `skip-${id}`; if (!EX[id] || calm(key) || out.some(q => q.key === key)) continue; const A = R.map(s => { const j = s.ex.findIndex(e => e.id === id); if (j < 0) return null; if (s.ex.some(e => e.id === id && !e.x && C.work(e).length)) return { done: 1, s }; const n = s.ex[j + 1], alt = s.ex[j].x && n && !n.x && C.work(n).length && EX[n.id] && main(EX[n.id]).some(g => main(EX[id]).includes(g)) && !d.ex.some(y => y[0] === n.id) ? n.id : null; return { done: 0, alt, s }; }).filter(Boolean).slice(-LIMITS.rows.v);
    const no = A.filter(a => !a.done); if (no.length < LIMITS.skips.v || A[A.length - 1].done) continue; const alts = no.map(a => a.alt).filter(Boolean), alt = alts.find(a => alts.filter(b => b === a).length >= 2), to = alt || near(id, D, o); out.push({ key, k: 'skip', id, day: i, alt: to, own: alt ? 1 : 0, n: no.length, say: alt ? `${EX[id].name}: you did ${low(EX[alt])} instead, ${no.length} of the last ${A.length} times.` : `${EX[id].name}: left out ${no.length} of the last ${A.length} times.` }); } });
  // 2. no progress for a long time
  for (const id of new Set(all(D).map(x => x[0]))) { const key = `stuck-${id}`; if (!EX[id] || calm(key) || o.stuck?.[id] || out.some(q => q.id === id)) continue; const c = Sk.check(S, id, { now, level: o.level, goal: o.goal, have: o.have, hurts: o.hurts, unit: o.unit }); if (c.state !== 'stuck') continue; const to = near(id, D, o); if (!to) continue; out.push({ key, k: 'stuck', id, alt: to, weeks: c.weeks, say: `${EX[id].name}: ${c.say.charAt(0).toLowerCase() + c.say.slice(1)}`, other: c.change && c.change.k !== 'swap' ? c.change.say : '' }); }
  // 3. a muscle that gets too few sets, in the log and in the plan. One that did not get stronger goes first
  const L28 = L.filter(s => s.t0 >= now - 28 * DAY); if (L28.length >= LIMITS.workouts.v && L[0].t0 <= now - 27 * DAY /* else a short log looks like few sets */ && (!o.since || now - o.since >= LIMITS.plan.v * DAY) && o.range) {
    const m = C.muscles(S, now - 28 * DAY, now + 1).m, w = weekOf(D), G = St.grown(S, { now, level: o.level }), sore = Object.entries(o.hurts || {}).filter(([k]) => how(o.hurts[k])).length > 0, lo = o.range.lo;
    const Q = C.BIG.map(g => ({ g, n: (m[g] || 0) / 4, p: w[g] || 0, flat: !!G[g] && !G[g].clear && !G[g].early })).filter(q => q.n <= lo - LIMITS.gap.v && q.p <= lo - 1 && !calm(`weak-${q.g}`)).sort((a, b) => b.flat - a.flat || a.n / lo - b.n / lo || C.BIG.indexOf(a.g) - C.BIG.indexOf(b.g));
    for (const q of Q) { const n = Math.min(LIMITS.step.v, Math.max(2, Math.ceil(lo - Math.max(q.p, q.n) - 1e-6))), a = addSets(D, q.g, n, o); if (!a || a.got < 1) continue; const got = Math.round(a.got); out.push({ key: `weak-${q.g}`, k: 'weak', g: q.g, n: got, add: a, flat: q.flat, say: `${NAMES[q.g]}: ${q.n < .25 ? 'no sets' : `about ${pl(Math.round(q.n * 2) / 2, 'set')} a week`} in the last 4 weeks. Your range starts at ${lo}.${q.flat ? ' No clear gain in strength there yet.' : ''}` }); break; }
  }
  return out;
}
