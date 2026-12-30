// Three statistics that need care: they say only what the log can carry, and what is still missing. Pure functions: sessions in, answer out. No screen, no network, nothing saved.
//
//   sets(S, o)               how many sets work for you   o = { now, level }
//        { state: 'few' | 'none' | 'clear', say, note, missing, high: { sets, gain, n } | null, low, diff, lo, hi, see, study, pairs, perMuscle: [{ g, sets, from, to, n }] }
//        sets = hard sets a week for a muscle. gain = percent in 4 weeks. diff, lo, hi = high minus low with its range. see = the smallest gap this log could show, study = the gap in studies between so many sets
//   reach(S, id, target, o)  when you will reach a weight   o = { now, level, unit, reps }   target = estimated max, or with reps the weight for so many reps
//        { state: 'few' | 'there' | 'flat' | 'far' | 'when', from, to, say, chance, at, target, speed, missing }   chance = to be there within a year, at = level now with its range, speed = percent a week with its range
//   next(S, id, o)           a round next weight to show first: { target, step, now, unit }, an estimated max, or null
//   type(S, o)               your strength type   o = { now, level }
//        { state: 'few' | 'heavy' | 'reps' | 'middle', say, note, missing, z, sd, lifts: [{ id, state, say, z, sd, heavy, light, missing }] }   z = 0 is the average person, 1 is one usual step between people
//   calm(S, id, first)       the day from which the estimated max of a lift says something about gains. first = its first day
//   LIMITS                   every number that was chosen or taken from a study. id = entry in research/training.json, or null
// How each one was tested on made-up lifters with a known truth: insight/REPORT.md
import { EX, main, lowName } from './catalog.js';
import * as C from './coach.js';
import * as T from './stats.js';
import { num, by } from './evidence.js';
const DAY = C.DAY, WEEK = 7 * DAY, f = C.fmt, NOISE = num('noise');
export const LIMITS = {
  start: { v: 84, id: null, why: 'Days at the start of each lift that are left out. People begin with careful weights and climb fast, so the estimate rises although they are not yet stronger. Set by simulation.' },
  signs: { v: 2, id: null, why: 'Workouts that must show a limit before the careful start is over: a set called hard or with nothing left, a set to failure, or fewer reps at the same weight. Set by simulation.' },
  fall: { v: 2, id: null, why: 'So many reps fewer than in an earlier set with the same weight show a limit.' },
  silent: { v: 182, id: null, why: 'Days after which the start is over also without such a sign. Set by simulation.' },
  // sets
  block: { v: 4, id: null, why: 'Weeks in one stretch. Shorter ones are mostly noise. A choice of this app.' },
  days: { v: 3, id: 'h-trend', why: 'Workouts with a lift in a stretch before its average counts.' },
  pairs: { v: 10, id: null, why: 'Steps from one stretch to the next that are needed. With fewer the test is wrong too often. Set by simulation.' },
  side: { v: 3, id: null, why: 'Steps with more sets, and steps with fewer, that are needed. A choice of this app.' },
  apart: { v: 1.25, id: null, why: 'Stretches with more sets must have at least a quarter more than the others. A choice of this app.' },
  spare: { v: { 2: 3.4, 3: 1.5, 4: .3 }, id: 'effort-accuracy', why: 'Reps really left after Good, Hard and Nothing left, because people guess about 1 too few. Easy says only 4 or more, so it is left out, like sets with no answer.' },
  gap: { v: 14, id: 'break-return', why: 'More days than this without a workout are a break.' },
  back: { v: 35, id: 'break-loss', why: 'Days after a break that are left out. Lost strength comes back in about 5 weeks (Halonen and others 2024), so the first weeks look faster than they are.' },
  sure: { v: [2.326, 3.7, 6.8], id: null, why: 'Limit of the test: 1 in 50 by chance, and it must also hold without the newest stretch. That keeps false alarms under 5 in 100 for monthly looks. Set by simulation.' },
  fake: { v: 1, id: null, why: 'Percent in 4 weeks for each step of ln(1 + sets) that the way of training alone can fake: with fewer sets the weight goes up sooner. A gap must be clearly bigger. Set by simulation.' },
  study: { v: [.21, 8.14, 10.42], id: 'sets-strength', why: 'Percent more strength for one more set a week, around so many sets, after so many weeks (Pelland and others 2026, numbers from the open preprint). Each further set adds less: it follows 1 / sets.' },
  // reach
  points: { v: T.LIMITS.trendPoints.v, id: 'h-trend', why: 'Workouts with the lift before a date is given.' },
  span: { v: T.LIMITS.trendDays.v, id: 'h-trend', why: 'Days they must cover.' },
  off: { v: 21, id: 'break-loss', why: 'Up to 3 weeks without the lift cost nothing that can be measured. Longer counts as a break.' },
  window: { v: 40, id: null, why: 'Weeks looked at. Older workouts say little about the speed of today. A choice of this app.' },
  speed: { v: { new: [.55, .4], early: [.4, .32], middle: [.2, .18], long: [.08, .1], unknown: [.16, .17] }, id: 'goal-pace', why: 'Percent a week at the place below: usual speed and how much people differ. Later on the curve both are smaller. It lies between the curve of goal-pace started again today and the same curve followed on. The log takes over as it grows.' },
  place: { v: { new: 6, early: 16, middle: 60, long: 160, unknown: 40 }, id: 'goal-pace', why: 'Weeks of training behind the person when the log starts, by what they said. The weeks in the log are added.' },
  least: { v: .05, id: null, why: 'Percent a week that people differ in speed at least, also late on the curve. A choice of this app.' },
  drift: { v: 40, id: null, why: 'Weeks after which the speed can be a different one. Set by simulation.' },
  own: { v: 12, id: 'noise', why: 'The published noise counts like 12 workouts when the own noise is measured.' },
  wild: { v: 2.5, id: null, why: 'A day further away than 2.5 times the noise counts less. A choice of this app.' },
  range: { v: .1, id: null, why: 'The range leaves out 1 in 10 on each side. On made-up lifters it held the true day in 60 to 75 of 100 cases, because real speeds change. A narrower one gave dates more often, but for people who follow the coach only half of them were right.' },
  high: { v: .45, id: null, why: 'The chance within a year came out a little too high in the middle (said 3 to 4 in 10, true 2 to 3). This brings it down to what was true. From the simulation.' },
  most: { v: 52, id: null, why: 'Weeks. No date further away than a year.' },
  flat: { v: .85, id: null, why: 'If a rise is less sure than this, and a year is not enough, it says that the line is flat. A choice of this app.' },
  round: { v: { kg: [1, 2.5, 5, 10, 20, 25], lb: [2.5, 5, 10, 25, 50] }, id: null, why: 'Round steps for the next weight. A choice of this app.' },
  big: { v: .075, id: null, why: 'A round step is at most 7.5% of the weight. A choice of this app.' },
  close: { v: 1.02, id: 'noise', why: 'A round weight less than 2% away is practically reached, so the one after it is shown.' },
  // type
  heavy: { v: [1, 5], id: null, why: 'Reps in a heavy set. A choice of this app.' },
  light: { v: [8, 12], id: 'effort-accuracy', why: 'Reps in a lighter set. Above 12 the feeling for reps left is rough.' },
  longest: { v: 20, id: null, why: 'Sets with more reps are left out. Which sets count is decided by the weight (light enough for 12 reps on average is the limit), because leaving out good days would make everybody look bad at reps.' },
  weeks: { v: 26, id: 'conditions', why: 'Weeks looked at.' },
  each: { v: 4, id: null, why: 'Workouts with heavy sets, and with lighter sets, before a lift counts. A choice of this app.' },
  lifts: { v: 2, id: null, why: 'Lifts that count before something is said about the person. With one it was too often wrong. Set by simulation.' },
  curve: { v: { bench: [[1, 1], [4, .9], [8.8, .8], [14.1, .7], [20, .6]], press: [[1, 1], [9, .9], [13.1, .8], [19, .7], [27, .6]], other: [[1, 1], [5, .9], [9.5, .8], [15, .7], [21, .6]] }, id: 'e1rm', why: 'Reps that people do on average with a share of their max (Nuzzo and others 2024). The last pair of each only closes the line.' },
  people: { v: .3, id: 'e1rm', why: 'How much people differ: 2.5 reps at 80% (Nuzzo and others 2024), as a part of the reps.' },
  lean: { v: { bench: .08, press: .16, other: .17 }, id: 'e1rm', why: 'How well the average itself is known for one lift: from the ranges in the study, and from how much lifts differ.' },
  shared: { v: .7, id: null, why: 'How much of the type is the same in all lifts of a person, and how much belongs to one lift. Not measured, so half and half.' },
  left: { v: { hard: [1.5, 1.7], none: [.3, .4] }, id: 'effort-accuracy', why: 'Reps that were really left after "Hard" and after "Nothing left", for short and for long sets. People guess about 1 too few, and guess better in short sets. To failure is 0.' },
  guess: { v: .4, id: 'effort-accuracy', why: 'Doubt that stays with any number of sets, because one person can guess worse in long sets than others.' },
  tired: { v: [1.5, 1], id: null, why: 'Percent weaker for each set done before, and its doubt. The own log corrects it.' },
  set: { v: 2.8, id: 'effort-accuracy', why: 'Percent. Noise of one set: whole reps and a guess of the reps left.' },
  speak: { v: .92, id: null, why: 'It names a type only when it is this sure that the person is on that side of the average person. Set by simulation.' },
  narrow: { v: .7, id: null, why: 'Doubt (in steps between people) that must be reached before it says "close to most people". More sets hardly make it smaller than .6, because the average itself is not known better.' }
};
const V = k => LIMITS[k].v, sum = (a, g = x => x) => a.reduce((x, y) => x + g(y), 0), mean = a => sum(a) / a.length, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), pl = (n, w) => `${n} ${w}${n === 1 ? '' : /ch$/.test(w) ? 'es' : 's'}`;
const yet = m => /^(\d|About|More|This needs about)/.test(m) ? `Not enough yet. ${m}` : m; // only where something can still be collected
const r1 = x => Math.round(x * 10) / 10 || 0;
// the share of a normal curve below z
const phi = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), p = .3989423 * Math.exp(-z * z / 2) * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
// workouts that count: not deleted, not in the future. Example workouts only while there is nothing else
const past = (S, now) => { const L = Object.values(S || {}).filter(s => s && !s.x && s.ex && s.t0 <= now && C.did(s)), own = L.filter(s => !s.sample); return (own.length ? own : L).sort((a, b) => a.t0 - b.t0); };
const asLog = L => Object.fromEntries(L.map(s => [s.id, s]));
// the day from which the estimated max of a lift says something about gains: the careful start is over
export function calm(S, id, first) { let n = 0, t = Infinity; for (const h of C.history(S, id).reverse()) if (h.sets.some((q, i) => C.feelOf(q) >= 3 || h.sets.slice(0, i).some(z => (z.w || 0) === (q.w || 0) && z.r - q.r >= V('fall'))) && ++n === V('signs')) { t = h.t; break; } return Math.max(first + V('start') * DAY, Math.min(t, first + V('silent') * DAY)); }
// one step of a Kalman filter: a measured y = h · x + noise with variance r. A reading too far away counts less
function see(x, P, h, y, r) {
  const n = x.length, Ph = P.map(p => sum(p.map((v, j) => v * h[j]))); let v = r, e = y; for (let i = 0; i < n; i++) { v += h[i] * Ph[i]; e -= h[i] * x[i]; }
  const q = Math.abs(e) / Math.sqrt(v); if (q > V('wild')) v *= (q / V('wild')) ** 2; for (let i = 0; i < n; i++) { x[i] += Ph[i] * e / v; for (let j = 0; j < n; j++) P[i][j] -= Ph[i] * Ph[j] / v; }
}

