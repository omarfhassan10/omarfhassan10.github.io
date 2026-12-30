// What the log says when its parts are put together. Pure functions: sessions in, numbers and one plain sentence out. No screen, nothing saved, nothing guessed.
//   bodyAt(L, t, unit)      body weight on a day, from the person's own entries L = [{ t, w, u }]. Between two entries a straight line, before the first and after the last the nearest one
//   total(S, o)             all lifts in one line: { state: 'few' | 'up' | 'down' | 'same', pct, lo, hi, line: [{ t, v }], lifts, since, need }. v = percent above the first weeks
//   breaks(S, o)            every stretch of 14 days or more without a workout: { t0, t1, days, first, weeks, state: 'none' | 'back' | 'open' | 'few', say }
//   within(S, L, o)         records in reach. L = [{ id, w, r, sets, kind }] = the next workout as the coach suggests it. Gives [{ id, w, r, k, was, more, say }]
//   words(S, o)             the last 7 days in at most 3 sentences
//   LIMITS                  every number that was chosen
import { EX, NAMES, lowName, main } from './catalog.js';
import * as C from './coach.js';
import * as T from './stats.js';
const DAY = C.DAY, WEEK = 7 * DAY, f = C.fmt, KG = 2.20462;
export const LIMITS = {
  lifts: { v: 2, id: null, why: 'Lifts needed before they are put into one line. A choice of this app.' },
  weeks: { v: 6, id: 'h-trend', why: 'Weeks with training before a change is put in words: the first 3 against the last 3.' },
  own: { v: 3, id: null, why: 'A lift counts from 3 different weeks over at least 3 weeks on, so one try does not move the line. A choice of this app.' },
  form: { v: 1.5, id: 'noise', why: 'Percent by which a whole week can be better or worse for all lifts at once: sleep, food, stress. A careful guess, half of what single lifts differ.' },
  off: { v: 14, id: 'break-loss', why: 'Fewer than 14 days is a rest, not a break.' },
  level: { v: 1.5, id: 'noise', why: 'Percent under the old level that still counts as back: less cannot be told from chance.' },
  reach: { v: 3, id: null, why: 'At most 3 records in reach are shown. A choice of this app.' },
  sure: { v: 1.4, id: 'real-change', why: 'The best of many lifts often looks good by chance. So a single lift is only named when its change is 1.4 times the usual limit.' }
};
const mean = a => a.reduce((x, y) => x + y, 0) / a.length, pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, cap = s => s.charAt(0).toUpperCase() + s.slice(1), pct1 = x => f(Math.round(Math.abs(x)));

// ---- body weight
export const inUnit = (e, unit) => e.u === unit ? e.w : e.u === 'lb' ? e.w / KG : e.w * KG;
export function bodyAt(L, t, unit = 'kg') { if (!L?.length) return null; let a = null, b = null; for (const e of L) if (e.t <= t) { if (!a || e.t > a.t) a = e; } else if (!b || e.t < b.t) b = e; if (!a || !b) return inUnit(a || b, unit); const x = inUnit(a, unit), y = inUnit(b, unit); return x + (y - x) * (t - a.t) / (b.t - a.t); }

