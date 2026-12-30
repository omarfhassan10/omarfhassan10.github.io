// Statistics, exact from the person's own log. Pure functions: sessions in, numbers out. No screen, no network, nothing saved, nothing guessed.
//
//   PERIODS                       { m1, m3, y1, all }: [words, days]
//   lift(S, id, period, now)      one exercise   (see the return at its end). level = new, early, middle, long or nothing: how long somebody has been lifting
//   lifts(S, period, now)         all lifts with an estimated max, the ones he does most first: for "How strong am I getting"
//   muscles(S, period, now)       { list: [{ g, sets, share, last, days, weeks: [{ t, n }], rise }], sets, weeks }
//   spans(S, 'week' | 'month', now, count)   { list: [bucket, oldest first], now: the running one, last, sofar, usual, diff, need }   bucket = { t, end, open, workouts, sets, reps, kg, min, kgmin }
//   workout(s)                    one workout: how long and what the times really say
//   habits(S, period, now)        { days: Map 'yyyy-mm-dd' -> sets, hours: [24], weekdays: [7, Monday first], perWorkout, min, workouts, split }
//   effort(S, period, now)        { ranges, feel, rated, failed, drops, fall }
//   total(S, level, now)                all time: totals, longest, heaviest, most reps, most improved, number of exercises
//   est(e, set)                   estimated max of one set: { v, lo, hi, atLeast, legs }
//   real(points, level)           is a change real? { state: 'up' | 'down' | 'same' | 'need', pct, limit }, words in REALTEXT
//   pieces(points)                the points cut at long gaps
//   records(S, id), latest(S, n)  records of one exercise, and the newest records of all
//   ORDER                         the sections in their default order; anyone can move or hide them
//   HOW                           for a tap on a number: how it is computed, in one or two sentences
//   LIMITS                        every number that was chosen and not measured, with its reason. id = entry in research/training.json
// What counts is the same as everywhere else in the app: warm-ups and deleted sets never, sets marked as a possible typing mistake not in records and estimates,
// drops add kilos but no set, two dumbbells count twice in kilos, stretches and cardio are not hard sets. Holds and distances add no reps.
import { EX, main, help } from './catalog.js';
import { lasted } from './lasted.js';
import * as C from './coach.js';
import { num, by } from './evidence.js';
const DAY = C.DAY, MIN = 6e4;
export const ORDER = ['lifts', 'muscles', 'records', 'totals', 'effort', 'habits', 'workout', 'alltime'];
const RANGE = num('a-range'), REAL = num('real-change').three;
export const LIMITS = {
  join: { v: 3, id: 'h-trend', why: 'Points are joined from 3 workouts on.' },
  trendPoints: { v: 6, id: 'h-trend', why: 'Workouts needed before a trend is drawn or put in words.' },
  trendDays: { v: 21, id: 'h-trend', why: 'They must cover at least 3 weeks.' },
  gapDays: { v: 28, id: 'h-trend', why: 'A longer gap breaks the line. A choice of this app.' },
  findDays: { v: 42, id: null, why: 'The first 6 weeks with a lift are for finding the right weight. No change is judged by them. Found by trying it on made-up lifters whose strength is known.' },
  stillDays: { v: 35, id: null, why: 'When the estimated max has not risen for 5 weeks, the right weight is found, also for somebody who never says how hard it was. Found by trying it on made-up lifters.' },
  silentDays: { v: 182, id: null, why: 'Without any answer to "How hard was it" and without any sign of a limit, the first weeks end after half a year. Found by trying it on made-up lifters.' },
  backDays: { v: 21, id: 'break-return', why: 'The same for the first 3 weeks after a month without the lift.' },
  usual: { v: 3, id: null, why: 'Full weeks or months needed before "usual" is shown. A choice of this app.' },
  percent: { v: 6, id: 'h-mislead', why: 'Under 6 sets only the numbers are shown, because the percent of a small number misleads.' },
  pause: { v: 20 * MIN, id: null, why: 'More than 20 minutes between two saved sets is shown as a break and left out of the typical time between sets. A choice of this app.' },
  restSets: { v: 5, id: null, why: 'Pauses needed before a typical time between sets is shown. A choice of this app.' },
  fallSets: { v: 3, id: null, why: 'Exercises needed before the drop from first to last set is shown. A choice of this app.' },
  spare: { v: { 2: 3.4, 3: 1.5, 4: .3 }, id: 'effort-accuracy', why: 'Reps really left after Good, Hard and Nothing left, because people guess about 1 too few.' },
  blind: { v: 1.8, id: null, why: 'Without answers to "How hard was it" nobody knows how many reps were left, so a change must be 1.8 times as big. Found by trying it on made-up lifters.' },
  perRep: { v: 1.3, id: 'a-reps', why: 'The formula fits some people better at few reps and others at many. For each rep of difference between the first and the last workouts a change needs about 1.3% more. From the spread between people in Nuzzo and others 2024 (2.5 reps at 80%).' },
  many: { v: 1.4, id: 'real-change', why: 'The best of many lifts often looks good by chance. So one lift is only named the most improved when its change is 1.4 times the usual limit.' },
  maxReps: { v: RANGE.maxReps, id: 'a-reps', why: 'The estimated max uses sets of 2 to 10 reps. A single counts as itself.' }
};
export const PERIODS = { m1: ['4 weeks', 28], m3: ['3 months', 91], y1: ['Year', 365], all: ['All', Infinity] };
// dates by the calendar, so a change of the clock never moves a day
export const midnight = (t, add = 0) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + add).getTime(); };
export const monday = (t, add = 0) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7 + add * 7).getTime(); };
export const month = (t, add = 0) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth() + add, 1).getTime(); };
export const daysBetween = (a, b) => Math.round((midnight(b) - midnight(a)) / DAY);
const from = (p, now) => { const d = PERIODS[p]?.[1] ?? Infinity; return d === Infinity ? -Infinity : midnight(now, 1 - d); };
const list = (S, a = -Infinity, b = Infinity) => Object.values(S).filter(s => !s.x && s.t0 >= a && s.t0 < b && C.did(s)).sort((x, y) => x.t0 - y.t0);
export const median = a => { if (!a.length) return null; const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
const sum = (a, f = x => x) => a.reduce((x, y) => x + f(y), 0), r1 = x => Math.round(x * 10) / 10;
const counted = e => !e.time && !e.dist && !e.cardio && !e.quiet, kgs = (e, q) => !counted(e) || e.assist ? 0 : (C.exact(q) * q.r + C.dropKg(q)) * (e.kind === 'dumbbell' && !e.one ? 2 : 1), reps = (e, q) => counted(e) ? q.r + sum(q.d || [], z => z.r) : 0;
const entries = s => s.ex.filter(x => !x.x && EX[x.id]);
// soft = a lighter week, a shortened workout or a sore place: it stays in the chart, but says nothing about getting stronger or weaker
export const soft = s => !!(s && (s.light || s.short || s.sore));
// The first weeks with a lift: the weight climbs quickly because people start light and look for the right one, not because they got stronger. Tried on made-up lifters whose strength is known
// (insight_mine/found2.mjs): with these weeks 40 of 40 who gained nothing were called stronger, without them 2 of 40. So they stay in the chart, but no change is judged by them.
// They last 6 weeks, and until 2 days showed a limit or the estimated max stood still for 5 weeks. A limit: a set called hard or with nothing left, a set to failure, or 2 reps fewer than an earlier set with the same weight. Without any such sign 12 weeks, or 26 for
// somebody who never says how hard it was: there the climb is just as long (insight/REPORT.md). The first 3 weeks after a month without the lift are the same
export function settled(S, id) { // day -> 1 when it says nothing about getting stronger
  const e = EX[id], H = daysOf(S, id), out = new Set(); if (!H.length) return out; const says = H.some(h => h.sets.some(q => C.feelOf(q))), t0 = H[0].t, val = h => e.assist ? 1e4 - Math.min(...h.sets.map(q => q.w || 0)) : C.lineMax(h.sets, e) || Math.max(...h.sets.map(q => q.r)); let hard = 0, back = 0, top = 0, topT = t0, over = false;
  H.forEach((h, i) => { if (C.limitSeen(h.sets)) hard++; const v = val(h), w = daysBetween(t0, h.t); if (v > top + 1e-9) { top = v; topT = h.t; } if (i && daysBetween(H[i - 1].t, h.t) > LIMITS.gapDays.v) back = midnight(h.t, LIMITS.backDays.v);
    over ||= w >= LIMITS.findDays.v && (hard >= 2 || w >= (says ? 2 * LIMITS.findDays.v : LIMITS.silentDays.v) || daysBetween(topT, h.t) >= LIMITS.stillDays.v); /* once over, a new best does not start it again. Only a long gap does, for 3 weeks */ if (!over || h.t < back) out.add(h.t); }); return out;
}
// The days with an exercise, oldest first. Two workouts on one day are one day
export function daysOf(S, id, a = -Infinity, now = Infinity) { const M = new Map(); for (const h of C.history(S, id).reverse()) { if (h.t < a || h.t > now) continue; const k = C.dayKey(h.t), d = M.get(k); if (d) { d.sets = [...d.sets, ...h.sets]; d.soft = d.soft && soft(S[h.sid]); } else M.set(k, { t: h.t, sid: h.sid, sets: h.sets, soft: soft(S[h.sid]) }); } return [...M.values()]; }
// The estimate with the reps that were left counted in, for judging a change: 80 kg for 5 with 2 left is an 80 for 7. Only when at least half of the days have an answer; days without one are then left out.
// Without it, sets that only get harder look like strength. Easy says only "4 or more", so it is left out
export const feltMax = (e, sets) => Math.max(0, ...sets.map(q => { const n = LIMITS.spare.v[C.feelOf(q)], w = C.loadOf(e, q); return n === undefined || !(w > 0) || q.r > LIMITS.maxReps.v + 2 ? 0 : w * (1 + (q.r + n) / 30); }));
export const told = H => H.length > 0 && H.filter(h => h.sets.some(q => C.feelOf(q))).length * 2 >= H.length;
// gap = the exercise itself was left for more than 28 days before this point. Days that only have no estimate (13 reps or more) are no gap
const gapped = (P, H) => { let i = 0; return P.map((p, n) => { let g = 0; for (; i < H.length && H[i].t <= p.t; i++) if (i && daysBetween(H[i - 1].t, H[i].t) > LIMITS.gapDays.v) g = 1; return { ...p, gap: n && g ? 1 : 0 }; }); };
const maxLine = (S, id, a = -Infinity, now = Infinity, H = daysOf(S, id, a, now)) => { const E = settled(S, id), e = EX[id], F = told(H); return gapped(H.map(h => { const v = C.lineMax(h.sets, e); return { t: h.t, sid: h.sid, v, ...(F ? { f: feltMax(e, h.sets) } : { blind: 1 }), r: C.lineReps(h.sets, e), ...(h.soft ? { soft: 1 } : {}), ...(E.has(h.t) ? { early: 1 } : {}) }; }).filter(p => p.v > 0), H); };

// ---- the estimated max of one set with its range. legs = on a leg machine, where the formula comes out too high
export const LEGM = e => /^(leg-press|horizontal-leg-press|vertical-leg-press|single-leg-press|high-foot-leg-press|wide-stance-leg-press|hack-squat|reverse-hack-squat|pendulum-squat|v-squat|belt-squat|leg-extension|single-leg-extension|seated-leg-curl|lying-leg-curl|standing-leg-curl)$/.test(e.id);
export function est(e, q) { const w = q ? C.loadOf(e, q) : 0; if (!counted(e) || e.assist || !(w > 0) || !(q.r >= 1) || q.r > LIMITS.maxReps.v) return null; const v = q.r === 1 ? w : w * (1 + q.r / 30), g = RANGE.range, k = q.r === 1 ? g.r1 : q.r <= 5 ? g.r2_5 : g.r6_10, legs = LEGM(e); return { v, lo: legs ? v * (1 + g.legMachine[0]) : v * (1 - k), hi: legs ? v : v * (1 + k), atLeast: C.feelOf(q) === 1, legs }; }
// the best estimated max of each day with a set of 1 to 10 reps, oldest first: [{ t, sid, v, sets }]
// per workout, for questions about the time of day or the place in the workout
export const bestSessions = (S, id) => { const e = EX[id]; return !counted(e) || e.assist ? [] : C.history(S, id).map(h => ({ t: h.t, sid: h.sid, sets: h.sets, v: C.lineMax(h.sets, e) })).filter(p => p.v > 0).reverse(); };
export const bestDays = (S, id) => { const e = EX[id], H = daysOf(S, id), F = told(H); return !counted(e) || e.assist ? [] : H.map(h => ({ t: h.t, sid: h.sid, sets: h.sets, r: C.lineReps(h.sets, e), v: C.lineMax(h.sets, e), ...(F ? { f: feltMax(e, h.sets) } : { blind: 1 }) })).filter(p => p.v > 0); };
// is a change more than the usual ups and downs? The average of the first 3 workouts against the last 3
export function real(all, level) { const u = all.some(p => p.f !== undefined) && all.filter(p => p.f > 0 && !p.soft && !p.early).length >= 6 ? 'f' : 'v', P1 = all.filter(p => !p.soft && (u === 'v' || p.f > 0)), P2 = P1.filter(p => !p.early), ok = L => L.length >= 6 && daysBetween(L[0].t, L[L.length - 1].t) >= LIMITS.trendDays.v, first = !ok(P2) && ok(P1), P = first ? P1 : P2.length < P1.length && !ok(P1) ? P1 : P2, need = Math.max(0, 6 - P.length), d = P.length ? daysBetween(P[0].t, P[P.length - 1].t) : 0; if (need || d < LIMITS.trendDays.v) return { state: 'need', need, days: Math.max(0, Math.ceil(LIMITS.trendDays.v - d)), limit: by(REAL, level) }; const m = (a, k = 'v') => a.reduce((x, p) => x + (p[k] || 0), 0) / a.length, a = m(P.slice(0, 3), u), b = m(P.slice(-3), u), pct = (b - a) / a * 100, dr = P.every(p => p.r) ? Math.abs(m(P.slice(0, 3), 'r') - m(P.slice(-3), 'r')) : 0, limit = Math.hypot(by(REAL, level) * (P.some(p => p.blind) ? LIMITS.blind.v : 1), dr * LIMITS.perRep.v); return { state: first ? 'early' : pct >= limit ? 'up' : pct <= -limit ? 'down' : 'same', pct: r1(pct), limit, from: a, to: b, t0: P[0].t, t1: P[P.length - 1].t, reps: Math.round(dr), raw: r1((m(P.slice(-3)) / m(P.slice(0, 3)) - 1) * 100) /* the same from the line that is drawn */ }; }
// only these lifts have a max: the same question on every page
export const hasMax = (S, id, a = -Infinity, now = Infinity) => counted(EX[id]) && !EX[id].assist && C.trendKind(EX[id], daysOf(S, id, a, now).flatMap(h => h.sets)) === 'orm';
export const REALTEXT = { early: 'These are your first weeks with this lift. The weight changes mostly because you are finding the right one.', up: 'Going up. This is more than the usual ups and downs.', down: 'Lower than at the start of this period. This is more than the usual ups and downs.', same: 'About the same so far. Small ups and downs are normal.' };
// the points cut where there was a long gap, so nothing is joined across a break
export const pieces = P => P.reduce((o, p, i) => { if (!i || (p.gap ?? daysBetween(P[i - 1].t, p.t) > LIMITS.gapDays.v)) o.push([]); o[o.length - 1].push(p); return o; }, []);

// ---- a straight line through the points by least squares. null when there is too little
// sure = the slope is clearly not zero (t test, 95%). Only then is it drawn and said: the slope of 6 days that differ only by chance easily looks like a kilo a week
const T95 = [12.7, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31, 2.26, 2.23], t95 = n => T95[n - 1] ?? 1.96 + 2.6 / n;
export const now1 = P => pieces(P).pop() || [], clean = P => now1(P).filter(p => !p.soft && !p.early); // after the last gap, without lighter days and first weeks
export function trend(P) {
  if (P.length < LIMITS.trendPoints.v || daysBetween(P[0].t, P[P.length - 1].t) < LIMITS.trendDays.v) return null; const W = 7 * DAY, x0 = P[0].t, X = P.map(p => (p.t - x0) / W), mx = sum(X) / X.length, my = sum(P, p => p.v) / P.length, d = sum(X, x => (x - mx) ** 2); if (!d) return null;
  const k = sum(P.map((p, i) => (X[i] - mx) * (p.v - my))) / d; const rest = sum(P.map((p, i) => (p.v - my - k * (X[i] - mx)) ** 2)), se = Math.sqrt(rest / (P.length - 2) / d); return { perWeek: k, a: { t: x0, v: my - k * mx }, b: { t: P[P.length - 1].t, v: my + k * (X[X.length - 1] - mx) }, n: P.length, sure: Math.abs(k) > 1e-9 && Math.abs(k) > t95(P.length - 2) * se };
}
// what is still missing for a line, in words
export const missing = P => { const a = LIMITS.trendPoints.v - P.length, d = P.length ? LIMITS.trendDays.v - daysBetween(P[0].t, P[P.length - 1].t) : LIMITS.trendDays.v; return a > 0 ? `${a} more ${a === 1 ? 'workout' : 'workouts'} with this exercise before a trend can show.` : d > 0 ? `${d} more ${d === 1 ? 'day' : 'days'} before a trend can show.` : ''; };

export const FIRST = 'In your first weeks with an exercise no trend is shown.';
export function lift(S, id, period = 'all', now = Date.now(), level) {
  const e = EX[id], a = from(period, now), all = daysOf(S, id, -Infinity, now), H = all.filter(h => h.t >= a), { k: kind, w: at, line: L0 } = C.lineOf(e, H), E0 = kind === 'top' || kind === 'reps' || kind === 'help' ? settled(S, id) : new Set(), line = kind === 'orm' ? maxLine(S, id, a, now, H) : gapped(L0.map(p => ({ t: p.t, sid: p.sid, v: p.v, ...(H.find(h => h.t === p.t)?.soft ? { soft: 1 } : {}), ...(E0.has(p.t) ? { early: 1 } : {}) })), H), left = !!line.length && H.some((h, i) => i && h.t > line[line.length - 1].t && daysBetween(H[i - 1].t, h.t) > LIMITS.gapDays.v), good = left ? [] : clean(line);
  let sets = 0, rp = 0, kg = 0; const feel = [], rests = []; for (const s of list(S, a, now + 1)) { let here = 0; for (const x of entries(s)) if (x.id === id) { here = 1; const w = C.work(x); sets += w.length; rp += sum(w, q => reps(e, q)); kg += sum(w, q => kgs(e, q)); for (const q of w) { const h = C.feelOf(q); if (h) feel.push(h); } } if (here) rests.push(...gaps(s).filter(g => g.kind === 'same' && g.id === id && !g.long && !g.warm).map(g => g.ms)); }
  const best = {}; if (counted(e) && !e.assist) for (const h of H) for (const q of h.sets) if (q.r >= 1 && q.r <= 15) { const o = best[q.r]; if (!o || (q.w || 0) > o.w) best[q.r] = { r: q.r, w: q.w || 0, t: h.t }; }
  const weeks = !H.length ? 0 : H.length < all.length ? PERIODS[period][1] / 7 : (daysBetween(H[0].t, now) + 1) / 7, /* a lift that is older than the period: the whole period */ first = line[0] || null, last = line[line.length - 1] || null, re = kind === 'orm' ? real(line, level) : null, tr = trend(good), agree = !tr || !tr.sure ? null : !re || re.state === 'up' && tr.perWeek > 0 || re.state === 'down' && tr.perWeek < 0 ? tr : null, P9 = left ? [] : now1(line), wait = P9.length && P9.every(p => p.early) ? FIRST + (H.some(h => h.sets.some(q => C.feelOf(q))) ? '' : ' Say how hard your sets were, then it comes sooner.') : missing(clean(P9)), top = line.reduce((m, p) => !m || (kind === 'help' ? p.v < m.v : p.v > m.v) ? p : m, null);
  return { id, kind, at, days: H.length, sets, reps: rp, kg: r1(kg), line, trend: agree, missing: wait, real: re, best, first, last, top, change: line.length > 1 ? { by: last.v - first.v, pct: first.v ? (last.v - first.v) / first.v * 100 : null } : null,
    effort: feel.length ? { counts: [1, 2, 3, 4].map(k => feel.filter(h => h === k).length), n: feel.length, of: sets } : null, between: rests.length >= LIMITS.restSets.v ? { ms: median(rests), n: rests.length } : null, perWeek: weeks >= 2 ? r1(H.length / weeks) : null, since: all.length ? daysBetween(all[all.length - 1].t, now) : null, records: records(S, id).filter(r => r.t >= a && r.t <= now) };
}
const idsOf = (S, a, now) => { const n = {}; for (const s of list(S, a, now + 1)) for (const x of entries(s)) if (C.work(x).length) n[x.id] = (n[x.id] || 0) + 1; return Object.entries(n).sort((x, y) => y[1] - x[1]).map(x => x[0]); };
export const lifts = (S, period = 'all', now = Date.now(), level) => idsOf(S, from(period, now), now).filter(id => counted(EX[id]) && !EX[id].assist).map(id => { const H = daysOf(S, id, from(period, now), now), line = C.trendKind(EX[id], H.flatMap(h => h.sets)) === 'orm' ? maxLine(S, id, from(period, now), now, H) : [], plain = line.filter(p => !p.soft); /* the same rule as the page of the lift */ return { id, line, missing: missing(clean(line)), real: real(line, level), now: plain[plain.length - 1] || line[line.length - 1] || null, top: line.reduce((m, p) => !m || p.v > m.v ? p : m, null), pct: line.length > 1 ? r1((line[line.length - 1].v - line[0].v) / line[0].v * 100) : null }; }).filter(o => o.line.length);
// every day a record was made, oldest first. The first day is a start, not a record. Every set is held against the days before, so was and now belong together. One per kind and day
// sets from before update 2 are judged by the old limit of reps, new ones by the strict estimate that is shown everywhere (coach.js RULE2)
export function records(S, id) {
  const e = EX[id], out = [], plate = C.SHARE[id] || e && C.noMax(e), H = daysOf(S, id); if (!e || e.quiet) return out; const by = new Map(); let mw = 0, mo = 0, ms = 0, lw = Infinity; // by = the most reps with each weight so far
  const most = f => { let m = 0; for (const [w, r] of by) if (f(w)) m = Math.max(m, r); return m; }, rule = q => { // the same rules as C.records, with running numbers instead of the whole log each time
    const w = q.w || 0, r = q.r, o = []; if (e.cardio) { const t = most(() => 1); if (w > mw && mw > 0) o.push(['far', mw, w]); else if (r > t) o.push(['long', t, r]); return o; } if (e.assist) { const t = most(x => x <= w); if (w < lw && r >= 5) o.push(['help', lw, w]); else if (t && r > t) o.push(['reps', t, r]); return o; }
    if (e.dist || e.time && w) { const t = most(x => x >= w); if (w > mw) o.push(['weight', mw, w]); else if (t && r > t) o.push([e.time ? 'time' : 'dist', t, r]); return o; } if (e.time) { const t = most(() => 1); if (r > t) o.push(['time', t, r]); return o; }
    const old = q.t < C.RULE2, m = old ? C.ormRec(w, r, q.t) : C.orm(w, r), mb = old ? mo : ms, t = most(x => x >= w); if (w > mw) o.push(['weight', mw, w]); if (!plate && mb > 0 && m > mb + 1e-6) o.push(['orm', mb, m]); if (t && r > t) o.push(['reps', t, r]); return o; };
  const add = q => { const w = q.w || 0; by.set(w, Math.max(by.get(w) || 0, q.r)); mw = Math.max(mw, w); lw = Math.min(lw, w); mo = Math.max(mo, C.ormRec(w, q.r, q.t)); ms = Math.max(ms, C.orm(w, q.r)); };
  H.forEach((h, i) => { if (i) { const d = {}; const beaten = (q, n, k) => /^(reps|dist|time)$/.test(k) && h.sets.slice(0, n).some(z => (e.assist ? (z.w || 0) <= (q.w || 0) : (z.w || 0) >= (q.w || 0)) && z.r >= q.r); /* a harder set of the same day did as many */ for (const [n, q] of h.sets.entries()) for (const [k, was, now] of rule(q)) if (!beaten(q, n, k)) if (!d[k] || (k === 'help' ? now < d[k].now : now > d[k].now)) d[k] = { id, t: h.t, sid: h.sid, k, was, now, w: q.w || 0, r: q.r }; h.sets.forEach(add); /* the whole day against the days before */ out.push(...Object.values(d)); } else h.sets.forEach(add); }); return out;
}
export const latest = (S, n = 10, now = Infinity) => idsOf(S, -Infinity, now).flatMap(id => records(S, id)).filter(r => r.t <= now).sort((a, b) => b.t - a.t).slice(0, n);

export function muscles(S, period = 'm1', now = Date.now(), level) {
  const L = list(S, -Infinity, now + 1), a = period === 'all' ? (L[0] ? L[0].t0 : now) : from(period, now), W0 = monday(a), W1 = monday(now), weeks = []; for (let i = 0, t = W0; t <= W1; t = monday(W0, ++i)) weeks.push(t);
  // sets a week: only whole weeks of 7 days up to today. 28 days touch 5 calendar weeks, so dividing by calendar weeks gave too little
  const full = Math.max(1, Math.floor((daysBetween(Math.max(a, L[0]?.t0 ?? a), now) + 1) / 7)), a7 = midnight(now, 1 - 7 * full), G = {}, WK = new Map(weeks.map((t, i) => [t, i])); let sets = 0; for (const s of L) {
    const wk = WK.get(monday(s.t0)), put = (g, n) => { const o = G[g] ||= { g, sets: 0, per: 0, last: null, weeks: weeks.map(t => ({ t, n: 0 })) }; o.last = Math.max(o.last || 0, s.t0); if (wk !== undefined) o.weeks[wk].n += n; /* whole weeks, also the first one */ if (s.t0 < a) return; o.sets += n; if (s.t0 >= a7) o.per += n; };
    for (const x of entries(s)) { const e = EX[x.id], n = C.trains(e) ? C.work(x).length : 0; if (!n) continue; if (s.t0 >= a) sets += n; for (const g of main(e)) put(g, n); for (const g of help(e)) put(g, n / 2); }
    for (const c of s.c?.ex || []) { const e = EX[c.id]; if (!e || !c.n || !C.trains(e)) continue; for (const g of main(e)) put(g, c.n / 2); for (const g of help(e)) put(g, c.n / 4); }
  }
  const rise = {}; for (const id of idsOf(S, a, now)) { const e = EX[id]; if (!hasMax(S, id, a, now)) continue; const P = maxLine(S, id, a, now), q = real(P, level); if (q.state !== 'up') continue; for (const g of main(e)) if (!rise[g] || q.pct > rise[g].pct) rise[g] = { id, pct: q.pct, n: P.length }; }
  const T = sum(Object.values(G), o => o.sets); return { sets, weeks: weeks.length, full, list: Object.values(G).map(o => ({ ...o, per: o.per / full, share: T ? o.sets / T : 0, days: o.last ? daysBetween(o.last, now) : null, rise: rise[o.g] || null })).sort((x, y) => y.sets - x.sets) };
}

// ---- weeks and months
function bucket(S, t, end, open) {
  const L = list(S, t, end), b = { t, end, open, workouts: L.length, sets: 0, reps: 0, kg: 0, min: 0, timed: 0 }; let kgT = 0, kgM = 0; for (const s of L) { let k = 0; for (const x of entries(s)) { const e = EX[x.id], w = C.work(x); if (C.trains(e)) b.sets += w.length; for (const q of w) { b.reps += reps(e, q); k += kgs(e, q); } } b.kg += k; const m = minutes(s); if (m !== null) { b.min += m; b.timed++; if (k) { kgT += k; kgM += m; } /* a run lifts nothing, so its minutes do not count here */ } }
  b.kgmin = kgM ? r1(kgT / kgM) : null; b.kg = r1(b.kg); b.min = Math.round(b.min); return b;
}
const KEYS = ['workouts', 'sets', 'reps', 'kg', 'min', 'kgmin'];
export function spans(S, by = 'week', now = Date.now(), count = 12) {
  const f = by === 'month' ? month : monday, L = list(S, -Infinity, now + 1), t0 = L[0] ? f(L[0].t0) : f(now), out = []; for (let i = 1 - count; i <= 0; i++) { const t = f(now, i); if (t >= t0) out.push(bucket(S, t, i ? f(now, i + 1) : now + 1, i === 0)); }
  const run = out[out.length - 1], last = out[out.length - 2] || null, full = out.filter(b => !b.open && b.t > t0), usual = full.length >= LIMITS.usual.v ? Object.fromEntries(KEYS.map(k => [k, median(full.map(b => b[k]).filter(v => v !== null))])) : null;
  // the running week against the same days of the one before, so a Tuesday is never compared with a whole week
  // Before the workout of today is done, only up to yesterday: otherwise every morning looks like a loss
  const done = L.some(s => s.t0 >= midnight(now)) ? 1 : 0, sofar = last ? bucket(S, last.t, Math.min(last.end, midnight(last.t, daysBetween(run.t, now) + done)), false) : null; return { list: out, now: run, last, sofar, usual, need: Math.max(0, LIMITS.usual.v - full.length), diff: sofar ? Object.fromEntries(KEYS.map(k => [k, run[k] === null || sofar[k] === null ? null : r1(run[k] - sofar[k])])) : null };
}

// ---- one workout. A set is saved when it is finished, so its start is not known: the time between two saved sets holds the rest and the next set together
const saved = s => s.ex.flatMap((x, i) => x.x ? [] : (x.sets || []).filter(q => !q.x && q.r > 0 && q.t).map(q => ({ t: q.t, x, i, k: q.k === C.WARM })));
const span = s => s.t1 > s.t0 ? [s.t0, s.t1] : null;
// a workout that stayed open for hours or days counts as on the other pages: gaps over 90 minutes are not training (lasted.js)
export const minutes = s => span(s) ? lasted(s) / MIN : null; const cut = (s, ms, end) => ms > 54e5 && (end || s.t1 - s.t0 > 4 * 36e5) ? 18e4 : ms;
export function gaps(s) { // [{ kind: 'same' | 'pair' | 'change', id, ms, long, warm }] in the order the sets were saved, only sets with a believable time
  const p = span(s); if (!p) return []; const Q = saved(s).filter(q => q.t >= p[0] && q.t <= p[1] + MIN).sort((a, b) => a.t - b.t), out = [];
  for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], ms = b.t - a.t; if (ms < 1000) continue; /* typed in together afterwards */ const pair = a.i + 1 === b.i && a.x.ss || b.i + 1 === a.i && b.x.ss; out.push({ kind: a.x === b.x ? 'same' : pair ? 'pair' : 'change', id: b.x.id, ms, long: ms > LIMITS.pause.v, warm: a.k || b.k }); } return out;
}
export function workout(s) {
  const G = gaps(s), p = span(s), of = k => sum(G.filter(g => !g.long && g.kind === k), g => g.ms) / MIN, T = saved(s).map(q => q.t), E = entries(s), W = E.flatMap(x => C.work(x).map(q => [EX[x.id], q])), kg = sum(W, ([e, q]) => kgs(e, q)), min = minutes(s), known = !!p && T.length > 1 && G.length === T.length - 1, raw = known ? { before: cut(s, Math.max(0, Math.min(...T) - p[0])) / MIN, sets: of('same') + of('pair'), change: of('change'), breaks: sum(G.filter(g => g.long), g => cut(s, g.ms)) / MIN, after: cut(s, Math.max(0, p[1] - Math.max(...T)), 1) / MIN } : null;
  return { min: min === null ? null : r1(min), sets: W.filter(([e]) => C.trains(e)).length, reps: sum(W, ([e, q]) => reps(e, q)), kg: r1(kg), kgmin: min ? r1(kg / min) : null, exercises: E.filter(x => C.work(x).length).length, known,
    parts: known ? Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, r1(v)])) : null, raw };
}
const PARTS = ['before', 'sets', 'change', 'breaks', 'after'];
export function habits(S, period = 'all', now = Date.now()) {
  const L = list(S, from(period, now), now + 1), days = new Map(), hours = Array(24).fill(0), weekdays = Array(7).fill(0), W = L.map(workout); L.forEach((s, i) => { const d = new Date(s.t0), k = C.dayKey(s.t0); days.set(k, (days.get(k) || 0) + W[i].sets); hours[d.getHours()]++; weekdays[(d.getDay() + 6) % 7]++; });
  const Kn = W.filter(w => w.known), tot = k => sum(Kn, w => w.raw[k]), all = sum(PARTS, tot); const Q = W.filter(w => w.sets); return { workouts: L.length, days, hours, weekdays, perWorkout: Q.length ? r1(sum(Q, w => w.sets) / Q.length) : null, min: median(W.map(w => w.min).filter(m => m !== null)), split: all ? { n: Kn.length, ...Object.fromEntries(PARTS.map(k => [k, tot(k) / all])) } : null };
}