// ---------------------------------------------------------------- how many sets work for you
const CAUSE = 'This shows what went together in your log, not what caused it.';
const limit = d => { const [a, b, c] = V('sure'); return a + b / d + c / d ** 2; };
// the unknowns of a few equations, or null when the columns say the same
function solve(A, b) { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; if (Math.abs(M[p][i]) < 1e-9) return null; [M[i], M[p]] = [M[p], M[i]]; for (let k = 0; k < n; k++) if (k !== i) { const q = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= q * M[i][j]; } } return M.map((r, i) => r[n] / r[i]); }
// the log cut into stretches of 4 weeks that never move: the first one starts with the first week. The running one is left out, so a new look has something new only every 4 weeks
function stretches(L, now) {
  const n = V('block'), t0 = T.monday(L[0].t0), at = i => T.monday(t0, i * n), B = []; for (let i = 0; at(i + 1) <= now; i++) B.push({ t: at(i), end: at(i + 1), S: [], bad: false }); let k = 0; for (const s of L) { while (k < B.length && s.t0 >= B[k].end) k++; if (k < B.length) B[k].S.push(s); }
  for (let i = 1; i <= L.length; i++) { const a = L[i - 1].t0, b = L[i]?.t0 ?? now; if (b - a > V('gap') * DAY) for (const x of B) if (x.end > a && x.t < b + V('back') * DAY) x.bad = true; }
  for (const b of B) { b.m = C.muscles(asLog(b.S), -Infinity).m; for (const g in b.m) b.m[g] /= n; } return B;
}
// the best estimated max of each day with the reps that were left counted in. The shown estimate cannot be used here: with fewer sets the last one goes better, so the coach adds weight sooner and the estimate rises, although the person is not stronger
function felt(S, id) { const e = EX[id]; if (!C.trains(e) || e.assist || e.time || e.dist || C.noMax(e)) return []; return C.history(S, id).filter(h => !T.soft(S[h.sid])).map(h => ({ t: h.t, v: Math.max(0, ...h.sets.map(q => { const n = V('spare')[C.feelOf(q)], w = C.loadOf(e, q); return n === undefined || !(w > 0) || q.r > T.LIMITS.maxReps.v ? 0 : w * (1 + (q.r + n) / 30); })) })).filter(p => p.v > 0).reverse(); }
// one row for each lift and each step between two stretches: the change of its average estimated max, in percent. The careful first weeks of each lift are left out
function steps(L, B, now, level) {
  const R = [], W = V('days'), A = asLog(L); for (const id of new Set(L.flatMap(s => s.ex.filter(x => !x.x && EX[x.id]).map(x => x.id)))) {
    const g = main(EX[id]), P = felt(A, id), t1 = P.length ? calm(A, id, P[0].t) : 0; if (!g.length || P.length < 2 * W) continue; const M = B.map(() => []); let k = 0; for (const p of P) { while (k < B.length && p.t >= B[k].end) k++; if (k < B.length && B[k].t >= t1) M[k].push(Math.log(p.v) * 100); }
    const n = B.map(b => mean(g.map(x => b.m[x] || 0))); for (let j = 1; j < B.length; j++) { const a = M[j - 1], b = M[j]; if (B[j].bad || B[j - 1].bad || a.length < W || b.length < W) continue; const x0 = Math.log(1 + n[j - 1]), x1 = Math.log(1 + n[j]); R.push({ id, j, d: mean(b) - mean(a), x: (x0 + x1) / 2, jump: x1 - x0, late: 1 / (j + 1), n: (n[j - 1] + n[j]) / 2, w: 1 / (1 / a.length + 1 / b.length + .1) }); }
  } return R;
}
// percent more in 4 weeks for each step of ln(1 + sets), every lift compared only with itself.
// u: days with more sets are more tiring and have more tries, so the level moves at once, and that is not a gain. l: gains get smaller with time
function fit(R) {
  const L = {}; for (const r of R) (L[r.id] ||= []).push(r); const Q = Object.values(L).filter(a => a.length > 1).flatMap(a => { const W = sum(a, r => r.w), [d, x, u, l] = ['d', 'x', 'jump', 'late'].map(k => sum(a, r => r.w * r[k]) / W); return a.map(r => ({ r, w: r.w, d: r.d - d, x: r.x - x, u: r.jump - u, l: r.late - l })); }); if (!Q.length) return null;
  const J = [...new Set(Q.map(q => q.r.j))], S = (a, b) => sum(Q, q => q.w * q[a] * q[b]), K = ['u', 'l'].filter(k => S(k, k) > 1e-6), X = ['x', ...K], df = J.length - 2 - K.length; if (df < 2) return null; const c = K.length ? solve(K.map(a => K.map(b => S(a, b))), K.map(a => S(a, 'x'))) : [], all = solve(X.map(a => X.map(b => S(a, b))), X.map(a => S(a, 'd'))); if (!c || !all) return null;
  // all lifts of one step share the same good and bad weeks, so a step counts as one piece of evidence, however many lifts it has
  const G = {}; let zz = 0; for (const q of Q) { const z = q.x - sum(K.map((k, i) => c[i] * q[k])), e = q.d - sum(X.map((k, i) => all[i] * q[k])); zz += q.w * z * z; G[q.r.j] = (G[q.r.j] || 0) + q.w * z * e; } if (zz < 1e-6) return null;
  const se = Math.sqrt(sum(Object.values(G), v => v * v) * J.length / df) / zz; return { b: all[0], se, df, t: Math.sign(all[0]) * Math.max(0, Math.abs(all[0]) - V('fake')) / se, Q, J }; // t: how far beyond what the way of training alone can fake
}
export const inner = { steps, stretches, fit, limit, past }; // for the simulations only
const rs = x => f(Math.round(x)), way = g => `${g < 0 ? 'down' : 'up'} ${f(Math.abs(g))}%`;
export function sets(S, o = {}) {
  const now = o.now ?? Date.now(), L = past(S, now), out = (state, say, x = {}) => ({ state, say, note: CAUSE, missing: null, high: null, low: null, diff: null, lo: null, hi: null, see: null, study: null, pairs: 0, perMuscle: [], ...x }), few = (m, x) => out('few', yet(m), { missing: m, ...x }), long = Math.round((V('pairs') + 1) * V('block') / 4.345 + V('start') / 30.4); if (!L.length) return few(`This needs about ${long} months of regular training.`);
  const level = C.levelNow(asLog(L), o.level, now), B = stretches(L, now), R = steps(L, B, now, level), J = [...new Set(R.map(r => r.j))].sort((a, b) => a - b), lack = V('pairs') - J.length, G = {}; for (const b of B) if (!b.bad && b.S.length) for (const g of C.BIG) (G[g] ||= []).push(b.m[g] || 0);
  const base = { pairs: J.length, perMuscle: Object.entries(G).filter(([, a]) => a.length > 1 && Math.max(...a) > 0).map(([g, a]) => ({ g, sets: r1(mean(a)), from: r1(Math.min(...a)), to: r1(Math.max(...a)), n: a.length })) }, same = (a, b) => few(`Your sets were about the same the whole time${a ? ` (about ${rs(a) === rs(b) ? rs(a) : `${rs(a)} to ${rs(b)}`} a week for a muscle)` : ''}, so there is nothing to compare. That is fine.`, base);
  const W = L.flatMap(s => s.ex.filter(x => !x.x && EX[x.id] && C.trains(EX[x.id])).flatMap(C.work)), told = W.filter(q => C.feelOf(q)).length >= W.length / 2;
  if (lack > 0) return few(`About ${pl(lack * V('block') + (J.length ? 0 : V('block')), 'more week')} with the same lifts and no long break.${told ? '' : ' And say how hard your sets were, or a gain cannot be told from careful weights.'}`, base); const F = fit(R); if (!F) return same();
  // is a step one with more sets or with fewer? By the average of its lifts, each against its own usual
  const avg = (a, g) => sum(a, q => q.w * g(q)) / sum(a, q => q.w), side = new Map(F.J.map(j => [j, avg(F.Q.filter(q => q.r.j === j), q => q.x)])), hi = F.Q.filter(q => side.get(q.r.j) > 0), lo = F.Q.filter(q => side.get(q.r.j) <= 0); if (!hi.length || !lo.length) return same();
  const nh = new Set(hi.map(q => q.r.j)).size, nl = F.J.length - nh, sh = avg(hi, q => q.r.n), sl = avg(lo, q => q.r.n); if (!(sh >= sl * V('apart'))) return same(Math.min(sl, sh), Math.max(sl, sh)); if (Math.min(nh, nl) < V('side')) return few(`More weeks with ${nh < nl ? 'more' : 'fewer'} sets than usual are missing. Do not change your training only for this.`, base);
  const d0 = avg(F.Q, q => q.r.d), xh = avg(hi, q => q.x), xl = avg(lo, q => q.x), dx = xh - xl, k = limit(F.df), [sg, sn, sw] = V('study'), info = { ...base, high: { sets: r1(sh), gain: r1(d0 + F.b * xh), n: nh }, low: { sets: r1(sl), gain: r1(d0 + F.b * xl), n: nl }, diff: r1(F.b * dx), lo: r1((F.b - 2 * F.se) * dx), hi: r1((F.b + 2 * F.se) * dx), see: r1((k * F.se + V('fake')) * dx), study: r1(sg * sn ** 2 / sw * V('block') * (1 / Math.max(2, sl) - 1 / Math.max(2, sh))), t: F.t };
  // clear only when it also holds without the newest stretch: one lucky month is not enough
  const F2 = Math.abs(F.t) > k ? fit(R.filter(r => r.j !== J[J.length - 1])) : null, clear = F2 && Math.abs(F2.t) > limit(F2.df) && Math.sign(F2.b) === Math.sign(F.b), A = `With about ${rs(sh)} sets a week for a muscle your lifts went ${way(info.high.gain)} in 4 weeks, with about ${rs(sl)} ${way(info.low.gain)}`;
  return clear ? out('clear', `${A}. That gap is more than chance. ${F.b > 0 ? 'More' : 'Fewer'} sets went with faster gains.`, info) : out('none', `No clear link so far. ${A}. That can be chance. Your log can only show a gap of about ${f(info.see)}% or more. In studies it was about ${f(info.study)}%.`, info);
}