// ---- all lifts in one line. Each lift has its own height and each week one common step: ln(estimated max) = lift + week. So a lift that comes or goes does not make the line jump
const list = (S, now) => Object.values(S).filter(s => !s.x && s.t0 <= now && C.did(s)).sort((a, b) => a.t0 - b.t0);
// p.f = the estimate with the reps that were left counted in (stats.js feltMax). Without it somebody who starts with careful weights seems to get stronger while only the sets get harder.
// Tried on made-up lifters whose strength is known: after a year of real gains the total was 4.5% too high without, 1.5% with them (insight_mine/check.mjs).
function cells(S, now, raw) { // lift -> week -> mean of ln(estimated max), without lighter weeks and sore days
  const out = new Map(); out.reps = new Map(); out.blind = new Set(); for (const l of T.lifts(S, 'all', now)) { const w = new Map(); for (const p of l.line) { const v = raw ? p.v : p.f ?? p.v; if (!v || p.soft || p.early && !raw) continue; const k = T.monday(p.t); w.has(k) ? w.get(k).push(Math.log(v)) : w.set(k, [Math.log(v)]); } const ks = [...w.keys()]; if (ks.length < LIMITS.own.v || Math.max(...ks) - Math.min(...ks) < 20 * DAY) continue; out.set(l.id, new Map([...w].map(([k, a]) => [k, mean(a)]))); if (l.line.some(p => p.blind)) out.blind.add(l.id); out.reps.set(l.id, l.line.filter(p => !p.soft && !p.early && p.r).map(p => [T.monday(p.t), p.r])); } return out;
}
function joined(D) { // only lifts that share weeks with each other can be compared. The group of the newest week
  const ids = [...D.keys()], left = new Set(ids), groups = []; while (left.size) { const g = [left.values().next().value], wk = new Set(); left.delete(g[0]); for (let i = 0; i < g.length; i++) { for (const k of D.get(g[i]).keys()) wk.add(k); for (const j of left) if ([...D.get(j).keys()].some(k => wk.has(k))) { g.push(j); left.delete(j); } } for (let more = true; more;) { more = false; for (const j of left) if ([...D.get(j).keys()].some(k => wk.has(k))) { g.push(j); left.delete(j); for (const k of D.get(j).keys()) wk.add(k); more = true; } } groups.push({ g, last: Math.max(...wk) }); } return groups.sort((a, b) => b.last - a.last || b.g.length - a.g.length)[0]?.g || [];
}
function solve(D, ids) { // least squares by turns: the height of the lifts, then the steps of the weeks
  const wk = [...new Set(ids.flatMap(i => [...D.get(i).keys()]))].sort((a, b) => a - b), s = new Map(wk.map(k => [k, 0])), a = new Map(), by = new Map(wk.map(k => [k, []])); for (const i of ids) for (const [k, v] of D.get(i)) by.get(k).push([i, v]);
  for (let n = 0; n < 400; n++) { let d = 0; for (const i of ids) { const M = D.get(i); let t = 0; for (const [k, v] of M) t += v - s.get(k); a.set(i, t / M.size); } for (const k of wk) { const L = by.get(k), x = L.reduce((t, [i, v]) => t + v - a.get(i), 0) / L.length; d = Math.max(d, Math.abs(x - s.get(k))); s.set(k, x); } if (d < 1e-7) break; } return { wk, s };
}
const ends = ({ wk, s }) => mean(wk.slice(-3).map(k => s.get(k))) - mean(wk.slice(0, 3).map(k => s.get(k)));
export function total(S, o = {}) {
  const now = o.now ?? Date.now(), D = cells(S, now); /* first the time, then who can be compared */ if (o.from) for (const [i, M] of [...D]) { for (const k of [...M.keys()]) if (k < T.monday(o.from)) M.delete(k); if (!M.size) D.delete(i); } const ids = D.size ? joined(D) : [], I = ids.filter(i => D.get(i).size), base = { state: 'few', pct: null, line: [], lifts: I.length, ids: I }; if (I.length < LIMITS.lifts.v) return { ...base, need: 'Two lifts with a weight, each in 3 different weeks, and your line starts here.' };
  const Z = solve(D, I), b0 = mean(Z.wk.slice(0, 3).map(k => Z.s.get(k))), line = Z.wk.map(k => ({ t: k, v: (Math.exp(Z.s.get(k) - b0) - 1) * 100 })), n = Z.wk.length, miss = LIMITS.weeks.v - n; if (miss > 0) return { ...base, line, since: Z.wk[0], need: `${pl(miss, 'more week')} and you will see if it goes up.` };
  // how sure: leave out one lift at a time (the lifts do not agree), and a whole week can be good or bad for all of them
  const d = ends(Z), J = I.length > 2 ? I.map(x => { const r = I.filter(i => i !== x), q = solve(D, r); return q.wk.length < 6 ? null : ends(q); }).filter(x => x !== null) : [], m = J.length ? mean(J) : 0, lv = C.levelNow(S, o.level, now), day = T.real([], lv).limit / 100 / 1.96, jk = J.length > 2 ? Math.sqrt((J.length - 1) / J.length * J.reduce((t, x) => t + (x - m) ** 2, 0)) : day / Math.sqrt(I.length / 2), // most lifts without answers to "how hard": sets that only get harder move all of them the same way, so averaging does not help. Then the change must be as big as for a single lift
    mute = I.filter(i => D.blind.has(i)).length * 2 > I.length, bar = T.real([], lv).limit * T.LIMITS.blind.v,
    // the same change of reps in all lifts moves all of them together, because the formula fits some people better at few reps
    ra = I.map(i => { const L = D.reps.get(i) || [], q = (a, z) => L.filter(([k]) => k >= a && k <= z).map(x => x[1]), x = q(Z.wk[0], Z.wk[2]), y = q(Z.wk[n - 3], Z.wk[n - 1]); return x.length && y.length ? mean(y) - mean(x) : null; }).filter(x => x !== null), dr = ra.length ? Math.abs(mean(ra)) : 0,
    se = Math.sqrt(jk ** 2 + 2 / 3 * (LIMITS.form.v / 100) ** 2 + (dr * T.LIMITS.perRep.v / 196) ** 2), k = J.length > 2 ? [0, 0, 0, 4.3, 3.18, 2.78, 2.57, 2.45, 2.36, 2.31][Math.min(9, J.length)] : 2.2, up = x => (Math.exp(x) - 1) * 100;
  return { ...base, line, since: Z.wk[0], state: d - k * se > 0 && (!mute || d * 100 >= bar) ? 'up' : d + k * se < 0 && (!mute || -d * 100 >= bar) ? 'down' : 'same', pct: up(d), lo: up(d - k * se), hi: up(d + k * se), reps: Math.round(dr), Z };
}