// ---- reps and effort
export const RANGES = [[1, 5], [6, 8], [9, 12], [13, 20], [21, Infinity]];
export function effort(S, period = 'all', now = Date.now()) {
  const ranges = RANGES.map(([lo, hi]) => ({ lo, hi, n: 0 })), feel = [0, 0, 0, 0, 0], falls = []; let sets = 0, failed = 0, drops = 0;
  for (const s of list(S, from(period, now), now + 1)) for (const x of entries(s)) { const e = EX[x.id]; if (!C.trains(e)) continue; const W = C.work(x); for (const q of W) { sets++; feel[C.feelOf(q)]++; if (q.f) failed++; if (q.d?.length) drops++; if (counted(e)) ranges.find(g => q.r >= g.lo && q.r <= g.hi).n++; } if (counted(e) && W.length > 1 && W.every(q => (q.w || 0) === (W[0].w || 0))) falls.push([W[0].r, W[W.length - 1].r]); }
  const rated = sets - feel[0], a = sum(falls, f => f[0]), b = sum(falls, f => f[1]); return { sets, ranges, feel, rated, failed, drops, fall: falls.length >= LIMITS.fallSets.v ? { n: falls.length, first: r1(a / falls.length), last: r1(b / falls.length), pct: r1((1 - b / a) * 100) } : null };
}

