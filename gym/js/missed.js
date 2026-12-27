// "I missed a day": puts the rest of the week in a new order. Plain rules on the plan and the log. No screen, nothing saved, no scolding.
//
//   usual(S, now)        the weekdays somebody really trains on: [0 = Monday ... 6], or [] when there is no habit yet
//   missed(o)            null when nothing was missed, else { late, week, later, twice, say }
//        o = { S, plan, dayIx, days, now, since }   plan = { plan: [{ name, ex }] }, dayIx = the next day of the plan, days = chosen weekdays (else the usual ones), since = when the plan was chosen
//        week    = [{ t: date, wd, ix, name, ex, moved }] in order. The plan itself is not changed
//        twice   = muscles that are hard on two days in a row, when there was no other way (never three)
//        later   = [ix] days of the plan that go to next week, because the week cannot hold them
//        say     = one or two plain sentences
//   hard(ex)             sets per muscle of one day, only main work
//   LIMITS               the numbers behind it
import { EX, main } from './catalog.js';
import * as C from './coach.js';
import { midnight, monday, daysBetween } from './stats.js';
export const LIMITS = {
  hardSets: { v: 3, id: null, why: 'From this many main sets on, a day counts as hard for a muscle. A choice of this app.' },
  gap: { v: 1, id: 'plan-rest-days', why: 'Days next to each other are avoided for the same muscle where the week allows it. Two in a row are fine.' },
  inRow: { v: 2, id: 'plan-rest-days', why: 'A missed day never makes more than two days in a row that are hard for the same muscle. The studies went up to three; two is a choice of this app.' },
  habitWeeks: { v: 4, id: null, why: 'Weeks that are looked at to find the usual days. A choice of this app.' },
  habitTimes: { v: 3, id: null, why: 'A weekday is a usual one when it was used in this many of those weeks. A choice of this app.' },
  away: { v: 14, id: null, why: 'After more days than this without a workout it is a break and not a missed day. The coach uses the same number.' }
};
export const WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const wdOf = t => (new Date(t).getDay() + 6) % 7, done = (S, a, b) => Object.values(S).filter(s => !s.x && !s.sample && s.t0 >= a && s.t0 < b && C.did(s));
export function usual(S, now = Date.now()) { const n = Array(7).fill(0); for (let w = 1; w <= LIMITS.habitWeeks.v; w++) { const a = monday(now, -w), b = monday(now, 1 - w); for (const d of new Set(done(S, a, b).map(s => wdOf(s.t0)))) n[d]++; } return n.flatMap((x, i) => x >= LIMITS.habitTimes.v ? [i] : []); }
export function hard(ex) { const m = {}; for (const x of ex) { const e = EX[x[0]]; if (e && C.trains(e)) for (const g of main(e)) m[g] = (m[g] || 0) + x[1]; } return m; }
const worked = L => { const m = {}; for (const s of L) for (const x of s.ex) if (!x.x && EX[x.id] && C.trains(EX[x.id])) { const n = C.work(x).length; for (const g of main(EX[x.id])) m[g] = (m[g] || 0) + n; } return m; };
const clash = (a, b) => Object.keys(a).filter(g => a[g] >= LIMITS.hardSets.v && (b[g] || 0) >= LIMITS.hardSets.v);
const pick = (a, k) => k === 0 ? [[]] : a.flatMap((x, i) => pick(a.slice(i + 1), k - 1).map(r => [x, ...r]));

export function missed(o) {
  const { S, plan, now = Date.now() } = o, P = plan?.plan || []; if (!P.length) return null; const W0 = monday(now), today = wdOf(now), days = [...new Set(o.days?.length ? o.days : usual(S, now))].filter(d => d >= 0 && d < 7).sort((a, b) => a - b); if (!days.length) return null;
  const last = Math.max(-Infinity, ...done(S, -Infinity, now + 1).map(s => s.t0)); if (last === -Infinity || daysBetween(last, now) > LIMITS.away.v) return null; // nobody missed anything on the first days or after a break
  const from = o.since ? Math.max(0, daysBetween(W0, o.since)) : 0, was = new Set(done(S, W0, now + 1).map(s => wdOf(s.t0))), due = days.filter(d => d >= from && d < today), late = due.length - [...was].filter(d => d < today).length; if (late <= 0) return null;
  const todo = Math.min(days.filter(d => d >= from).length - was.size, P.length); if (todo <= 0) return null; const free = []; for (let d = today; d < 7; d++) if (!was.has(d)) free.push(d);
  const seq = Array.from({ length: todo }, (_, i) => (((o.dayIx || 0) + i) % P.length + P.length) % P.length), before = worked(done(S, midnight(W0, today - 1), midnight(W0, today))), before2 = worked(done(S, midnight(W0, today - 2), midnight(W0, today - 1))), at = worked(done(S, midnight(W0, today), now + 1)), gap = LIMITS.gap.v, plannedLeft = days.filter(d => d >= today && !was.has(d));
  
  const next1 = k => hard(P[(((o.dayIx || 0) + k) % P.length + P.length) % P.length].ex), G = seq.map(i => hard(P[i].ex)); let best = null; for (let k = Math.min(todo, free.length); k > 0 && !best; k--) for (const c of pick(free, k)) {
    // all hard days in order: what was done on the last two days and today, the new days, and the first day of next week
    const D = [[today - 2, before2], [today - 1, before], [today, at], ...c.map((d, i) => [d, G[i]]), [days[0] + 7, next1(k)]]; let touch = 0, bad = false; for (let i = 0; i < D.length; i++) for (let j = 0; j < D.length; j++) if (D[j][0] - D[i][0] === gap) { const G2 = clash(D[i][1], D[j][1]); touch += G2.length; for (const q of D) if (q[0] - D[j][0] === gap && G2.some(g => (q[1][g] || 0) >= LIMITS.hardSets.v)) bad = true; }
    if (bad) continue; const moved = c.filter(d => !plannedLeft.includes(d)).length, cost = [touch, moved, c.reduce((a, d) => a + d, 0)], i = best ? cost.findIndex((x, i) => x !== best.cost[i]) : 0; if (!best || i >= 0 && cost[i] < best.cost[i]) best = { L: c.map((d, i) => ({ d, ix: seq[i], ex: P[seq[i]].ex.map(x => [...x]) })), cost };
  }
  const week = (best?.L || []).map(x => ({ t: midnight(W0, x.d), wd: x.d, ix: x.ix, name: P[x.ix].name, ex: x.ex, moved: !plannedLeft.includes(x.d) })), later = seq.slice(week.length), twice = [...new Set(week.flatMap((x, i) => i && x.wd - week[i - 1].wd === 1 ? clash(hard(week[i - 1].ex), hard(x.ex)) : []))], day = d => d === today ? 'today' : WD[d];
  const list = a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], say = [week.length ? `${list(week.map(x => `${x.name} ${x.wd === today ? 'today' : 'on ' + day(x.wd)}`))}.` : 'No good day is left this week.', later.length ? `${list(later.map(i => P[i].name))} ${later.length > 1 ? 'come' : 'comes'} first next week.` : '', ''].filter(Boolean).join(' ');
  return { late, week, later, twice, say };
}
