// Goals with a date: his own line, the line to the goal, and one plain sentence about them.
import { EX } from './catalog.js';
import * as C from './coach.js';
const DAY = C.DAY, WEEK = 7 * DAY, f = C.fmt;
// what can be a goal for this exercise. The first one is the usual one
export function kinds(e) { return !e || e.quiet || e.assist ? [] : e.cardio ? ['km'] : e.time ? ['time'] : e.dist ? ['dist'] : e.kind === 'body' || !e.step ? (e.step ? ['reps', 'weight'] : ['reps']) : ['weight']; }
export const goalText = (g, unit) => g.kind === 'weight' ? `${f(g.to)} ${unit}${g.n > 1 ? ` × ${g.n}` : ''}${C.isBody(EX[g.ex]) ? ' extra' : ''}` : `${f(g.to)}${{ reps: ' reps', time: ' seconds', dist: ' metres', km: ' km' }[g.kind]}`;
// one number for a day. For a weight it is the estimated one-rep max, brought to the number of reps in the goal, so lighter days count too
const at = (o, n) => n > 1 ? o / (1 + n / 30) : o;
export function value(g, sets) {
  if (g.kind === 'weight') return Math.max(0, ...sets.map(s => { const w = s.w || 0; if (!w) return 0; return s.r >= g.n ? Math.max(w, at(C.orm(w, s.r), g.n)) : at(C.orm(w, s.r), g.n); }));
  if (g.kind === 'km') return Math.max(0, ...sets.map(s => s.w || 0)); return Math.max(0, ...sets.map(s => s.r));
}
export const met = (g, s) => g.kind === 'weight' ? (s.w || 0) >= g.to - 1e-6 && s.r >= g.n : g.kind === 'km' ? (s.w || 0) >= g.to - 1e-6 : s.r >= g.to;
export const line = (g, sessions) => C.history(sessions, g.ex).map(h => ({ t: h.t, v: value(g, h.sets), sets: h.sets })).filter(p => p.v > 0).reverse();
// how fast people usually improve at best, for one week. A rule of thumb on the careful side, faster for somebody whose log is young
export function pace(g, v, sessions, now = Date.now()) {
  const T = Object.values(sessions).filter(s => !s.x && C.did(s)).map(s => s.t0), young = now - Math.min(now, ...T) < 182 * DAY; return g.kind === 'weight' ? Math.max(v * (young ? .015 : .0075), g.unit === 'lb' ? .6 : .25) : g.kind === 'reps' ? Math.max(young ? .75 : .5, v * .05) : g.kind === 'time' ? Math.max(3, v * .08) : Math.max(g.kind === 'km' ? .25 : 2, v * .1);
}
export const now0 = P => { if (!P.length) return 0; const z = P[P.length - 1].t; return Math.max(...P.filter(p => z - p.t < 28 * DAY).map(p => p.v)); }; // the best of the last four weeks he trained it
// his own speed a week, once four workouts over three weeks show one. If he really is faster than the rule, his own line wins
function own(P) { const z = P[P.length - 1], Q = P.filter(p => z.t - p.t < 84 * DAY), a = Q[0]; return Q.length < 4 || z.t - a.t < 20 * DAY ? 0 : (now0(P) - a.v) / ((z.t - a.t) / WEEK); }
// what the chart and the sentence need. state: empty, open (past the date), try, on, behind, fast
export function look(g, sessions, now = Date.now()) {
  const P = line(g, sessions), v = now0(P), from = g.from || P[0]?.v || 0, t0 = g.t0, span = Math.max(1, g.by - t0), want = Math.min(g.to, from + (g.to - from) * Math.max(0, now - t0) / span), left = Math.max(0, g.to - v), weeks = (g.by - now) / WEEK, best = Math.max(pace(g, v || from, sessions, now), Math.min(own(P), v * .03)), u = g.kind === 'weight' ? ' ' + g.unit : { reps: ' reps', time: ' seconds', dist: ' metres', km: ' km' }[g.kind], r = x => g.kind === 'weight' ? Math.round(x * 2) / 2 : g.kind === 'km' ? Math.round(x * 10) / 10 : Math.round(x);
  const safe = now + Math.max(1, Math.ceil(left / best)) * WEEK, need = weeks > 0 ? left / weeks : Infinity, o = { P, v, from, want, need, safe, weeks }; if (!P.length) return { ...o, state: 'empty', say: `Do ${EX[g.ex].name.toLowerCase()} once in a workout. Then your line starts here.` };
  if (left <= 0) return { ...o, state: 'try', say: g.kind === 'weight' ? `By the numbers you can do it now. Try ${goalText(g, g.unit)} on a fresh day${C.pins(EX[g.ex]) ? ', with safety bars or a spotter' : ''}.` : 'You are there. One set in a workout makes it count.' };
  if (weeks <= 0) return { ...o, state: 'open', say: `The date has passed. You went from ${f(r(from))} to ${f(r(v))}${u}. Take a new date and keep going.` };
  if (need > best * (now - t0 < 7 * DAY ? 1.02 : 1.35)) return { ...o, state: 'fast', say: `This is faster than most people can go. A safer date is ${date(safe)}.` };
  const tol = Math.max((g.to - from) * .08, g.kind === 'weight' ? g.to * .015 : g.kind === 'km' ? .2 : g.kind === 'reps' ? .75 : g.to * .03); const per = r(need) || f(Math.round(need * 10) / 10), step = weeks < 1.5 ? `${f(r(left) || Math.round(left * 10) / 10)}${u} to go.` : `From here it takes about ${f(per)}${g.kind === 'reps' && per === 1 ? ' rep' : u} more a week.`;
  return v >= want - tol ? { ...o, state: 'on', say: `On track. ${step}` } : { ...o, state: 'behind', say: `A bit behind the line. ${step}` };
}
export const date = (t, y) => { const d = new Date(t); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(y || d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }); };
export const open = goals => Object.values(goals).filter(g => !g.x && !g.done).sort((a, b) => a.by - b.by), reached = goals => Object.values(goals).filter(g => !g.x && g.done).sort((a, b) => b.done - a.done);
// after each set: which open goals did it reach?
export const hit = (goals, id, s) => s.q || s.k === 'w' ? [] : open(goals).filter(g => g.ex === id && met(g, s));
// ---- the picture: his line in red, the line to the goal in grey, the goal as a flag at the end
const W = 404, H = 200;
export function chart(g, L, unit) {
  const now = Date.now(), first = L.P.filter(p => p.t > g.t0 - 70 * DAY), P = first.length ? first : L.P.slice(-1), a = Math.min(g.t0, P[0]?.t ?? g.t0), end = g.done || g.by, z = Math.max(end, P[P.length - 1]?.t ?? end), vs = [L.from, g.to, ...P.map(p => p.v)].filter(x => x > 0), lo0 = Math.min(...vs), hi0 = Math.max(...vs), raw = Math.max(hi0 - lo0, hi0 * .06, 1) / 2.6, p = 10 ** Math.floor(Math.log10(raw)), st = Math.max([1, 2, 2.5, 5, 10].find(k => k * p >= raw) * p, g.kind === 'weight' || g.kind === 'km' ? .5 : 1), lo = Math.max(0, Math.floor((lo0 - st * .2) / st) * st), hi = Math.ceil((hi0 + st * .1) / st) * st, x = t => 40 + (z > a ? (t - a) / (z - a) : .5) * (W - 40 - 14), y = v => 24 + (1 - (v - lo) / (hi - lo || 1)) * (H - 24 - 28), grid = []; for (let v = lo; v <= hi + 1e-6; v += st) grid.push(v);
  const e = P[P.length - 1], lab = goalText(g, unit), nx = now > a && now < z && !g.done ? x(now) : 0, near = e && Math.abs(x(e.t) - x(end)) < 70 && Math.abs(y(e.v) - y(g.to)) < 24;
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Your line${e ? ` from ${f(Math.round(P[0].v * 2) / 2)} to ${f(Math.round(e.v * 2) / 2)}` : ''}, and the line to the goal of ${lab}">${grid.map(v => `<path class="gr" d="M40 ${y(v)}H${W}"/><text x="32" y="${y(v) + 4.5}" text-anchor="end">${f(v)}</text>`).join('')}${nx ? `<path class="nw" d="M${nx} 24V${H - 28}"/>` : ''}${L.from ? `<path class="want" d="M${x(g.t0)} ${y(L.from)}L${x(end)} ${y(g.to)}"/>` : ''}<circle class="goal" cx="${x(end)}" cy="${y(g.to)}" r="6.5"/><text class="lab" x="${x(end) + 7}" y="${y(g.to) - 13}" text-anchor="end">${lab}</text>${P.length > 1 ? `<path class="me" d="M${P.map(q => `${x(q.t).toFixed(1)} ${y(q.v).toFixed(1)}`).join('L')}"/>` : ''}${P.map(q => `<circle class="pt" cx="${x(q.t)}" cy="${y(q.v)}" r="4.5"/>`).join('')}${e && !near ? `<text class="lab" x="${Math.min(W - 40, x(e.t) + 9)}" y="${y(e.v) + (y(e.v) > H - 50 ? -10 : 19)}">${f(Math.round(e.v * 2) / 2)}</text>` : ''}<text x="40" y="${H - 6}">${date(a).replace(/(\w{3})\w+/, '$1')}</text>${nx && nx > 118 && nx < W - 118 ? `<text x="${nx}" y="${H - 6}" text-anchor="middle">Today</text>` : ''}<text x="${W}" y="${H - 6}" text-anchor="end">${date(z).replace(/(\w{3})\w+/, '$1')}</text></svg></div>`;
}