export function total(S, level, now = Infinity) { // pass now: a workout dated in the future (a wrong clock) is left out until its day comes
  const L = list(S, -Infinity, now + 1), B = bucket(S, L.length ? L[0].t0 : 0, now + 1, false), ids = idsOf(S, -Infinity, now); let long = null, heavy = null, most = null, bigset = null, bigday = null, up = null; const DK = new Map();
  for (const s of L) {
    const m = minutes(s); if (m !== null && (!long || m > long.min)) long = { min: r1(m), t: s.t0, sid: s.id, name: s.name }; let k = 0;
    for (const x of entries(s)) { const e = EX[x.id]; if (!counted(e)) continue; for (const q of C.work(x)) k += kgs(e, q); if (e.assist) continue; for (const q of C.sure(x)) { const o = { w: q.w || 0, r: q.r, id: x.id, t: s.t0 }, v = kgs(e, { w: q.w, r: q.r }); if (o.w > (heavy?.w || 0)) heavy = o; if (o.r > (most?.r || 0)) most = o; if (v > (bigset?.kg || 0)) bigset = { ...o, kg: r1(v) }; } }
    const dk = C.dayKey(s.t0), kd = (DK.get(dk) || 0) + k; DK.set(dk, kd); if (kd > (bigday?.kg || 0)) bigday = { kg: r1(kd), t: s.t0, sid: s.id };
  }
  for (const id of ids) { if (!hasMax(S, id, -Infinity, now)) continue; const q = real(maxLine(S, id, -Infinity, now), level); if (q.state === 'up' && q.pct >= LIMITS.many.v * q.limit && (!up || q.pct > up.pct)) up = { id, pct: q.pct }; }
  return { workouts: B.workouts, sets: B.sets, reps: B.reps, kg: B.kg, min: B.min, timed: B.timed, exercises: ids.length, since: L[0]?.t0 ?? null, days: new Set(L.map(s => C.dayKey(s.t0))).size, longest: long, heaviest: heavy, mostReps: most, biggestSet: bigset, biggestDay: bigday, improved: up };
}