// ---- after a break. Not "how much was lost": the first weights back are lighter because the coach says so, so a drop would mostly measure the coach. What can be counted is when the old weights were lifted again
export function breaks(S, o = {}) {
  const now = o.now ?? Date.now(), L = list(S, now), out = []; if (L.length < 2) return out; const D = cells(S, now, 1), /* also the first weeks back: that is what is asked here */ I = joined(D), Z = I.length >= LIMITS.lifts.v ? solve(D, I) : null;
  for (let i = 1; i <= L.length; i++) {
    const a = L[i - 1].t0, b = L[i]?.t0 ?? now, days = T.daysBetween(a, b) - 1; /* full days without a workout */ if (days < LIMITS.off.v) continue; const run = i === L.length, r = { t0: a, t1: run ? null : b, days, state: 'few', first: null, weeks: null, say: '' }; out.push(r); if (run) { r.state = 'now'; r.say = `${pl(days + 1, 'day')} since your last workout.`; continue; } if (!Z) continue;
    const bw = Z.wk.filter(k => k <= T.monday(a) && a - k < 70 * DAY).slice(-3), next = L.findIndex((s, j) => j > i && T.daysBetween(L[j - 1].t0, s.t0) - 1 >= LIMITS.off.v), end = next < 0 ? Infinity : L[next].t0, aw = Z.wk.filter(k => k >= T.monday(b) && k < end); if (bw.length < 2 || !aw.length) continue;
    const old = mean(bw.map(k => Z.s.get(k))), lo = -LIMITS.level.v / 100, v = aw.map(k => Z.s.get(k) - old); r.first = (Math.exp(v[0]) - 1) * 100; const at = v.findIndex(x => x >= lo);
    if (at === 0) { r.state = 'none'; r.say = `${pl(days, 'day')} off. You lifted your old weights again in the first week.`; } else if (at > 0) { r.state = 'back'; r.weeks = Math.round((aw[at] - T.monday(b)) / WEEK); r.say = `${pl(days, 'day')} off. ${cap(r.weeks === 1 ? 'one week' : `${r.weeks} weeks`)} after you came back you lifted your old weights again.`; } else { r.state = 'open'; r.left = (1 - Math.exp(v[v.length - 1])) * 100; r.say = `${pl(days, 'day')} off. ${v.length > 1 ? next >= 0 ? `You were still ${pct1(r.left)}% under your old weights when the next break began.` : `You are ${pct1(r.left)}% under your old weights.` : next >= 0 ? 'Then came the next break.' : 'You are building up again.'}`; }
  } return out.reverse();
}

