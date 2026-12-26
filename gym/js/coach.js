// The coach. Plain rules on the person's own log, nothing hidden. No network, no guessing.
import { EX, main, help } from './catalog.js';
export const DAY = 864e5, WARM = 'w';
export const round = (x, s) => s ? Math.round(Math.round(x / s) * s * 1000) / 1000 : x;
export const fmt = x => String(Math.round(x * 100) / 100);
export const stepOf = (e, unit) => !e.step ? 0 : e.cardio ? .5 : unit === 'lb' ? (e.kind === 'barbell' || e.kind === 'machine' || e.kind === 'cable' || e.kind === 'body' ? 5 : e.step >= 2 ? 5 : 2.5) : e.step;
export const CFG = { bar: null }; export const barOf = unit => CFG.bar ?? (unit === 'lb' ? 45 : 20);
export const isBar = e => e.kind === 'barbell' && (!e.mode || e.mode === 'weight');
export const isBody = e => e.kind === 'body' || !e.step; // nothing to load, or only extra weight
// sets that train a muscle: not stretching, rolling, drills or cardio machines
export const trains = e => !e.quiet && !e.cardio && e.kind !== 'cardio';
export const unitOf = e => e.cardio ? ' minutes' : e.time ? ' seconds' : e.dist ? ' metres' : ' reps';
// Epley formula: weight x (1 + reps / 30). Only used up to 12 reps, where it is still reasonable.
export const orm = (w, r) => !(w > 0) || !(r > 0) || r > 12 ? 0 : r === 1 ? w : w * (1 + r / 30);
export const work = e => (e.sets || []).filter(s => !s.x && s.k !== WARM && s.r > 0);
// a set that looks like a typing mistake is marked q until the person says it is right. It is saved, but the coach and the records leave it out.
export const sure = e => work(e).filter(s => !s.q);
export function odd(sessions, id, w, r, unit = 'kg') { const e = EX[id], H = history(sessions, id); if (!H.length || e.assist || e.cardio || e.quiet) return null; const all = H.flatMap(h => h.sets), mw = topWeight(all), mr = Math.max(...all.map(s => s.r)); if (w > 0 && mw > 0 && w >= mw * 1.4 && w - mw >= (unit === 'lb' ? 22 : 10)) return { k: 'w', was: mw }; if (!e.time && !e.dist && r > 20 && r >= mr * 2) return { k: 'r', was: mr }; return null; }
export function history(sessions, id, before = Infinity) { // newest first: [{t, sets}]
  const out = []; for (const s of Object.values(sessions)) { if (s.x || s.t0 >= before) continue; const sets = []; for (const e of s.ex) if (e.id === id && !e.x) sets.push(...sure(e)); if (sets.length) out.push({ t: s.t0, sid: s.id, sets }); } return out.sort((a, b) => b.t - a.t);
}
export const topWeight = sets => Math.max(0, ...sets.map(s => s.w || 0));
const least = sets => Math.min(...sets.map(s => s.w || 0)); // for machines that help: less weight is harder
const list = r => r.length > 1 && r.every(x => x === r[0]) ? `${r.length} × ${r[0]}` : r.join(', ');
export const best = sets => Math.max(0, ...sets.map(s => orm(s.w, s.r)));
export function next(sessions, id, o = {}) { // what to do next time, and why
  const e = EX[id], unit = o.unit || 'kg', [lo, hi] = o.reps || e.reps, n = o.sets || 3, now = o.now || Date.now(), st = stepOf(e, unit), H = history(sessions, id, o.before), u = ' ' + unit, body = isBody(e), light = o.light;
  const res = (kind, w, r, why, extra) => { let k = n; if (light && kind !== 'start') { k = Math.max(1, n - 1); if (w > 0) w = Math.max(isBar(e) ? barOf(unit) : st || 1, round(w * .9, st)); why = 'Lighter week: about 10% less weight and one set less. ' + why; } return { kind: light && kind !== 'start' ? 'light' : kind, w, r, sets: k, why, last: H[0] || null, ...extra }; };
  if (!H.length) return res('start', isBar(e) ? barOf(unit) : 0, e.time ? lo : hi, isBar(e) ? `First time. Start with the empty bar (${barOf(unit)}${u}). Add weight slowly until the last reps feel slow but still clean.` : e.time ? `First time. Hold for ${lo} seconds with good form.` : body ? 'First time. Stop while you could still do 2 or 3 more clean reps.' : 'First time. Pick a weight you could lift 2 or 3 more times at the end of the set.');
  const un0 = unitOf(e), P0 = H[1];
  if (e.quiet) return res('hold', 0, H[0].sets[0].r, `Last time: ${list(H[0].sets.map(s => s.r))}${un0}. Do what feels good, and never push into pain.`);
  if (e.cardio) { const z = H[0].sets[0]; return res('repeat', z.w || 0, z.r, `Last time: ${z.r} minutes${z.w ? ` and ${fmt(z.w)} km` : ''}. Do the same, or a few minutes more if it felt easy.`); }
  if (e.assist) { const A = least(H[0].sets), R = H[0].sets.filter(s => (s.w || 0) === A).map(s => s.r), lw = Math.min(...R), t = list(R); if (R.length >= n && lw >= hi) return A > 0 ? res('up', Math.max(0, round(A - st, st)), lo, `You did ${t} with ${fmt(A)}${u} of help. Use less help now: ${fmt(Math.max(0, round(A - st, st)))}${u}.`) : res('hold', 0, hi, `You did ${t} with no help. You are ready for the normal version.`); if (lw < lo && P0 && least(P0.sets) <= A && Math.min(...P0.sets.map(s => s.r)) < lo) return res('down', round(A + st, st), lo, `Two times under ${lo} reps with ${fmt(A)}${u} of help. Take a little more help: ${fmt(round(A + st, st))}${u}.`); return res('repeat', A, Math.max(lo, Math.min(hi, lw + 1)), `You did ${t} with ${fmt(A)}${u} of help. Keep it and add a rep. On this machine, less weight is harder.`); }
  const L = H[0], W = topWeight(L.sets), at = L.sets.filter(s => (s.w || 0) === W), reps = at.map(s => s.r), gap = Math.floor((now - L.t) / DAY), rl = list(reps), un = e.time || e.dist ? un0 : '', rt = rl + un, ad = e.time ? 5 : e.dist ? 5 : 1;
  if (gap > 14 && !e.time && W > 0) { const c = gap > 35 ? .8 : .9; return res('back', Math.max(isBar(e) ? barOf(unit) : st, round(W * c, st)), lo, `Your last time was ${gap} days ago at ${fmt(W)}${u}. Start about ${gap > 35 ? 20 : 10}% lighter and build up again.`); }
  if (!body && !W && st) return res('start', isBar(e) ? barOf(unit) : 0, lo, `You did ${rl} last time, but no weight was saved. Choose a weight you could lift 2 or 3 more times at the end of the set.`);
  if (!st && e.dist) { const mn = Math.min(...reps); return res('up', 0, mn + 5, `You did ${rl} metres last time. Try 5 metres more.`); }
  if (body && !W) { // no extra weight: more reps, later more weight
    const mn = Math.min(...reps), mx = Math.max(...reps); if (e.time) { if (mn >= hi && reps.length >= n) return res('hold', 0, hi, `You held ${rl} seconds. That is the top of the range. Keep it, or choose a harder exercise.`); { const go = Math.min(hi, Math.floor(mn / 5) * 5 + 5); return res('up', 0, go, `You held ${rl} seconds last time. Try ${go} seconds in every set.`); }; }
    if (mn >= hi && reps.length >= n) return st ? res('up', st, lo, `You did ${rl} last time, the top of the ${lo} to ${hi} range. Add ${fmt(st)}${u} and start again at ${lo}.`) : res('hold', 0, hi, `You did ${rl}. That is the top of the range. Go slower, or choose a harder exercise.`);
    return res('repeat', 0, Math.min(hi, mn + 1), `You did ${rl} last time. Try to add one rep to the lowest set.`);
  }
  const full = reps.length >= n, mn = Math.min(...reps), P = H[1], pW = P ? topWeight(P.sets) : null, pr = P ? P.sets.filter(s => (s.w || 0) === pW).map(s => s.r) : [];
  if (full && mn >= hi) { const same = P && pW === W && pr.length >= n && Math.min(...pr) >= hi; return res('up', round(W + st, st), lo, `You did ${rt} at ${fmt(W)}${u} ${same ? 'the last two times' : 'last time'}. That is the top of the ${lo} to ${hi} range, so try ${fmt(round(W + st, st))}${u}.`); }
  if (mn < lo) { const twice = P && pW === W && Math.min(...pr) < lo; if (twice) { const w = Math.max(isBar(e) ? barOf(unit) : st, round(W * .9, st)); return res('down', w, lo, `Two times in a row you were under ${lo}${unitOf(e)} at ${fmt(W)}${u}. Take 10% off and build up again. This is normal.`); } return res('repeat', W, lo, `You did ${rt} at ${fmt(W)}${u}. Stay at this weight and aim for at least ${lo} in every set.`); }
  if (H.length >= 4) { const b = H.slice(0, 4).map(h => best(h.sets)); if (b.every(x => x > 0) && H[0].t - H[3].t > 13 * DAY && Math.max(b[0], b[1], b[2]) <= b[3] * 1.001) return res('down', Math.max(isBar(e) ? barOf(unit) : st, round(W * .9, st)), lo, `No progress in your last 4 sessions of this exercise. Take 10% off for one session, then build up again.`); }
  if (!full) return res('repeat', W, Math.min(hi, mn), `You did ${reps.length} of ${n} sets at ${fmt(W)}${u}. Do all ${n} sets before you add weight.`);
  return res('repeat', W, Math.min(hi, mn + ad), `You did ${rt} at ${fmt(W)}${u}. Stay at this weight and add ${e.time ? '5 seconds' : e.dist ? '5 metres' : 'a rep'}. At ${n} × ${hi} you go up.`);
}
// warm-up steps for barbell lifts
export function warmup(w, unit = 'kg') { const b = barOf(unit), st = unit === 'kg' ? 2.5 : 5; if (w < b * 1.9) return w > b ? [[b, 8]] : []; const out = [[b, 10]]; for (const [f, r] of [[.5, 5], [.7, 3], [.85, 2]]) { const x = round(w * f, st); if (x > out[out.length - 1][0] + st && x < w) out.push([x, r]); } return out; }
// personal records for one new set against everything before it
export function records(sessions, id, set, sid) {
  const prev = []; for (const s of Object.values(sessions)) if (!s.x) for (const e of s.ex) if (e.id === id && !e.x) for (const q of sure(e)) if (q !== set && q.id !== set.id && q.t <= set.t) prev.push(q); const e = EX[id], out = [], w = set.w || 0; if (!prev.length || set.k === WARM || set.q || e.quiet) return [];
  if (e.cardio) { const d = topWeight(prev), t = Math.max(...prev.map(q => q.r)); if (w > d && d > 0) out.push({ k: 'far', was: d, now: w }); else if (set.r > t) out.push({ k: 'long', was: t, now: set.r }); return out; }
  if (e.assist) { const m = least(prev); if (w < m && set.r >= 5) out.push({ k: 'help', was: m, now: w }); else { const p = prev.filter(q => (q.w || 0) <= w), t = p.length ? Math.max(...p.map(q => q.r)) : 0; if (p.length && set.r > t) out.push({ k: 'reps', was: t, now: set.r, w }); } return out; }
  if (e.dist || (e.time && w)) { const mw = topWeight(prev); if (w > mw) out.push({ k: 'weight', was: mw, now: w }); else { const p = prev.filter(q => (q.w || 0) >= w), t = p.length ? Math.max(...p.map(q => q.r)) : 0; if (p.length && set.r > t) out.push({ k: e.time ? 'time' : 'dist', was: t, now: set.r }); } return out; }
  if (e.time) { const m = Math.max(...prev.map(q => q.r)); if (set.r > m) out.push({ k: 'time', was: m, now: set.r }); return out; }
  const mw = topWeight(prev); if (w > mw) out.push({ k: 'weight', was: mw, now: w }); const mo = best(prev), o = orm(w, set.r); if (mo > 0 && o > mo + 1e-6) out.push({ k: 'orm', was: mo, now: o }); const same = prev.filter(q => (q.w || 0) >= w), mr = same.length ? Math.max(...same.map(q => q.r)) : 0; if (same.length && set.r > mr) out.push({ k: 'reps', was: mr, now: set.r, w }); return out;
}
export function bests(sessions) { const out = {}; for (const s of Object.values(sessions).filter(s => !s.x).sort((a, b) => a.t0 - b.t0)) for (const e of s.ex) if (!e.x && EX[e.id]) for (const q of sure(e)) { const b = out[e.id] ||= { w: 0, orm: 0, r: 0 }, X = EX[e.id]; if ((q.w || 0) > b.w) { b.w = q.w; b.wr = q.r; b.wt = q.t; } const o = X.time || X.dist || X.cardio || X.assist ? 0 : orm(q.w, q.r); if (o > b.orm) { b.orm = o; b.ow = q.w; b.or = q.r; b.ot = q.t; } if (!q.w && q.r > b.r) { b.r = q.r; b.rt = q.t; } } return out; }
// sets per muscle: a main muscle gets 1 for each set, a helping muscle gets a half
export function muscles(sessions, from, to = Infinity) { const m = {}; let sets = 0; for (const s of Object.values(sessions)) if (!s.x && s.t0 >= from && s.t0 < to) for (const e of s.ex) if (!e.x && EX[e.id] && trains(EX[e.id])) { const n = work(e).length; sets += n; if (n) { for (const g of main(EX[e.id])) m[g] = (m[g] || 0) + n; for (const g of help(EX[e.id])) m[g] = (m[g] || 0) + n / 2; } } return { m, sets }; }
export const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function weeks(sessions, n = 12, now = Date.now()) { // rolling 7-day blocks that end today
  const end = new Date(now); end.setHours(24, 0, 0, 0); const E = end.getTime(), out = Array.from({ length: n }, () => new Set()); for (const s of Object.values(sessions)) { if (s.x || !s.ex.some(e => !e.x && work(e).length)) continue; const k = Math.floor((E - s.t0) / (7 * DAY)); if (k >= 0 && k < n) out[n - 1 - k].add(dayKey(s.t0)); } return out.map(x => x.size); }