export const HOW = {
  fastest: 'Only exercises with a clear rise in the estimated max are listed. The rise is counted from your first settled weeks with the exercise until now, and written as percent a month, so an exercise you did for 2 months and one you did for a year can be compared. It shows what went well, not why: food, sleep and the place in the workout count too.',
  orm: 'Weight times (1 + reps / 30), from the best set of the day with 2 to 10 reps. A single counts as itself, and 11 or 12 reps count as 10. This is the Epley formula. It is an estimate, not a tested max.',
  range: 'About two in three people are inside this range: 5% up or down from 2 to 5 reps, 8% from 6 to 10. On leg machines the number is usually too high.',
  trend: 'The straight line that fits the points best (least squares), from 6 workouts and 3 weeks on. It is only drawn when it is clearer than chance. After more than 28 days without the exercise a new line begins.', real: 'The average of the first 3 workouts against the last 3. A smaller change than the limit can be chance, so it is called about the same. At least your first 6 weeks with a lift, lighter weeks, shortened workouts and sore days do not count. When you say how hard your sets were, the reps you had left are counted in, so this can differ a little from the line. The limit is higher when you do not say it, or when you changed the number of reps.', best: 'The heaviest set you saved with exactly this many reps. No formula.', sets: 'Hard sets are the sets that count. Warm-ups are left out. A set with drops is one set.', reps: 'All reps of these sets, drops included. Seconds and metres are not reps.',
  kg: 'Weight times reps, added up. Two dumbbells count twice. When you do one side at a time, the reps of one side count. Body weight is not counted. A light day with many reps can beat a heavy day here, so it does not show strength.', effort: 'Your own answers: easy, good, hard, nothing left. Sets without an answer are left out. People are often one rep off, so the app counts groups and gives no exact number.', between: 'The middle value of the time from one saved set to the next of the same exercise, warm-ups left out. It holds the rest and the set itself, because the app does not know when a set starts. Breaks over 20 minutes are left out.',
  perWeek: 'Days with this exercise, divided by the weeks of this period. For a new exercise, by the weeks since the first day.', since: 'Days since you last did it.', change: 'The last day compared with the first day of this period. One day can be a few percent better or worse by chance.', records: 'A day on which an exercise got better than ever before: a heavier weight, more reps with that weight or a heavier one, or a higher estimated max. One day with one exercise counts once, also when it brought more than one kind. The first day is the start and no record.',
  muscle: 'The average of the last whole weeks, counted back from today. One for each set where the muscle does the main work, a half where it helps. A circuit interval counts half of that. The half fitted the studies best; for circuits it is a rule of thumb.', share: 'The sets for this muscle divided by the sets for all muscles.', rise: 'The lift for this muscle that went up most: the average of the last 3 workouts against the first 3. Only when that is more than chance.',
  span: 'Weeks begin on Monday. The running week or month is compared with the same days of the one before. Today counts as soon as you have trained.', usual: 'The middle value of your last full weeks or months. The running one is not full yet, so it is often lower.', min: 'From the start to the end of the workout. When the end came more than 90 minutes after the last set, that time is left out.', kgmin: 'Kilos divided by minutes, only for workouts with a weight and a known length. It mostly shows how short your rests were and which machines you used. More is not better.',
  split: 'A set is saved when it is done. So "sets and rest" is the time between two saved sets of one exercise, and "changing" is the time between two exercises. The app cannot tell lifting and resting apart.', hours: 'The hour in which the workout started.', ranges: 'How many sets had this many reps.', fall: 'Reps in the first and last set of an exercise, only where the weight stayed the same.', improved: 'The average of the last 3 workouts against the first 3. The best of many lifts often looks good by chance, so it must be clearly more than the usual ups and downs.', total: 'Everything in your log.',
  all: 'Every lift has its own height, and every week moves all of them by the same step. The app finds the steps that fit best (least squares). So a new exercise does not make the line jump. The number compares your first 3 weeks with your last 3. At least the first 6 weeks of each lift do not count, because then the weight rises mostly while you find the right one. When you say how hard your sets were, the reps you had left are counted in, so sets that only got harder do not look like strength.',
  type: 'Your heavy sets and your light sets of the same lifts, compared with how many reps people do on average at that part of their max. Only sets close to failure count.', when: 'From your own speed in this lift and from how gains slow down over time in studies. Tried on made-up lifters, a time from one month to another was right in about 2 of 3 cases, and the chances came true about as often as they say. Say how hard your sets were, then it is more exact.',
  dose: 'The app cuts your log into blocks of 4 weeks and compares blocks with more sets and blocks with fewer, each lift only with itself. It shows what went together, not what caused it. It takes about 13 months before it can say anything.', ratio: 'The average estimated max of your last 3 workouts, divided by your body weight on those days. Dumbbells and machines are left out: their numbers cannot be compared.'
};
