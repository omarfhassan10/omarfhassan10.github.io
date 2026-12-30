// One small challenge a week, chosen from the person's own log. Monday to Sunday. Never a heavy try, nothing in a lighter week or with a sore place that would load it, and nothing happens when it is missed.
//   pick(S, o)     o = { now, unit, level, range, goal, have, hurts, feel: is the question on, past: kinds of the last weeks, not: kinds skipped this week }   gives { k, g?, n } or null
//   look(S, c, o)  { say, at, n, done, sub }   c = a picked challenge with wk = its Monday
import { EX, NAMES, main } from './catalog.js';
import * as C from './coach.js';
import * as T from './stats.js';
import { allowed } from './joints.js';
import { suggest } from './planmaker.js';
import { can } from './kit.js';
const DAY = C.DAY, f = C.fmt;
export const LIMITS = { workouts: { v: 6, id: null, why: 'Finished workouts before the first challenge. A choice of this app.' }, days: { v: 4, id: null, why: 'Later than Thursday only challenges that one workout can do are started. A choice of this app.' }, sets: { v: 15, id: null, why: 'Sets that need an answer to "How hard was it". A choice of this app.' }, add: { v: 4, id: 'stuck-sets', why: 'At most 4 sets more than usual for one muscle.' } };
const done = (S, now) => Object.values(S).filter(s => !s.x && !s.sample && C.did(s) && s.t0 <= now), days = L => new Set(L.map(s => C.dayKey(s.t0))).size, inWk = (S, wk, now) => { const z = T.monday(wk, 1); return done(S, now).filter(s => s.t0 >= wk && s.t0 < z); };
export function pick(S, o = {}) {
  const now = o.now ?? Date.now(), wk = T.monday(now), L = done(S, now).filter(s => s.t0 < wk || s.t1 || s.c); if (L.length < LIMITS.workouts.v) return null; const left = 7 - T.daysBetween(wk, now), this1 = inWk(S, wk, now), W = i => inWk(S, T.monday(wk, -i), now), goal = o.goal || 3, out = [], sore = Object.keys(o.hurts || {}).length > 0;
  const was = [1, 2, 3, 4].map(W).filter(w => w.length); if (left >= LIMITS.days.v && was.length >= 2 && was.filter(w => days(w) >= goal).length <= was.length / 2 && goal - days(this1) <= left && goal - days(this1) > 0) out.push({ k: 'days', n: goal });
  const m = C.muscles(S, T.monday(wk, -4), wk).m, lo = o.range?.lo ?? 10; if (left >= LIMITS.days.v && was.length >= 3) { const now1 = C.muscles(S, wk, now + 1).m, Q = C.BIG.map(g => ({ g, a: (m[g] || 0) / 4 })).filter(q => q.a < lo - 1.5 && q.a >= 1 && suggest(q.g, { level: o.level, have: o.have, hurts: o.hurts })).sort((x, y) => x.a - y.a)[0]; if (Q) { const n = Math.min(lo, Math.ceil(Q.a + LIMITS.add.v)); if ((now1[Q.g] || 0) < n) out.push({ k: 'sets', g: Q.g, n }); } }
  if (!sore) out.push({ k: 'record', n: 1 });
  const R = L.slice(-8).flatMap(s => s.ex.filter(e => !e.x && EX[e.id] && C.trains(EX[e.id])).flatMap(C.work)); if (o.feel !== false && R.length >= 30 && R.filter(q => C.feelOf(q)).length < R.length * .5) out.push({ k: 'feel', n: LIMITS.sets.v });
  const known = new Set(L.flatMap(s => s.ex.filter(e => !e.x).map(e => e.id))), new1 = Object.values(EX).some(e => !e.own && !known.has(e.id) && C.trains(e) && can(e, o.have ?? null) && allowed(e, o.hurts)); if (new1 && L.length >= 12) out.push({ k: 'new', n: 1 });
  const past = o.past || [], not = o.not || [], P = out.filter(c => !not.includes(c.k)); if (!P.length) return null; const wkN = Math.round(wk / (7 * DAY)), score = (c, i) => (past.includes(c.k) ? 10 * (past.lastIndexOf(c.k) + 1) : 0) + (c.k === 'days' ? 0 : c.k === 'sets' ? 1 : 2 + (i + wkN) % 3); return P.map((c, i) => [c, score(c, i)]).sort((a, b) => a[1] - b[1])[0][0];
}
export function look(S, c, o = {}) {
  const now = o.now ?? Date.now(), L = inWk(S, c.wk, now), M1 = Object.fromEntries(L.map(s => [s.id, s])); let at = 0, say = '', sub = '';
  if (c.k === 'days') { at = days(L); say = `Train on ${c.n} ${c.n === 1 ? 'day' : 'days'} this week`; }
  else if (c.k === 'sets') { at = Math.round((C.muscles(M1, c.wk, now + 1).m[c.g] || 0) * 2) / 2; say = `${c.n} sets for your ${NAMES[c.g].toLowerCase()}`; sub = 'A helping muscle counts a half.'; }
  else if (c.k === 'record') { at = new Set(T.latest(S, 400, now).filter(r => r.t >= c.wk && r.t < T.monday(c.wk, 1)).map(r => r.id)).size; say = 'One new record, in any exercise'; sub = 'One more rep than before counts too.'; }
  else if (c.k === 'feel') { at = L.flatMap(s => s.ex.filter(e => !e.x && EX[e.id] && C.trains(EX[e.id])).flatMap(C.work)).filter(q => C.feelOf(q)).length; say = `Say how hard ${c.n} sets were`; sub = 'The coach and the statistics get more exact with it.'; }
  else if (c.k === 'new') { const old = new Set(done(S, now).filter(s => s.t0 < c.wk).flatMap(s => s.ex.filter(e => !e.x && C.work(e).length).map(e => e.id))); at = new Set(L.flatMap(s => s.ex.filter(e => !e.x && C.work(e).length && EX[e.id] && !old.has(e.id)).map(e => e.id))).size; say = 'Try one exercise you have never done'; }
  else return null; return { say, sub, at: Math.min(at, c.n), n: c.n, done: at >= c.n };
}
