// Test day for one lift. A rep test by default, a true single only when the person chooses it. No screen, nothing saved.
//   may(S, id, o)      o = { level, now, hurts, last: time of the last test of this lift }  gives { ok, kinds: ['reps', 'single'?], est: a careful estimate, next: earliest day or null, say }
//   safe(id, o)        o = { spotter, bars, have, hurts }  gives { ok, say, instead: [ids] }. Ask first: ASK
//   plan(id, est, o)   o = { unit, kind: 'reps' | 'single' }  gives [{ w, r, rest, k: 'warm' | 'try' }]
//   next(id, tries, o) after a try. tries = [{ w, r, h (1 to 4), miss }], o = { unit, kind }  gives { end: true, say } or { w, r, rest, say }
//   result(id, tries)  { w, r, max, lo, hi } of the best try, or null
//   TEXT, ASK, LIMITS
import { EX, main } from './catalog.js';
import * as C from './coach.js';
import * as X from './stats.js';
import { num, by, why } from './evidence.js';
import { pattern } from './pattern.js';
import { nearest } from './kit.js';
import { allowed, load, how, PLACES } from './joints.js';
const E = num('e-steps'), V = num('e-level'), DAY = C.DAY, WEEK = 7 * DAY;
export const LIMITS = {
  weeks: { v: { new: null, early: null, middle: V.minWeeks.mid, long: V.minWeeks.trained, unknown: V.minWeeks.trained }, id: 'e-level', why: 'Weeks between two tests of a lift. No test in the first 6 months. A choice of this app.' }, workouts: { v: V.minWorkouts, id: 'e-level', why: 'Workouts with the lift before a test.' }, half: { v: 182, id: 'e-level', why: 'Nobody said how long: the log itself must be at least 6 months old.' }, fresh: { v: 14, id: 'e-level', why: 'The last workout with the lift is at most 14 days ago.' }, back: { v: 21, id: 'e-level', why: 'No test in the first 3 weeks after a break.' },
  cold: { v: 30, id: 'e-steps', why: 'Minutes without a set after which the warm-up sets start again. A choice of this app.' }, tries: { v: E.maxTries, id: 'e-steps', why: 'At most 3 heavy tries.' }, rest: { v: E.restSec, id: 'e-steps', why: '3 to 5 minutes between heavy tries.' }, jump: { v: E.jump, id: 'e-steps', why: 'How much heavier the next try is, for the upper body and for the legs.' }, steps: { v: [[.5, 6, 60], [.7, 4, 120], [.85, 2, 180]], id: 'e-steps', why: 'Part of the estimated max, reps, seconds of rest. Common practice.' }, reps: { v: [.86, 5], id: 'e-steps', why: 'The rep test starts at about 86% and stops at 5 reps.' }, single: { v: [.9, .95], id: 'e-steps', why: 'One rep at 90%, then the first try at about 95%.' }
};
export const ASK = 'Is somebody with you who can help with the bar?';
export const TEXT = { young: 'Under 18? Do this only with a coach or trained adult next to you.', warm: 'Start with 5 minutes of easy movement.', doctorTitle: 'Ask your doctor before heavy tries if you', doctorList: ['have heart trouble or high blood pressure', 'have had chest pain, fainting or a stroke', 'have an eye problem from diabetes', 'are pregnant or gave birth not long ago', 'had an operation or a serious injury lately', 'were told by a doctor not to lift heavy'], breath: 'Breathe out as you push or pull.', stop: 'Stop if your form breaks, something hurts or you feel dizzy.', end: 'You can end the test at any time.', spot: 'Agree before the set when they take the bar. Leave the safety bars in too.', bars: 'Try the safety bars first with the empty bar. Act as if you cannot lift it: they must take the bar, and nothing may press on your neck or chest.', why: why('e-level') };
TEXT.doctor = `${TEXT.doctorTitle} ${TEXT.doctorList.join(', or ')}.`; // the same as one sentence
const LOWER = new Set(['squat', 'legpress', 'lunge', 'hinge', 'thrust']), lower = e => LOWER.has(pattern(e)), down = (x, st) => C.round(Math.floor(x / st + 1e-6) * st, st), up = (x, st) => C.round(Math.ceil(x / st - 1e-6) * st, st), COMP = new Set(['squat', 'legpress', 'lunge', 'hinge', 'thrust', 'press', 'incpress', 'decpress', 'over', 'row', 'pulldown', 'dip', 'pullup']);
// leg machines: the formula comes out up to 15% too high there, and a sled can come down on somebody who is alone. No test
export const sled = e => X.LEGM(e) || /leg-press|hack-squat|pendulum|v-squat|belt-squat/.test(e.id) && e.kind !== 'barbell';
export const suits = e => !!e && !!e.step && !e.time && !e.dist && !e.cardio && !e.assist && !e.quiet && !C.isBody(e) && COMP.has(pattern(e)) && !/swing|push-press|clean|snatch|jump|throw/.test(e.id) && !sled(e);
// the careful estimate for the weights of the test: the middle of the last 3 workouts, and of its range the low end. Not the best day of all: that one is often too high
export function careful(S, id, now = Date.now()) { const P = X.bestDays(S, id).filter(p => p.t <= now && now - p.t < 8 * WEEK && p.sets.some(q => X.est(EX[id], q))).slice(-3); return P.length ? X.median(P.map(p => Math.max(...p.sets.map(q => X.est(EX[id], q)?.lo || 0)))) : null; }
export function may(S, id, o = {}) {
  const e = EX[id], now = o.now ?? Date.now(), est = e ? careful(S, id, now) : null, no = (say, next = null) => ({ ok: false, kinds: [], est, next, say }); if (e && sled(e)) return no('No test on leg machines: the estimate is often too high there.'); if (!suits(e)) return no('This exercise has no test. Choose a big lift with weight.');
  const first = Math.min(...Object.values(S).filter(s => !s.x && !s.sample && s.t0 <= now && C.did(s)).map(s => s.t0)), old = now - first >= LIMITS.half.v * DAY, lv = o.level === 'new' || o.level === 'early' ? o.level : o.level === 'middle' || o.level === 'long' ? o.level : 'unknown', gap = LIMITS.weeks.v[lv]; if (gap === null || lv === 'unknown' && !old) return no('A test makes sense after about 6 months. Until then, a normal set of 8 to 10 reps shows your progress.');
  if (!allowed(e, o.hurts)) return no('Not while it hurts there.'); const H = C.history(S, id).filter(h => h.t <= now); if (H.length < LIMITS.workouts.v) return no(`Not enough yet: ${LIMITS.workouts.v - H.length} more ${LIMITS.workouts.v - H.length === 1 ? 'workout' : 'workouts'} with this lift.`);
  if (now - H[0].t > LIMITS.fresh.v * DAY) return no('Do this lift again in normal workouts first.'); const i = H.findIndex((h, k) => H[k + 1] && h.t - H[k + 1].t > LIMITS.fresh.v * DAY); if (i >= 0 && now - H[i].t < LIMITS.back.v * DAY) return no('You had a break. Wait until you are back for 3 weeks.', H[i].t + LIMITS.back.v * DAY);
  if (o.last && now - o.last < gap * WEEK) return no(`One test every ${gap} weeks is enough.`, o.last + gap * WEEK);
  if (!est) return no('Do a set with 10 reps or fewer first, so the weights can be worked out.'); return { ok: true, kinds: lv === 'long' ? ['reps', 'single'] : ['reps'], est, next: null, say: 'A best set of 3 to 5 reps tells you nearly as much as a single, with less weight.' };
}
export function safe(id, o = {}) {
  const e = EX[id]; if (sled(e)) return { ok: false, say: 'Set the stops or safety handles first, so the sled cannot come down on you.', instead: [] }; if (!C.pins(e)) return { ok: true, say: null, instead: [] }; if (e.kind === 'smith') return o.bars ? { ok: true, say: 'Set the stops first.', instead: [] } : { ok: false, say: 'Set the stops first. Without them, use dumbbells or a machine.', instead: other(e, o) };
  if (o.spotter) return { ok: true, say: TEXT.spot, instead: [] }; if (o.bars) return { ok: true, say: TEXT.bars, instead: [] }; return { ok: false, say: 'Alone and no safety bars: skip the heavy try. Use dumbbells or a machine, or stop with 2 or 3 reps left.', instead: other(e, o) };
}
const other = (e, o) => nearest(e, o.have ?? null, { n: 12, ok: x => allowed(x, o.hurts) }).map(x => x.id || x.e?.id || x).filter(i => EX[i] && !C.pins(EX[i]) && suits(EX[i])).slice(0, 3);
export function plan(id, est, o = {}) {
  if (!(est > 0)) return []; const e = EX[id], unit = o.unit || 'kg', st = C.stepOf(e, unit) || 1, bar = C.isBar(e) ? C.barOf(unit) : st, L = [], put = (w, r, rest, k = 'warm') => { w = Math.max(bar, w); const z = L[L.length - 1]; if (z && k === 'warm' && w <= z.w) return; if (z && k === 'try' && w <= z.w) L.pop(); L.push({ w, r, rest, k }); };
  if (C.isBar(e) && est * .5 > bar) put(bar, 10, 60); for (const [p, r, rest] of LIMITS.steps.v) put(down(est * p, st), r, rest); if (o.kind === 'single') { put(down(est * LIMITS.single.v[0], st), 1, 180); put(down(est * LIMITS.single.v[1], st), 1, LIMITS.rest.v[0], 'try'); } else put(down(est * LIMITS.reps.v[0], st), LIMITS.reps.v[1], LIMITS.rest.v[0], 'try'); return L;
}
export function next(id, tries, o = {}) {
  const e = EX[id], unit = o.unit || 'kg', st = C.stepOf(e, unit) || 1, z = tries[tries.length - 1], end = say => ({ end: true, say }), want = o.kind === 'single' ? 1 : LIMITS.reps.v[1], j = LIMITS.jump.v[lower(e) ? 'lower' : 'upper'], h = C.feelOf(z);
  if (!z || !(z.w > 0)) return end('Write down the weight and the reps first.'); if (z.miss || !(z.r > 0)) return end('That is enough for today. No second try after a miss.'); if (tries.length >= LIMITS.tries.v) return end('Three tries. That is enough for today.'); if (h === 4) return end('Nothing left. That is enough for today.'); if (o.kind !== 'single' && z.r < want) return end('That is your result for today.'); if (h === 3 && o.kind !== 'single') return end('That is your result for today.');
  const w = h === 1 ? Math.max(down(z.w * (1 + j[1]), st), z.w + st) : up(z.w * (1 + j[0]), st), top = z.w * (1 + j[1]); const v = C.round(Math.max(w, z.w + st), st); if (v > top + 1e-6) return end('The next weight is too big a step. That is your result for today.'); return { w: v, r: want, rest: LIMITS.rest.v[h === 3 ? 1 : 0], say: `Rest ${h === 3 ? 5 : 3} minutes, then ${C.fmt(v)} ${unit}.` };
}
// A running test is kept with the unit it was written in, and turned into the unit of today when it is read. The weights of tries that are in the log come from the log
//   L = the steps as they were planned, est = the estimate, tries = [{ id, w, r, h, miss }], next = { w, r }
const K = 2.20462262, by2 = (from, to) => from === to || (from !== 'kg' && from !== 'lb') ? 1 : to === 'lb' ? K : 1 / K;
export function read(t, unit, sets = []) {
  const e = EX[t.id], k = by2(t.unit, unit), st = C.stepOf(e, unit) || 1, bar = C.isBar(e) ? C.barOf(unit) : st, n = x => Number.isFinite(+x) ? +x : 0, whole = x => Math.min(30, Math.max(1, Math.round(n(x)))), load = w => k === 1 || !(n(w) > 0) ? n(w) : Math.max(bar, down(n(w) * k, st)), log = .1; /* what was lifted is turned as in the log (store.js toUnit) */
  const tries = (Array.isArray(t.tries) ? t.tries : []).filter(z => z && typeof z === 'object').map(z => { const q = z.id && sets.find(q => q.id === z.id && !q.x); return { ...z, w: q ? q.w : k === 1 ? n(z.w) : Math.max(log, Math.round(n(z.w) * k * 10) / 10) }; });
  const est = n(t.est) * k, L = Array.isArray(t.L) && t.L.length ? t.L.slice(0, 12).filter(p => p && n(p.w) > 0).map(p => ({ w: load(p.w), r: whole(p.r), rest: n(p.rest), k: p.k === 'try' ? 'try' : 'warm' })) : plan(t.id, est, { unit, kind: t.kind }); return { ...t, unit, est, tries, L, i: n(t.i), next: t.next && n(t.next.w) > 0 ? { w: load(t.next.w), r: whole(t.next.r), k: 'try' } : null };
}
// the step that is due: first the warm-ups, then the first try of the plan, then what followed from the last try
export const warms = t => t.L.filter(p => p.k === 'warm').length;
export const step = t => { const n = warms(t); return t.i < n ? t.L.filter(p => p.k === 'warm')[t.i] : t.tries.length ? t.next || {} : t.L.find(p => p.k === 'try') || {}; };
// may it go on? null, or { end, why } or { again: 1 }: cold after a long pause, or a place that hurts since then
export function check(t, o = {}) {
  const now = o.now ?? Date.now(), e = EX[t.id], at = +t.at || now, day = x => new Date(x).toDateString(), other = day(at) !== day(now); if (!allowed(e, o.hurts)) { const p = PLACES.find(([p]) => how(o.hurts?.[p]) && !allowed(e, { [p]: o.hurts[p] })); return { end: 'Test stopped', why: p ? `You said it hurts: ${p[1].toLowerCase()}. This lift loads it.` : 'You said it hurts there.' }; }
  if (!(t.i > 0) && !t.tries.length) return null; if (other && t.tries.length) return { end: 'Test ended', why: 'It was started on another day.' }; return other || Math.abs(now - at) > LIMITS.cold.v * 6e4 ? { again: 1 } : null;
}
export function result(id, tries) { const e = EX[id]; let b = null; for (const t of tries) { if (t.miss || !(t.r > 0)) continue; const m = X.est(e, t); if (m && (!b || m.v > b.max)) b = { w: t.w, r: t.r, max: m.v, lo: m.lo, hi: m.hi }; } return b; }