// ---- records in reach. Asked from the same rule that gives the records (C.records), so what is promised is what comes
export function within(S, L, o = {}) {
  const now = o.now ?? Date.now(), u = ' ' + (o.unit || 'kg'), out = [], seen = new Set(); for (const n of L) {
    const e = EX[n.id]; if (!e || seen.has(n.id) || e.quiet || e.cardio || e.assist || /^(light|back|spare|start|down)$/.test(n.kind) || !(n.r > 0)) continue; seen.add(n.id); const H = C.history(S, n.id, now + 1).filter(h => !h.light && !soft(S, h)); if (H.length < 2) continue; const w = n.w || 0, un = e.time ? 5 : e.dist ? 5 : 1, last = H.slice(0, 3), ask = r => C.records(S, n.id, { id: '?', w, r, t: now }).find(z => ['weight', 'reps', 'time', 'dist'].includes(z.k));
    // what he can do today: the middle of the last 3 days, by the same formula as the estimated max. Without a weight: the best of the last 3 days
    const v = T.median(last.map(h => C.best(h.sets, e)).filter(x => x > 0)), load = C.loadOf(e, { w, t: now }), can = v && load ? 30 * (v / load - 1) : Math.max(0, ...last.flatMap(h => h.sets).filter(q => (q.w || 0) >= w).map(q => q.r)), most = Math.max(n.r, Math.floor(can / un + 1e-6) * un + un); if (e.reps[1] < 12 && !w && !can) continue;
    let r = null, z = null; for (let x = un; x <= Math.min(most, 60); x += un) { z = ask(x); if (z) { r = x; break; } } if (r === null || z.k !== 'weight' && r > Math.max(n.r + 2 * un, 0)) continue; const unit = e.time ? ' s' : e.dist ? ' m' : ' reps', at = w ? ` at ${f(w)}${u}` : '';
    out.push(z.k === 'weight' ? { id: n.id, w, r: n.r, k: 'weight', was: z.was, more: 0, say: `${f(w)}${u}. Your heaviest is ${f(z.was)}${u}.` } : { id: n.id, w, r, k: z.k, was: z.was, more: Math.max(0, r - n.r), say: C.one(`${r}${unit}${at}. Your most is ${z.was}.`) });
  } return out.sort((a, b) => a.more - b.more).slice(0, o.n ?? LIMITS.reach.v);
}
const soft = (S, h) => T.soft(S[h.sid]);