export function needsLight(sessions, now = Date.now()) { const w = weeks(sessions, 7, now); return w.slice(0, 6).every(x => x >= 2); }
export function trend(sessions, id) { return history(sessions, id).map(h => ({ t: h.t, sid: h.sid, v: trendOf(EX[id], h.sets), sets: h.sets })).reverse(); }
// what the line in the chart shows: help left, kilometres or minutes, seconds, metres, or the estimated one-rep max
export const trendKind = (e, all) => e.assist ? 'help' : e.cardio ? (all.some(s => s.w) ? 'km' : 'min') : e.time ? 'time' : e.dist ? 'dist' : best(all) ? 'orm' : 'reps';
const trendOf = (e, sets) => e.assist ? least(sets) : e.cardio ? topWeight(sets) || Math.max(...sets.map(s => s.r)) : e.time || e.dist || !best(sets) ? Math.max(...sets.map(s => s.r)) : best(sets);
export const volume = s => s.ex.filter(e => !e.x && EX[e.id] && !EX[e.id].time && !EX[e.id].dist && !EX[e.id].cardio && !EX[e.id].assist && !EX[e.id].quiet).reduce((a, e) => a + work(e).reduce((b, q) => b + (q.w || 0) * q.r * (EX[e.id]?.kind === 'dumbbell' && !EX[e.id].one ? 2 : 1), 0), 0);
