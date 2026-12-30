// Goals with a date: his own line, the line to the goal, and one plain sentence about them.
import { EX, lowName } from './catalog.js';
import * as C from './coach.js';
import { num, by } from './evidence.js';
import { settled } from './stats.js';
const DAY = C.DAY, WEEK = 7 * DAY, f = C.fmt;
// what can be a goal for this exercise. The first one is the usual one
export function kinds(e) { return !e || e.quiet || e.assist ? [] : e.cardio ? ['km'] : e.time ? ['time'] : e.dist ? ['dist'] : e.kind === 'body' || !e.step ? (e.step ? ['reps', 'weight'] : ['reps']) : ['weight']; }
export const goalText = (g, unit) => g.kind === 'weight' ? `${f(g.to)} ${unit}${g.n > 1 ? ` × ${g.n}` : ''}${C.isBody(EX[g.ex]) ? ' extra' : ''}` : `${f(g.to)}${{ reps: ' reps', time: ' seconds', dist: ' metres', km: ' km' }[g.kind]}`;
// one number for a day. For a weight it is the estimated one-rep max, brought to the number of reps in the goal, so lighter days count too
const at = (o, n) => n > 1 ? o / (1 + n / 30) : o;
export function value(g, sets) {
  if (g.kind === 'weight') return Math.max(0, ...sets.map(s => { const w = s.w || 0; if (!w) return 0; const x = EX[g.ex]; if (C.SHARE[x.id] || C.noMax(x)) { const o = C.lineMax([s], x), b = o ? C.loadOf(x, s) - w : 0; return Math.max(s.r >= g.n ? w : 0, o ? at(o, g.n) - b : 0); } /* what the belt could hold for so many reps, with the body counted in */ const o = C.lineMax([s], x); return s.r >= g.n ? Math.max(w, at(o, g.n)) : at(o, g.n); })); /* 11 or 12 reps count as 10 */
  if (g.kind === 'km') return Math.max(0, ...sets.map(s => s.w || 0)); return Math.max(0, ...sets.map(s => s.r));
}
export const met = (g, s) => g.kind === 'weight' ? (s.w || 0) >= g.to - 1e-6 && s.r >= g.n : g.kind === 'km' ? (s.w || 0) >= g.to - 1e-6 : s.r >= g.to;
export const line = (g, sessions) => { const E = g.kind === 'weight' ? settled(sessions, g.ex) : new Set(); return C.history(sessions, g.ex).map(h => ({ t: h.t, v: value(g, h.sets), sets: h.sets, ...(E.has(h.t) ? { early: 1 } : {}) })).filter(p => p.v > 0).reverse(); };
// how much people gain at best in w weeks. Weights: a x ln(1 + weeks) percent, a by experience (training.json goal-pace). Reps, seconds, metres and km: no study, a rule of thumb of this app
export const CFG = { level: undefined };
const PACE = num('goal-pace').a, FAR = 104; // no date further away than two years
export function gain(g, v, w, sessions, now = Date.now(), level = C.levelNow(sessions, CFG.level, now)) {
  if (w <= 0) return 0; if (g.kind === 'weight' && C.isBody(EX[g.ex])) return w * (g.unit === 'lb' ? .6 : .25); /* extra weight on top of the body: percent would be wrong, so a rule of thumb too */ if (g.kind === 'weight') return v * by(PACE, level) / 100 * Math.log(1 + w); return w * (g.kind === 'reps' ? Math.max(.5, v * .05) : g.kind === 'time' ? Math.max(3, v * .08) : Math.max(g.kind === 'km' ? .25 : 2, v * .1));
}
export const pace = (g, v, sessions, now = Date.now()) => gain(g, v, 8, sessions, now) / 8; // a week, over the next 8 weeks
export const now0 = P => { if (!P.length) return 0; const z = P[P.length - 1].t; return Math.max(...P.filter(p => z - p.t < 28 * DAY).map(p => p.v)); }; // the best of the last four weeks he trained it
// the person's own speed from the last 12 weeks, once 8 workouts over 6 weeks show one (the average of the first 3 against the last 3). It counts for as long ahead as it was seen, and flattens like the curve
function own(P, w) { const z = P[P.length - 1], Q = P.filter(p => z.t - p.t < 84 * DAY && !p.early), /* not the weeks of finding the weight: they climb faster than strength does */ a = Q[0]; if (Q.length < 8 || Q[Q.length - 1] !== z || z.t - a.t < 42 * DAY || w <= 0) return 0; const m = L => L.reduce((s, p) => s + p.v, 0) / 3, seen = (z.t - a.t) / WEEK, up = m(Q.slice(-3)) - m(Q.slice(0, 3)); return up <= 0 ? 0 : w <= seen ? up * w / seen : up * Math.log(1 + w) / Math.log(1 + seen); }
// what the chart and the sentence need. state: empty, open (past the date), try, on, behind, fast
export function look(g, sessions, now = Date.now()) {
  const P = line(g, sessions), v = now0(P), from = g.from || P[0]?.v || 0, t0 = g.t0, span = Math.max(1, g.by - t0), want = Math.min(g.to, from + (g.to - from) * Math.max(0, now - t0) / span), left = Math.max(0, g.to - v), weeks = (g.by - now) / WEEK, level = C.levelNow(sessions, CFG.level, now), most = w => P.length ? Math.max(gain(g, v || from, w, sessions, now, level), own(P, w)) : 0, u = g.kind === 'weight' ? ' ' + g.unit : { reps: ' reps', time: ' seconds', dist: ' metres', km: ' km' }[g.kind], r = x => g.kind === 'weight' ? Math.round(x * 2) / 2 : g.kind === 'km' ? Math.round(x * 10) / 10 : Math.round(x);
  const step1 = g.kind === 'weight' ? C.stepOf(EX[g.ex], g.unit) || 0 : 0; let sw = 1; while (sw < FAR && most(sw) < left) sw++; const safe = P.length && most(sw) < left ? 0 : now + sw * WEEK, reach = C.round(Math.floor((v + most(FAR)) / (C.stepOf(EX[g.ex], g.unit) || 1)) * (C.stepOf(EX[g.ex], g.unit) || 1), .25), need = weeks > 0 ? left / weeks : Infinity, o = { P, v, from, want, need, safe, weeks }; if (!P.length) return { ...o, state: 'empty', say: `Do ${lowName(EX[g.ex])} once in a workout. Then your line starts here.` };
  if (left <= 0 || r(left) === 0) return { ...o, state: 'try', say: g.kind === 'weight' ? `Your best estimate of the last 4 weeks is ${f(r(v))}${u}. So you may be close. Try ${goalText(g, g.unit)} on a fresh day${C.pins(EX[g.ex]) ? ', with safety bars or a spotter' : ''}.` : 'You are there. One set in a workout makes it count.' };
  if (weeks <= 0) return { ...o, state: 'open', say: `The date has passed. ${r(from) === r(v) ? `You stayed at ${f(r(v))}${u}.` : `You went from ${f(r(from))} to ${f(r(v))}${u}.`} Choose a new date.` };
  const z = P[P.length - 1].t; if (g.kind === 'weight' && !P.some(p => z - p.t < 28 * DAY && C.lineMax(p.sets, EX[g.ex]) > 0)) return { ...o, state: 'blind', say: 'Do a set with 12 reps or fewer. Then your max can be estimated.' };
  if (left > Math.max(most(weeks) * 1.02, step1)) return { ...o, state: 'fast', say: safe ? `This is ${g.kind === 'weight' ? 'faster than most people were in studies' : 'a lot for this time'}. A safer date is ${date(safe)}.` : `This is more than most people gain in two years. Set a smaller goal first, for example ${f(reach)}${u}.` };
  const tol = Math.max((g.to - from) * .08, g.kind === 'weight' ? g.to * .015 : g.kind === 'km' ? .2 : g.kind === 'reps' ? .75 : g.to * .03); const per = r(need), step = C.one(weeks < 1.5 || !per ? `${f(r(left) || Math.round(left * 10) / 10)}${u} to go.` : `From here it takes about ${f(per)}${u} more a week.`);
  if (g.kind === 'weight') { let b = P[0]; for (const p of P) if (p.v > b.v * 1.0001) b = p; const w = Math.floor((now - b.t) / WEEK); if (w >= by(num('plateau').weeks, level) && P.filter(p => p.t > b.t).length >= num('plateau').workouts) return { ...o, state: 'behind', say: `No higher estimate for ${w} weeks. ${step}` }; }
  return v >= want - tol ? { ...o, state: 'on', say: `On track. ${step}` } : { ...o, state: 'behind', say: `A bit behind the line. ${step}` };
}
export const date = (t, y) => { const d = new Date(t); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(y || d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); };
export const open = goals => Object.values(goals).filter(g => !g.x && !g.done).sort((a, b) => a.by - b.by), reached = goals => Object.values(goals).filter(g => !g.x && g.done).sort((a, b) => b.done - a.done);
// after each set: which open goals did it reach?
export const hit = (goals, id, s) => s.q || s.k === 'w' ? [] : open(goals).filter(g => g.ex === id && met(g, s));
// ---- the picture: his own line, the dotted line to the goal, the goal as an open circle at the end
const W = 354, H = 146, TOP = 14, LOW = 100;
export function chart(g, L, unit) {
  const first = L.P.filter(p => p.t > g.t0 - 70 * DAY), P = first.length ? first : L.P.slice(-1), a = Math.min(g.t0, P[0]?.t ?? g.t0), end = g.done || g.by, e = P[P.length - 1], z = Math.max(end, e?.t ?? end), vs = [L.from, g.to, ...P.map(p => p.v)].filter(x => x > 0), lo = Math.min(...vs), hi = Math.max(...vs, lo + 1e-6), x = t => 6 + (z > a ? (t - a) / (z - a) : .5) * (W - 18), y = v => TOP + (1 - (v - lo) / (hi - lo)) * (LOW - TOP), lab = goalText(g, unit), u = g.kind === 'weight' ? ' ' + unit : '', near = e && Math.abs(x(e.t) - x(end)) < 84 && Math.abs(y(e.v) - y(g.to)) < 24, val = v => f(Math.round(v * 2) / 2) + u;
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Your line${e ? ` from ${val(P[0].v)} to ${val(e.v)}` : ''}, and the line to the goal of ${lab}">${[TOP, (TOP + LOW) / 2, LOW].map(v => `<path class="gl" d="M0 ${v}H${W}"/>`).join('')}${e && !g.done ? `<path class="want" d="M${x(e.t)} ${y(e.v)}L${x(end)} ${y(g.to)}"/>` : ''}${P.length > 1 ? `<path class="ln" d="M${P.map(q => `${x(q.t).toFixed(1)} ${y(q.v).toFixed(1)}`).join('L')}"/>` : ''}${e ? `<circle class="pt" cx="${x(e.t)}" cy="${y(e.v)}" r="4.5"/>` : ''}<circle class="gt" cx="${x(end)}" cy="${y(g.to)}" r="4.5"/>${e && !near ? `<text class="lab" x="${Math.max(0, Math.min(W - 60, x(e.t) - 22))}" y="${y(e.v) + 21}">${val(e.v)}</text>` : ''}<text class="lab" x="${Math.min(W, x(end) + 7)}" y="${y(g.to) + 22}" text-anchor="end">${lab}</text><text x="0" y="${H - 4}">${date(a).replace(/(\w{3})\w+/, '$1')}</text><text x="${W}" y="${H - 4}" text-anchor="end">${date(z).replace(/(\w{3})\w+/, '$1')}</text></svg></div>`;
}