// ---------------------------------------------------------------- when you will reach a weight
// Two hidden numbers follow the lift: how strong (level) and how fast it rises (speed). Every workout corrects both a little. The speed gets smaller along the known curve, a x ln(1 + weeks), and can change with time.
const wk = t => t / WEEK;
const curve = said => { const [m, u] = by(V('speed'), said), p = by(V('place'), said); return { place: p, m: s => m * p / s, v: s => Math.max(u * p / s, V('least')) ** 2 }; }; // usual speed and how much people differ after s weeks of training, by what they said about themselves
function move(x, P, dt, s, K) { // dt weeks further. s = weeks of training behind the person, K = the curve above. More numbers after the first two are carried along
  const n = x.length, m = K.m(s), v = K.v(s), g = s * Math.log(1 + dt / s), c = Math.exp(-dt / V('drift')), k = s / (s + dt), q = v * (1 - c * c); x[0] += g * x[1]; x[1] = k * (c * x[1] + (1 - c) * m);
  for (let j = 0; j < n; j++) P[0][j] += g * P[1][j]; for (let j = 0; j < n; j++) P[j][0] += g * P[j][1]; for (let j = 0; j < n; j++) P[1][j] *= k * c; for (let j = 0; j < n; j++) P[j][1] *= k * c; P[0][0] += q * dt * dt / 3; P[0][1] += q * dt / 2; P[1][0] += q * dt / 2; P[1][1] += q;
}
function line(S, id, now, level) { // the workouts that say something about the speed, or what is in the way
  const e = EX[id], l = e && C.trains(e) && !e.assist ? T.lift(S, id, 'all', now, level) : null; if (!l || l.kind !== 'orm') return { why: !e ? 'This exercise is not known.' : l?.days && C.SHARE[id] ? 'This needs your body weight and sets of 10 reps or fewer. Then your max can be estimated.' : 'This works for lifts with a weight and sets of 10 reps or fewer.' };
  const P = l.line.filter(p => !p.soft), off = V('off') * DAY; if (!P.length) return { why: `${pl(V('points'), 'more workout')} with this lift.` }; const gone = T.daysBetween(P[P.length - 1].t, now); if (now - P[P.length - 1].t > off) return { why: `Your last time was ${gone} days ago. Do it again for a few weeks first.` };
  let a = 0; for (let i = 1; i < P.length; i++) if (P[i].t - P[i - 1].t > off) a = i; const c0 = calm(S, id, P[0].t), c1 = a ? P[a].t + V('back') * DAY : 0, c = Math.max(c0, c1), Q = P.filter(p => p.t >= Math.max(c, now - V('window') * WEEK)), left = pl(Math.max(1, Math.ceil((c - now) / WEEK)), 'week');
  if (now < c) return { why: c1 > c0 ? `You had a break. Strength comes back fast at first, so a date would be wrong. Look again in ${left}.` : `The first weeks with a lift go up fast, because people start with careful weights. That says little about later. Look again in ${left}${c0 > P[0].t + V('start') * DAY ? ', or sooner if you say how hard your sets were' : ''}.` };
  const need = V('points') - Q.length, d = Q.length ? Math.ceil(V('span') - (Q[Q.length - 1].t - Q[0].t) / DAY) : V('span'); return need > 0 ? { why: `${pl(need, 'more workout')} with this lift.` } : d > 0 ? { why: `${pl(d, 'more day')} with this lift.` } : { Q, first: P[0].t };
}
function follow(l, level, now, said) { // the level and the speed today, with their doubt
  const Q = l.Q, y = Q.map(p => Math.log(p.v) * 100), cv = by(NOISE.cv, level), D = y.slice(1).map((v, i) => Math.min((v - y[i]) ** 2 / 2, 9 * cv ** 2)), own = V('own'), sd = clamp(Math.sqrt((own * cv ** 2 + sum(D)) / (own + D.length)), NOISE.ownMin, NOISE.ownMax), K = curve(said);
  let t = Q[0].t, s = K.place + wk(t - l.first); const x = [y[0], K.m(s)], P = [[sd * sd * 4, 0], [0, K.v(s)]], go = to => { const dt = wk(to - t); if (dt > 0) { move(x, P, dt, s, K); s += dt; t = to; } }; Q.forEach((p, i) => { go(p.t); see(x, P, [1, 0], y[i], sd * sd); }); go(now); return { x, P, s, K };
}
const when = (t, now) => { const d = new Date(t), k = d.getDate(); return `${k <= 10 ? 'early' : k <= 20 ? 'mid' : 'late'} ${d.toLocaleDateString('en-GB', { month: 'long' })}${d.getFullYear() !== new Date(now).getFullYear() ? ` ${d.getFullYear()}` : ''}`; };
const unitOf = (L, o) => o.unit || L[L.length - 1]?.unit || 'kg';
export function reach(S, id, target, o = {}) {
  const now = o.now ?? Date.now(), A = past(S, now), L = asLog(A), unit = unitOf(A, o), e = EX[id], out = (state, say, x = {}) => ({ state, from: null, to: null, say, chance: null, at: null, target: null, speed: null, missing: null, ...x }), few = m => out('few', yet(m), { missing: m }); if (!(target > 0)) return few('Choose a weight first.');
  const level = C.levelNow(L, o.level, now), l = line(L, id, now, level); if (l.why) return few(l.why); const goal = o.reps ? C.orm(C.loadOf(e, { w: target, r: o.reps, t: now }), o.reps) : target; if (!(goal > 0)) return few('Choose 10 reps or fewer.');
  const { x, P, s, K } = follow(l, level, now, o.level), y = Math.log(goal) * 100, z = 1.2816, ex = q => Math.exp(q / 100), s0 = Math.sqrt(P[0][0]), sb = Math.sqrt(P[1][1]), what = `${f(target)} ${unit}${o.reps ? ` for ${pl(o.reps, 'rep')}` : ''}`, info = { target: goal, at: { v: ex(x[0]), lo: ex(x[0] - z * s0), hi: ex(x[0] + z * s0) }, speed: { v: x[1], lo: x[1] - z * sb, hi: x[1] + z * sb } }, at = `Your estimated max${C.SHARE[id] ? ', body included,' : ''} is about ${f(Math.round(info.at.v * 2) / 2)} ${unit}`;
  if (x[0] >= y) return out('there', `${at} now. That is enough for ${what}.`, info);
  // how sure is it that the weight is reached after w weeks? The first day with 1 in 10, and the first with 9 in 10
  const cut = V('range'), step = 1 / 7, p0 = phi((x[0] - y) / s0), up = phi(x[1] / sb), X = [...x], Q = P.map(r => [...r]), G = [p0]; while (G.length <= V('most') * 7) { const i = G.length; move(X, Q, step, s + (i - 1) * step, K); G.push(Math.max(G[i - 1], phi((X[0] - y) / Math.sqrt(Q[0][0])))); }
  // if a year is not enough for the late end, the range may lean to the early side: it still holds as much
  const p = G[G.length - 1], b1 = Math.min(1 - cut, p), a1 = Math.max(0, b1 - 1 + 2 * cut), first = q => { const i = G.findIndex(g => g >= q); return i < 0 ? null : i; }, b = p >= 1 - 2 * cut ? first(b1) : null, a = b === null ? first(cut) : first(a1);
  const day = n => n === null ? null : T.midnight(now, n), from = a === 0 ? now : day(a), to = day(b), q0 = p - V('high') * p * (1 - p) ** 2, tenth = Math.round(q0 * 10), odds = tenth < 1 ? 'less than 1 in 10' : tenth > 9 ? 'more than 9 in 10' : `about ${tenth} in 10`, I = { ...info, chance: q0 }, F = from && when(from, now), Z = to && when(to, now);
  if (to) return out('when', a === 0 ? `${at} now. ${what} can come any day, and most likely by ${Z}, if you go on like this.` : F === Z ? `${what}: most likely in ${F}, if you go on like this.` : `${what}: most likely between ${F} and ${Z}, if you go on like this.`, { ...I, from, to });
  if (up < V('flat')) return out('flat', `The chance to reach ${what} within a year is ${odds}. ${at}, and it has not clearly gone up lately. So a date would be a guess.`, I);
  return out('far', from ? `The chance to reach ${what} within a year is ${odds}. A date would be a guess: it can come ${a < 14 ? 'soon' : `from ${F} on`} or take longer than a year.` : `${what} is most likely more than a year away. Take a closer weight first.`, { ...I, from });
}
export function next(S, id, o = {}) { // the level comes from the filter when there is enough, before that from the middle of the last 4 weeks
  const now = o.now ?? Date.now(), A = past(S, now), L = asLog(A), unit = unitOf(A, o), level = C.levelNow(L, o.level, now), e = EX[id], l = e && C.trains(e) && !e.assist ? T.lift(L, id, 'all', now, level) : null, P = l?.kind === 'orm' ? l.line.filter(p => !p.soft) : []; if (!P.length) return null;
  const q = line(L, id, now, level), z = P[P.length - 1].t, v = q.why ? T.median(P.filter(p => z - p.t < 28 * DAY).map(p => p.v)) : Math.exp(follow(q, level, now, o.level).x[0] / 100), R = V('round')[unit === 'lb' ? 'lb' : 'kg'], st = R.filter(r => r <= v * V('big')).pop() || R[0]; const best = Math.max(v, ...P.filter(p => z - p.t < 56 * DAY).map(p => p.v)); /* never a weight that the line on the same page has already passed */ return { target: C.round(Math.max(Math.ceil(v * V('close') / st - 1e-9), Math.floor(best / st + 1e-9) + 1) * st, .5), step: st, now: v, unit };
}