// ---- the last 7 days in words. Every sentence is a fact that can be counted in the log; the three that say most are shown
export function words(S, o = {}) {
  const now = o.now ?? Date.now(), a = T.midnight(now, -6), L = list(S, now), W = L.filter(s => s.t0 >= a), u = ' ' + (o.unit || 'kg'), lv = C.levelNow(S, o.level, now), out = [], add = (k, score, say, id) => out.push({ k, score, say, id }); if (!L.length) return [];
  const nm = id => lowName(EX[id]), z = L[L.length - 1]; if (!W.length) return [{ k: 'none', score: 1, say: `No workout in the last 7 days. The last one was ${pl(T.daysBetween(z.t0, now), 'day')} ago.` }];
  const age = T.daysBetween(L[0].t0, now), past = (n, x) => { const c = []; for (let i = 1; i <= n; i++) { const t1 = T.midnight(now, 1 - 7 * i), t0 = T.midnight(now, 1 - 7 * (i + 1)); if (t0 >= T.midnight(L[0].t0)) c.push(x(t0, t1)); } return c; };
  // records
  const R = T.latest(S, 9999, now).filter(r => r.t >= a), byDay = new Set(R.map(r => r.id)); if (R.length) { const g = r => r.k === 'help' ? .01 : r.was ? r.now / r.was - 1 : 0, b = R.filter(r => ['orm', 'weight', 'reps', 'time', 'dist'].includes(r.k) && r.was > 0).sort((x, y) => (y.k === 'weight') - (x.k === 'weight') || g(y) - g(x))[0]; if (b) { const val = b.k === 'orm' ? `an estimated max of ${f(Math.round(b.now * 2) / 2)}${u}` : b.k === 'weight' ? `${f(b.now)}${u}${C.SHARE[b.id] ? ' extra' : ''}, before ${f(b.was)}${u}` : b.k === 'reps' ? C.one(`${b.now} reps${b.w ? ` at ${f(b.w)}${u}` : ''}`) : `${f(b.now)}${b.k === 'time' ? ' seconds' : ' metres'}`; add('records', 80, byDay.size === 1 ? `A record in ${nm(b.id)}: ${val}.` : `Records in ${byDay.size} exercises. One of them: ${nm(b.id)}, ${val}.`, b.id); } }
  // all lifts together, last 3 months
  const t3 = total(S, { now, level: o.level, from: T.midnight(now, -90) }); if (t3.state === 'up' || t3.state === 'down') add('total', 62, `All your lifts together are ${pct1(t3.pct)}% ${t3.state === 'up' ? 'up' : 'down'} in ${pl(Math.max(1, Math.round((now - t3.since) / WEEK)), 'week')}.`);
  // one lift that clearly changed, done in these days
  const here = new Set(W.flatMap(s => s.ex.filter(x => !x.x && C.work(x).length).map(x => x.id))), ch = T.lifts(S, 'm3', now, lv).filter(l => here.has(l.id) && (l.real.state === 'up' || l.real.state === 'down') && Math.abs(l.real.pct) >= l.real.limit * LIMITS.sure.v).sort((x, y) => Math.abs(y.real.pct) - Math.abs(x.real.pct))[0]; if (ch) add('lift', 58, `${cap(nm(ch.id))} is ${pct1(ch.real.pct)}% ${ch.real.pct > 0 ? 'up' : 'lower'} in ${pl(Math.max(3, Math.round((ch.real.t1 - ch.real.t0) / WEEK)), 'week')}. That is more than normal ups and downs.`, ch.id);
  // muscles: most in 8 weeks, or left out
  const m0 = C.muscles(S, a, now + 1).m, M = past(8, (x, y) => C.muscles(S, x, y).m); if (M.length >= 4) {
    const hi = C.BIG.map(g => ({ g, n: m0[g] || 0, mx: Math.max(...M.map(m => m[g] || 0)) })).filter(x => x.mx > 0 && x.n >= x.mx + 3).sort((x, y) => y.n / y.mx - x.n / x.mx)[0]; if (hi) add('most', 55, `${NAMES[hi.g]}: ${f(hi.n)} sets, the most in ${M.length + 1} weeks.`);
    const last = {}; for (const s of L) for (const x of s.ex) if (!x.x && EX[x.id] && C.trains(EX[x.id]) && C.work(x).length) for (const g of main(EX[x.id])) last[g] = s.t0; const lo = C.BIG.filter(g => last[g] && T.daysBetween(last[g], now) > 9 && M.slice(0, 5).filter(m => m[g] > 0).length >= 3).map(g => ({ g, d: T.daysBetween(last[g], now) })).sort((x, y) => y.d - x.d)[0]; if (lo) add('left', 66, `${NAMES[lo.g]}: no set of their own for ${lo.d} days.`.replace(/^(Chest|Front shoulders|Middle back|Lower back)(.*)their own/, (q, g, r) => /back|Chest/.test(g) ? `${g}${r}its own` : q)); }
  // how often
  const nW = W.length, P = past(8, (x, y) => L.filter(s => s.t0 >= x && s.t0 < y).length), usual = P.length >= 3 ? T.median(P) : null; if (usual !== null && Math.abs(nW - usual) >= 1) add('often', 45 + 5 * Math.min(3, Math.abs(nW - usual)), `${pl(nW, 'workout')} in 7 days. Usually it is ${f(usual)}.`); const goal = o.goal || 0; if (goal) { let k = 0, t = T.monday(now); const cnt = (x, y) => new Set(L.filter(s => s.t0 >= x && s.t0 < y).map(s => C.dayKey(s.t0))).size; /* days, as on Today */ if (cnt(t, now + 1) >= goal) k++; for (let i = 1; cnt(T.monday(now, -i), T.monday(now, 1 - i)) >= goal; i++) k++; if (k >= 4) add('row', 50 + Math.min(12, k / 2), `${k} weeks in a row with ${pl(goal, 'training day')} or more.`); }
  // how hard
  const eff = L => { const h = L.flatMap(s => s.ex.filter(x => !x.x && EX[x.id] && C.trains(EX[x.id])).flatMap(x => C.work(x))).map(C.feelOf).filter(Boolean); return { n: h.length, hard: h.filter(x => x >= 4).length / (h.length || 1) }; }, e1 = eff(W), e0 = eff(L.filter(s => s.t0 < a && s.t0 >= T.midnight(now, -62))); if (e1.n >= 12 && e0.n >= 30 && Math.abs(e1.hard - e0.hard) >= .25) add('hard', 48, `In ${Math.round(e1.hard * 100)}% of your sets you had nothing left. Before it was ${Math.round(e0.hard * 100)}%.`);
  // a break that has just ended, a record in reach
  const br = breaks(S, { now })[0]; if (br && br.t1 && now - br.t1 < 35 * DAY && br.state !== 'few') add('break', 64, br.say); for (const g of Object.values(o.goals || {})) if (!g.x && g.done && g.done >= a && EX[g.ex]) add('goal', 90, `You reached your goal in ${nm(g.ex)}.`, g.ex); const n = o.next?.length ? within(S, o.next, { ...o, n: 1 })[0] : null; if (n) add('reach', 40, `Next time in ${nm(n.id)}, a record: ${n.say.charAt(0).toLowerCase() + n.say.slice(1)}`, n.id);
  // always true, for a quiet week
  const hs = C.muscles(S, a, now + 1).sets, min = W.map(T.minutes).filter(x => x !== null).reduce((x, y) => x + y, 0), top = Object.entries(m0).filter(([g]) => C.BIG.includes(g)).sort((x, y) => y[1] - x[1])[0]; add('plain', 20, `${pl(nW, 'workout')}${hs ? ` with ${pl(hs, 'hard set')}` : ''}${min >= 90 ? ` in ${f(Math.round(min / 6) / 10)} hours` : ''}.`); if (top && top[1] >= 3) add('top', 10, `Most sets went to ${NAMES[top[0]].toLowerCase()}: ${f(top[1])}.`); const pick = []; for (const x of out.sort((x, y) => y.score - x.score)) { if (x.id && pick.some(p => p.id === x.id) || x.k === 'plain' && pick.some(p => p.k === 'often') || x.k === 'top' && pick.some(p => p.k === 'most')) continue; pick.push(x); if (pick.length === 3) break; } return pick;
}
