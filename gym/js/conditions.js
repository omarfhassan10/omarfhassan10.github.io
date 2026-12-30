// "Best conditions": time of day, rest days before, place in the workout. Only the person's own workouts, compared with their own trend. Never as a cause.
//   look(S, o)   o = { now, prev: what the last look gave }  gives { t, n, say, Q: [{ k, state, d, lo, hi, n: [a, b], t, say }] }
//        state 'clear' (only when the look before said the same) | 'soon' (clear for the first time: shown like 'none') | 'none' | 'few'
//        Do it at most once a month and save the answer: due(prev, now)
//   LIMITS
// How: for each lift a straight line through ln(best estimated max) of the last 26 weeks. The distance from the line, times 100, is about percent. One number for a workout = the middle of its lifts. Then Welch's test, with a limit that is shared by the three questions.
import { EX } from './catalog.js';
import * as C from './coach.js';
import * as X from './stats.js';
import { num } from './evidence.js';
import { comp } from './clock.js';
const N = num('conditions'), DAY = C.DAY, WEEK = 7 * DAY;
export const LIMITS = { each: { v: N.each, id: 'conditions', why: 'Workouts on each side.' }, weeks: { v: N.weeks, id: 'conditions', why: 'Weeks between the first and the last of them.' }, window: { v: N.window, id: 'conditions', why: 'Weeks looked at.' }, diff: { v: N.minDiff, id: 'conditions', why: 'Percent. Smaller differences are not shown.' }, again: { v: 28, id: 'conditions', why: 'Days between two looks.' }, lift: { v: 10, id: 'conditions', why: 'Workouts with a lift before it counts.' }, back: { v: 21, id: 'break-return', why: 'The first 3 weeks after a break are left out.' }, gap: { v: 14, id: 'break-return', why: 'More days than this are a break.' } };
export const limit = f => 2.394 + 3.6 / f + 7 / f ** 2; // t for 95% shared by three questions
// a second look counts only with new workouts since the first one: the same ones would only say the same again
const since = (S, t) => Object.values(S || {}).filter(s => !s.x && !s.sample && s.t0 > t && C.did(s)).length;
export const due = (prev, now = Date.now(), S = null) => !prev?.t || now - prev.t >= LIMITS.again.v * DAY && (!S || since(S, prev.t) >= LIMITS.each.v);
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, vari = a => { const m = mean(a); return a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1); };
export function welch(a, b) { const va = vari(a) / a.length, vb = vari(b) / b.length, s = Math.sqrt(va + vb), d = mean(a) - mean(b); if (!(s > 0)) return null; const f = (va + vb) ** 2 / (va ** 2 / (a.length - 1) + vb ** 2 / (b.length - 1)), g = limit(f) * s; return { d, s, f, t: d / s, lo: d - g, hi: d + g }; }
// distance from the line for each workout with this lift, in percent
function resid(L) { const x0 = mean(L.map(p => p.t)), y = L.map(p => Math.log(p.v)), y0 = mean(y); let a = 0, b = 0; L.forEach((p, i) => { a += (p.t - x0) * (y[i] - y0); b += (p.t - x0) ** 2; }); const k = b ? a / b : 0; return L.map((p, i) => [p.sid, (y[i] - y0 - k * (p.t - x0)) * 100]); }
const KEY = ['time', 'rest', 'place'], SIDE = { time: ['before noon', 'after noon'], rest: ['after 2 or more rest days', 'after 0 or 1 rest day'], place: ['when it came first', 'when it came later'] }, MORE = { time: ['before noon', 'after noon'], rest: ['after 2 or more rest days', 'after 0 or 1 rest day'], place: ['with it first', 'with it later'] };
export function look(S, o = {}) {
  const now = o.now ?? Date.now(), W = Object.values(S).filter(s => !s.x && !s.sample && s.t0 <= now && C.did(s)).sort((a, b) => a.t0 - b.t0), a = now - LIMITS.window.v * WEEK, ok = new Map(); let back = -Infinity; W.forEach((s, i) => { if (i && s.t0 - W[i - 1].t0 > LIMITS.gap.v * DAY) back = s.t0; if (s.t0 >= a && !X.soft(s) && s.t0 - back >= LIMITS.back.v * DAY) ok.set(s.id, { s, rest: i ? X.daysBetween(W[i - 1].t0, s.t0) - 1 : null, r: [] }); });
  const ids = [...new Set([...ok.values()].flatMap(o => o.s.ex.filter(x => !x.x).map(x => x.id)))].filter(id => EX[id] && comp(EX[id]) && EX[id].step && !C.isBody(EX[id])), R = {}; for (const id of ids) { const E = X.settled(S, id), day1 = new Set([...E].map(C.dayKey)), L = X.bestSessions(S, id).filter(p => ok.has(p.sid) && !day1.has(C.dayKey(p.t))); if (L.length < LIMITS.lift.v) continue; R[id] = resid(L); for (const [sid, v] of R[id]) ok.get(sid).r.push(v); }
  const P = [...ok.values()].filter(p => p.r.length).map(p => ({ t: p.s.t0, v: mean(p.r), rest: p.rest })), one = Object.keys(R).sort((x, y) => R[y].length - R[x].length)[0], Q = KEY.map(k => {
    let A = [], B = [], T = P; if (k === 'time') { const am = p => new Date(p.t).getHours() < 12; A = P.filter(am); B = P.filter(p => !am(p)); } else if (k === 'rest') { T = P.filter(p => p.rest !== null); A = T.filter(p => p.rest >= 2); B = T.filter(p => p.rest < 2); } else if (one) { T = R[one].map(([sid, v]) => { const s = ok.get(sid).s; return { t: s.t0, v, at: s.ex.filter(x => !x.x && C.work(x).length).findIndex(x => x.id === one) }; }); A = T.filter(p => p.at === 0); B = T.filter(p => p.at > 0); }
    const n = [A.length, B.length], base = { k, n, lift: k === 'place' ? one || null : null }, lack = n.map(x => Math.max(0, LIMITS.each.v - x)), span = T.length ? (Math.max(...T.map(p => p.t)) - Math.min(...T.map(p => p.t))) / WEEK : 0;
    if (lack[0] || lack[1]) { const i = lack[0] > lack[1] ? 0 : 1; return { ...base, state: 'few', say: `Not enough yet: ${lack[i]} more ${lack[i] === 1 ? 'workout' : 'workouts'} ${MORE[k][i]}.` }; } if (span < LIMITS.weeks.v) return { ...base, state: 'few', say: `Not enough yet: ${Math.ceil(LIMITS.weeks.v - span)} more ${Math.ceil(LIMITS.weeks.v - span) === 1 ? 'week' : 'weeks'}.` };
    // both kinds must occur in both halves of the time: otherwise a changed plan looks like a better hour, because gains slow down with time
    const ts = T.map(p => p.t).sort((x, y) => x - y), mid = ts[ts.length >> 1], both = [A, B].every(G => G.filter(p => p.t < mid).length >= 3 && G.filter(p => p.t >= mid).length >= 3); if (!both) return { ...base, state: 'few', say: 'Not enough yet: both must happen now and then in the same weeks.' };
    const w = welch(A.map(p => p.v), B.map(p => p.v)); if (!w || Math.abs(w.t) <= limit(w.f) || Math.abs(w.d) < LIMITS.diff.v) return { ...base, ...(w || {}), state: 'none', say: 'No clear difference so far.' };
    const was = o.prev?.Q?.find(q => q.k === k), twice = was && (was.state === 'clear' || was.state === 'soon') && Math.sign(was.d) === Math.sign(w.d) && due(o.prev, now, S), i = w.d > 0 ? 0 : 1, r = [w.lo, w.hi].map(Math.abs).sort((x, y) => x - y).map(x => Math.round(x)); return { ...base, ...w, state: twice ? 'clear' : 'soon', say: twice ? `In your workouts so far: ${r[0] === r[1] ? r[0] : `${r[0]} to ${r[1]}`}% more ${SIDE[k][i]}.` : 'No clear difference so far.' };
  }); return { t: now, n: P.length, Q };
}
