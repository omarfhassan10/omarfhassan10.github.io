// "I'm stuck": does a lift really stand still, and one thing to change. Only the person's own log. No screen, nothing saved.
//
//   check(S, id, o)   o = { level, now, goal: 'strength' | ..., have, hurts, asked }
//        gives { state, weeks, workouts, best, change, light, say }
//        state  'few' too little data | 'break' just back from one | 'rising' still going up | 'wait' no new best, but shorter than the limit | 'stuck'
//        change { k, say, by, ex? } the one thing to change: only with 'stuck', or with 'wait' when the person asked (asked: true)
//        By itself the app speaks only when state is 'stuck'. The button "I'm stuck" passes asked and always gets a sentence
//   start(S, id, change, o)    what to save when the person accepts: { id, k, t0, best, kind }
//   follow(S, rec, o)          null while it is too early, else { state: 'best' | 'none' | 'few', say }
//   LIMITS
import { EX, NAMES, main, lowName } from './catalog.js';
import * as C from './coach.js';
import * as X from './stats.js';
import { num, by, why } from './evidence.js';
import { setSec } from './clock.js';
import { nearest, simple } from './kit.js';
import { allowed } from './joints.js';
const P = num('plateau'), F = num('stuck-follow'), SETS = num('sets-strength'), VARY = num('stuck-vary'), LV = num('sets-level'), DAY = C.DAY, WEEK = 7 * DAY;
export const LIMITS = {
  weeks: { v: P.weeks, id: 'plateau', why: 'Weeks without a new best before the app says so, by experience.' }, workouts: { v: P.workouts, id: 'plateau', why: 'Workouts with the lift in that time.' }, before: { v: P.before, id: 'plateau', why: 'Workouts with the lift up to the last best.' }, gap: { v: P.maxGapDays, id: 'plateau', why: 'Days without the lift that count as a break.' }, back: { v: 21, id: 'break-return', why: 'No judgement in the first 3 weeks after a break.' },
  look: { v: 6, id: 'stuck-change', why: 'The change is chosen from the last 6 weeks.' }, most: { v: .5, id: null, why: '"Mostly" is at least half of the sets with an answer. A choice of this app.' }, answers: { v: 6, id: null, why: 'Sets with an answer to "How hard was it" before it counts. A choice of this app.' }, pauses: { v: 5, id: null, why: 'Pauses before the usual rest is known. A choice of this app.' }, rest: { v: 120, id: 'rest-length', why: 'Heavy lifts get at least 2 minutes.' }, noMore: { v: num('stuck-sets').noMoreSetsFrom, id: 'stuck-sets', why: 'From 12 sets a week, more sets are not the advice.' }, late: { v: 3, id: null, why: 'Third place or later in the workout counts as late. A choice of this app.' }
};
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, low = lowName, f = C.fmt;
// one number a day: estimated max, or the most reps when nothing is loaded
// lighter weeks, shortened workouts and workouts with a sore place say nothing about progress
const plain = S => { const o = {}; for (const k in S) if (!X.soft(S[k])) o[k] = S[k]; return o; };
export function line(S0, id) { const S = plain(S0), e = EX[id]; if (!e || e.quiet || e.cardio || e.assist || e.time || e.dist) return { kind: null, L: [] }; const H = X.daysOf(S, id); if (!H.length) return { kind: null, L: [] }; const all = H.flatMap(h => h.sets), k0 = C.trendKind(e, all);
  // extra weight on the body and no body weight known: 75 kg is only used to put the days in order, so "no new best" is still found. guess = no percent may be shown from it
  // the same for a lift with mostly 13 or more reps: it has no max, but its sets can be put in order
  if (k0 === 'top') { const b = (C.SHARE[id] || 0) * (Math.max(...all.map(q => q.w || 0)) > 0 && Object.values(S).some(s => s.unit === 'lb') ? 165 : 75); return { kind: 'max', guess: 1, L: H.map(h => ({ t: h.t, sid: h.sid, sets: h.sets, v: Math.max(0, ...h.sets.map(q => (b + (q.w || 0)) * (1 + q.r / 30))) })).filter(p => p.v > 0) }; }
  return k0 === 'orm' ? { kind: 'max', L: X.bestDays(S, id) } : { kind: 'reps', L: H.map(h => ({ t: h.t, sid: h.sid, sets: h.sets, v: Math.max(...h.sets.map(q => q.r)) })) }; }