// ---------------------------------------------------------------- your strength type
// One model for all sets of a lift close to the end, light and heavy: weight = max of that day x the average share for so many reps x what is special about the person. Hidden numbers: max, its speed, the form of the day, the type, how much a set tires.
const curveOf = e => /leg-press/.test(e.id) ? 'press' : /bench-press/.test(e.id) ? 'bench' : 'other';
const share = (c, n) => { const A = V('curve')[c]; let i = 1; while (i < A.length - 1 && n > A[i][0]) i++; const [r0, p0] = A[i - 1], [r1, p1] = A[i]; return Math.log(p0) + (Math.log(p1) - Math.log(p0)) * (Math.max(1, n) - r0) / (r1 - r0); };
// the other way round: how many reps an average person does with this ln of the share. From the weight, which is chosen before the set, never from the reps done: a good day brings more reps, and that is not a type
const repsAt = (c, x) => { const A = V('curve')[c]; let i = 1; while (i < A.length - 1 && x < Math.log(A[i][1])) i++; const [r0, p0] = A[i - 1], [r1, p1] = A[i]; return clamp(r0 + (r1 - r0) * (x - Math.log(p0)) / (Math.log(p1) - Math.log(p0)), 1, 15); };
// how many percent more somebody lifts for n reps who is one step better at reps than most people with the same max
const lean = (c, n) => 100 * (share(c, 1 + (n - 1) / Math.exp(V('people'))) - share(c, n));
const leftOf = q => { if (q.f) return 0; const h = C.feelOf(q), A = h === 3 ? V('left').hard : h === 4 ? V('left').none : null; return A && A[0] + (A[1] - A[0]) * clamp((q.r - 5) / 3, 0, 1); };
const within = (q, k) => q.r >= V(k)[0] && q.r <= V(k)[1];
function hardSets(L, a) { // { lift: [{ t, S: [{ q, w, n, k }] }] }   n = reps with the ones left, k = how many sets for this lift came before, and half of those for its main muscles
  const R = {}; for (const s of L) { if (s.t0 < a || T.soft(s)) continue; const done = {}, day = {}; for (const x of s.ex) { const e = EX[x.id]; if (x.x || !e || !C.trains(e)) continue; const W = C.work(x), ms = main(e), ok = !e.assist && !e.time && !e.dist && !C.noMax(e), D = day[x.id] ||= { k: .5 * Math.max(0, ...ms.map(g => done[g] || 0)), S: [] };
      for (const q of W) { const n = leftOf(q), w = ok ? C.loadOf(e, q) : 0; if (w > 0 && !q.q && n !== null && q.r <= V('longest')) D.S.push({ q, w, n: q.r + n, k: Math.min(5, D.k) }); D.k++; } for (const g of ms) done[g] = (done[g] || 0) + W.length; } for (const id in day) if (day[id].S.length) (R[id] ||= []).push({ t: s.t0, S: day[id].S }); } return R;
}
function typeOf(id, D, level, said) { // the type for one lift and its variance. x = [max, speed, form of the day, type, tired]
  const c = curveOf(EX[id]), cv = by(NOISE.cv, level), K = curve(said), wide = 9, [k0, k1] = V('tired'), y = s => (Math.log(s.w) - share(c, s.n)) * 100, s0 = K.place, x = [y(D[0].S[0]), K.m(s0), 0, 0, k0], P = [400, K.v(s0), cv * cv, wide, k1 * k1].map((v, i) => [0, 0, 0, 0, 0].map((_, j) => i === j ? v : 0)); let t = D[0].t, s = s0;
  for (const d of D) { const dt = wk(d.t - t); if (dt > 0) { move(x, P, dt, s, K); P[0][0] += .15 * dt; s += dt; t = d.t; } x[2] = 0; for (let j = 0; j < 5; j++) P[2][j] = P[j][2] = 0; P[2][2] = cv * cv; for (const q of d.S) { const n = repsAt(c, Math.log(q.w) - x[0] / 100); if (n <= V('light')[1]) see(x, P, [1, 0, 1, lean(c, n), -q.k], y(q), V('set') ** 2); } }
  const v = 1 / Math.max(1e-3, 1 / P[3][3] - 1 / wide); return { z: x[3] * (1 + v / wide), v: v + (V('lean')[c] / V('people')) ** 2 + V('guess') ** 2 }; // the wide start is taken out again. The last two do not shrink with more sets
}
const verdict = (z, sd) => { const sure = V('speak'); return phi(z / sd) >= sure ? 'reps' : phi(-z / sd) >= sure ? 'heavy' : sd <= V('narrow') && phi((1 - z) / sd) - phi((-1 - z) / sd) >= .8 ? 'middle' : 'few'; };
const TYPE = { heavy: 'You are better at heavy sets with few reps than most people with the same max.', reps: 'You can do more reps than most people with the same max.', middle: 'No clear side: you are close to most people.' }, HABIT = 'It also depends on what you practise. Heavy training makes you better at heavy sets, long sets make you better at long sets.';
export function type(S, o = {}) {
  const now = o.now ?? Date.now(), L = past(S, now), level = C.levelNow(asLog(L), o.level, now), D = hardSets(L, now - V('weeks') * WEEK), sh = V('shared') ** 2, reps = k => `${pl2(V(k))} reps`, A = [], pick = (z, sd, m) => { const state = verdict(z, sd); return state !== 'few' ? { state, missing: null, say: TYPE[state] } : sd > V('narrow') ? { state, missing: m, say: `Not clear yet. ${m}` } : { state, missing: null, say: `Not clear. There may be a small lean to ${z > 0 ? 'more reps' : 'heavy sets'}, but it can be chance.` }; };
  for (const id in D) { const [h, l] = ['heavy', 'light'].map(k => D[id].filter(d => d.S.some(s => within(s.q, k))).length), a = Math.max(0, V('each') - h), b = Math.max(0, V('each') - l), base = { id, heavy: h, light: l, z: null, sd: null, lack: a + b }; if (!h && !l) continue;
    if (a || b) { const m = [a && `${pl(a, 'more workout')} with a hard set of ${reps('heavy')}`, b && `${pl(b, a ? 'workout' : 'more workout')} with a hard set of ${reps('light')}`].filter(Boolean).join(' and '); A.push({ ...base, state: 'few', missing: m, say: `Not enough yet: ${m}.` }); continue; }
    const r = typeOf(id, D[id], level, o.level), z = r.z / (1 + r.v), sd = Math.sqrt(r.v / (1 + r.v)); A.push({ ...base, ...pick(z, sd, 'More hard sets, heavy and lighter ones, in the same weeks.'), z, sd, raw: r }); }
  A.sort((x, y) => x.lack - y.lack || (x.sd ?? 9) - (y.sd ?? 9)); const K = A.filter(l => l.raw), out = x => ({ note: HABIT, z: null, sd: null, lifts: A.map(({ raw, lack, ...l }) => l), ...x });
  if (!K.length) { const q = A.find(l => l.heavy && l.light) || A[0], nm = q && lowName(EX[q.id]), m = q ? `${nm[0].toUpperCase()}${nm.slice(1)}: ${q.missing}. Say how hard each set was.` : `Needed is one lift with hard sets of ${reps('heavy')} and of ${reps('light')}, and how hard each set was.`; return out({ state: 'few', missing: m, say: `Not enough yet. ${m}` }); }
  if (K.length < V('lifts')) { const m = `A second lift with hard sets of ${reps('heavy')} and of ${reps('light')}. One lift alone says little about you.`; return out({ state: 'few', missing: m, say: `Not enough yet. ${m}` }); }
  // the lifts together: each one is the person plus something of its own
  const w = K.map(l => 1 / (l.raw.v + 1 - sh)), W = 1 / sh + sum(w), z = sum(K.map((l, i) => w[i] * l.raw.z)) / W / V('shared'), sd = 1 / Math.sqrt(W) / V('shared'); return out({ ...pick(z, sd, 'More hard sets, heavy and lighter ones, best with 2 or 3 different lifts.'), z, sd });
}
const pl2 = ([a, b]) => `${a} to ${b}`;