const slope = L => { const m = mean(L.map(p => p.t)), v = mean(L.map(p => p.v)); let a = 0, b = 0; for (const p of L) { a += (p.t - m) * (p.v - v); b += (p.t - m) ** 2; } return b ? a / b : 0; };
export function check(S, id, o = {}) {
  const now = o.now ?? Date.now(), e = EX[id], { kind, L: all, guess } = line(S, id), L = all.filter(p => p.t <= now), DH = X.daysOf(S, id, -Infinity, now), out = (state, say, x = {}) => ({ state, say, change: null, ...x }); if (!e || !kind) return out('few', 'Do this exercise a few more times first.');
  /* breaks: from the days of the exercise, not from the days with an estimate */ let back = 0; for (let i = 1; i < DH.length; i++) if (X.daysBetween(DH[i - 1].t, DH[i].t) > LIMITS.gap.v) back = DH[i].t; const need = LIMITS.workouts.v, last = DH[DH.length - 1]; if (!L.length) return out('few', 'Do a few sets with 12 reps or fewer first.');
  if (X.daysBetween(last.t, now) > LIMITS.gap.v) return out('break', `Your last time was ${X.daysBetween(last.t, now)} days ago. Do it again for 3 weeks first.`); if (back && X.daysBetween(back, now) < LIMITS.back.v) return out('break', `You had a break. Look again after ${pl(Math.max(1, LIMITS.back.v - X.daysBetween(back, now)), 'more day')}.`);
  const Q = L.filter(p => p.t >= back); if (Q.length < need) return out('few', `Not enough yet: ${pl(need - Q.length, 'more workout')} with this exercise.`);
  let b = Q[0], at = 0; Q.forEach((p, i) => { if (p.v > b.v * 1.0001) { b = p; at = i; } }); const weeks = (now - b.t) / WEEK, since = Q.length - 1 - at, W = Q.slice(at), full = Math.floor(weeks), info = { weeks: full, workouts: since, best: { t: b.t, v: b.v, kind } }, w0 = by(LIMITS.weeks.v, o.level), recs = X.records(S, id).filter(r => r.t > b.t && r.t <= now), rec = recs.filter(r => now - r.t < w0 * WEEK).pop(), up3 = kind === 'max' && !guess && X.lift(S, id, 'm3', now, o.level).real?.state === 'up', what = guess ? 'No better set' : kind === 'max' ? 'No higher estimated max' : 'No more reps in a set', rise = since >= 3 && slope(Q.slice(at + 1)) > P.maxSlope;
  if (full < 2 || rise && full < by(LIMITS.weeks.v, o.level)) return out('rising', full < 1 ? 'Your last new best was less than a week ago. Nothing to change yet.' : rise ? 'Your sets are going up again. Nothing to change yet.' : `Your last new best was ${pl(full, 'week')} ago. Nothing to change yet.`, info);
  if (rec) return out('rising', `Your last record here is ${pl(Math.max(1, Math.round((now - rec.t) / DAY)), 'day')} old. Nothing to change yet.`, info); if (up3) return out('rising', 'The last 3 months go up. Nothing to change yet.', info);
  const stuck = weeks >= by(LIMITS.weeks.v, o.level) && since >= need && at + 1 >= LIMITS.before.v && slope(W) <= P.maxSlope && !recs.length, state = stuck ? 'stuck' : 'wait', say = `${what} for ${pl(full, 'week')}.${weeks < by(LIMITS.weeks.v, o.level) ? " That is still common." : ""}`; if (!stuck && !o.asked) return out(state, say, info);
  return out(state, say, { ...info, change: choose(S, e, o, now, kind), light: light(S, id, now, o.level) });
}
// several other lifts clearly down as well: a lighter week is worth offering as a choice
const light = (S, id, now, level) => (level === 'middle' || level === 'long') && X.lifts(S, 'm3', now, level).filter(l => l.id !== id && l.real?.state === 'down').length >= 2;
const say = (k, text, src, x = {}) => ({ k, say: text, src, by: why(src)?.by, why: why(src)?.text, ...x });
function choose(S, e, o, now, kind) {
  const D0 = X.daysOf(S, e.id, -Infinity, now), /* a new lift: only the weeks since its first day */ n = Math.max(1, Math.min(LIMITS.look.v, (X.daysBetween(D0[0]?.t ?? now, now) + 1) / 7)), a = now - n * WEEK, H = C.history(S, e.id).filter(h => h.t >= a && h.t <= now), sets = H.flatMap(h => h.sets), old = o.level === 'middle' || o.level === 'long', wk = new Set(H.filter(h => now - h.t < 4 * WEEK).map(h => Math.floor((now - h.t) / WEEK))).size, per = new Set(H.map(h => C.dayKey(h.t))).size / n, ps = sets.length / n, feel = sets.map(C.feelOf).filter(Boolean), part = k => feel.length >= LIMITS.answers.v && feel.filter(h => h === k).length / feel.length >= LIMITS.most.v;
  if (wk < 3) return say('regular', `You did it in ${wk} of the last 4 weeks. Do it every week first.`, 'sets-strength');
  if (per < 1.5) return say('days', 'You do it about once a week. Most likely two days a week help more.', 'sets-strength');
  if (ps < SETS.efficient[0]) return say('sets', `You do about ${f(Math.round(ps * 10) / 10)} sets a week. Try ${SETS.efficient[0]} to ${SETS.efficient[1]}.`, 'sets-strength');
  const m = C.muscles(S, now - 4 * WEEK, now + 1).m, g = main(e).sort((x, y) => e.work[y] - e.work[x])[0], gs = (m[g] || 0) / 4; if (g && gs < Math.min(LIMITS.noMore.v, Math.max(4, by(LV, o.level)[0]))) return say('muscle', `Your ${NAMES[g].toLowerCase()} get about ${f(Math.round(gs * 2) / 2)} sets a week. Try 2 more.`.replace(/^Your (.*[^s]) get /, 'Your $1 gets '), 'sets-growth', { g });
  if ((o.goal === 'strength' || o.goal === 'lifts') && kind === 'max' && sets.every(q => q.r > 8)) return say('heavier', 'All your sets have more than 8 reps. Start with 1 or 2 sets of 4 to 8.', 'plan-reps');
  if (part(1)) return say('closer', 'Most sets felt easy. Stop with 1 to 3 reps left.', 'effort');
  if (old && e.heavy) { const G = Object.values(S).filter(s => !s.x && s.t0 >= a && s.t0 <= now).flatMap(s => X.gaps(s)).filter(q => q.kind === 'same' && q.id === e.id && !q.long && !q.warm).map(q => q.ms / 1000); if (G.length >= LIMITS.pauses.v) { const r = X.median(G) - setSec(e, X.median(sets.map(q => q.r))); if (r < LIMITS.rest.v - 15) return say('rest', `You rest about ${Math.max(15, Math.round(r / 15) * 15)} seconds here. Try 2 to 3 minutes.`, 'rest-length'); } }
  const place = H.map(h => { const s = S[h.sid], L = s ? s.ex.filter(x => !x.x && C.work(x).length) : []; return L.findIndex(x => x.id === e.id) + 1; }).filter(Boolean); if (place.length && X.median(place) >= LIMITS.late.v) return say('first', 'You do it late in the workout. Try it first.', 'place');
  if (part(4)) return say('stop', 'Most sets ended with nothing left. Stop 1 or 2 reps earlier.', 'effort');
  const rs = sets.map(q => q.r).sort((x, y) => x - y), lo = rs[Math.floor(rs.length * .1)], hi = rs[Math.ceil(rs.length * .9) - 1]; if (old && kind === 'max' && hi - lo <= 4) { const low = hi <= VARY.heavy[1], high = lo >= VARY.light[0], t = `Your sets always have ${lo === hi ? lo : `${lo} to ${hi}`} reps.`; return say('vary', low ? `${t} Try one lighter day with ${VARY.light.join(' to ')} reps.` : high ? `${t} Try one heavier day with ${VARY.heavy.join(' to ')} reps.` : `${t} Try one heavier day (${VARY.heavy.join(' to ')} reps) and one lighter day (${VARY.light.join(' to ')}).`, 'stuck-vary'); }
  const alt = nearest(e, o.have ?? null, { n: 1, ok: x => allowed(x, o.hurts) && simple(x, e) && (!x.hard || e.hard) })[0], x = alt && (alt.id || alt.e?.id || alt); return say('swap', x && EX[x] ? `Try the ${low(EX[x])} instead for 6 to 8 weeks.` : 'Try a close variation for 6 to 8 weeks.', 'stuck-exercise', { ex: x && EX[x] ? x : null });
}
export function start(S, id, change, o = {}) { const now = o.now ?? Date.now(), { kind, L } = line(S, id); return { id, k: change.k, t0: now, kind, unit: o.unit, best: Math.max(0, ...L.filter(p => p.t <= now).map(p => p.v)) }; }
export function follow(S, rec, o = {}) {
  const now = o.now ?? Date.now(), w = by(F.weeks, o.level), { L, kind, guess } = line(S, rec.id), N = L.filter(p => p.t > rec.t0 && p.t <= now), /* the best up to then comes from the log, so it has the unit of today. The stored number is only for a log that no longer goes back so far */ B = L.filter(p => p.t <= rec.t0).map(p => p.v), best = B.length ? Math.max(...B) : (+rec.best || 0) * (rec.kind === 'max' && o.unit && rec.unit && o.unit !== rec.unit ? (o.unit === 'lb' ? 2.20462 : 1 / 2.20462) * 1.02 /* the turned weights are rounded: that alone is no success */ : 1), b = N.find(p => p.v > best * 1.0001), full = Math.floor((now - rec.t0) / WEEK); if (kind && kind !== rec.kind) return null;
  if (b) return { state: 'best', t: b.t, say: `${guess ? 'A better set' : rec.kind === 'max' ? 'Higher estimated max' : 'More reps in a set'} on the ${low(EX[rec.id])}, ${Math.max(1, Math.ceil((b.t - rec.t0) / WEEK))} ${Math.ceil((b.t - rec.t0) / WEEK) <= 1 ? 'week' : 'weeks'} after the change.` }; if (full < w) return null; return N.length < w / 2 ? { state: 'few', say: `Only ${pl(N.length, 'workout')} since the change. Too few to tell.` } : { state: 'none', say: `${guess ? 'No better set' : rec.kind === 'max' ? 'No higher estimated max' : 'No more reps in a set'} yet after ${full} weeks. Try another change?` };
}
