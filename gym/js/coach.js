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
// How hard was it: 1 easy (4 or more reps left), 2 good (2 or 3), 3 hard (1), 4 nothing left. A set to failure counts as nothing left.
export const FEEL = [['', ''], ['Easy', '4+ left'], ['Good', '2-3 left'], ['Hard', '1 left'], ['Nothing', 'left']], feelText = h => h === 4 ? 'Nothing left' : FEEL[h]?.[0] || '';
export const feelOf = s => s ? s.f ? 4 : s.h || 0 : 0;
// Drops belong to the set above them. A set with drops is one hard set. Its drops add to the kilos lifted, never to records, the estimated max or the coach's next weight.
export const dropKg = (s, two = 1) => (s.d || []).reduce((a, z) => a + z.w * z.r * two, 0);
// lifts where a missed rep can hold the person under the bar
export const pins = e => /^(barbell|smith|ezbar)$/.test(e.kind) && /squat(?!-clean)|bench|good-morning|lunge|step-up|skull|lying-triceps|jm-press|thruster|(floor|spoto|pin|board|larsen|close-grip|overhead|push|incline|decline|barbell|shoulder|z)-press/.test(e.id);
export const pinLine = e => e.kind === 'smith' ? 'Set the stops first, so the bar cannot come down on you.' : /squat|lunge|step-up|good-morning/.test(e.id) ? 'Set the safety bars just under your lowest point, so you can leave the bar there.' : /overhead|push-press|z-press|thruster|seated-barbell-press/.test(e.id) ? 'Do this inside a rack with the safety bars set, and have room to put the bar down in front of you.' : 'Use safety bars at chest height, or ask someone to spot you, so the bar cannot trap you.';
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
  if (e.assist) { const A = least(H[0].sets), R = H[0].sets.filter(s => (s.w || 0) === A).map(s => s.r), lw = Math.min(...R), t = list(R); if (R.length >= n && lw >= hi) return A > 0 ? res('up', Math.max(0, round(A - st, st)), lo, `You did ${t} with ${fmt(A)}${u} of help. Use less help now: ${fmt(Math.max(0, round(A - st, st)))}${u}.`) : res('hold', 0, hi, `You did ${t} with no help. You are ready for the normal version.`); if (R.length >= n && lw >= lo && A > 0 && feelOf(at1(H[0].sets, A)) === 1) return res('up', Math.max(0, round(A - st, st)), Math.max(lo, lw), `You did ${t} with ${fmt(A)}${u} of help and called it easy. Use less help now: ${fmt(Math.max(0, round(A - st, st)))}${u}.`); if (lw < lo && P0 && least(P0.sets) <= A && Math.min(...P0.sets.map(s => s.r)) < lo) return res('down', round(A + st, st), lo, `Two times under ${lo} reps with ${fmt(A)}${u} of help. Take a little more help: ${fmt(round(A + st, st))}${u}.`); return res('repeat', A, Math.max(lo, Math.min(hi, lw + 1)), `You did ${t} with ${fmt(A)}${u} of help. Keep it and add a rep. On this machine, less weight is harder.`); }
  const L = H[0], W = topWeight(L.sets), at = L.sets.filter(s => (s.w || 0) === W), reps = at.map(s => s.r), gap = Math.floor((now - L.t) / DAY), rl = list(reps), un = e.time || e.dist ? un0 : '', rt = rl + un, h = feelOf([...at].reverse().find(feelOf)), hz = feelOf(at[at.length - 1]) === 1, ad = e.time ? 5 : e.dist ? 5 : 1;
  if (gap > 14 && !e.time && W > 0) { const c = gap > 35 ? .8 : .9; return res('back', Math.max(isBar(e) ? barOf(unit) : st, round(W * c, st)), lo, `Your last time was ${gap} days ago at ${fmt(W)}${u}. Start about ${gap > 35 ? 20 : 10}% lighter and build up again.`); }
  if (!body && !W && st) return res('start', isBar(e) ? barOf(unit) : 0, lo, `You did ${rl} last time, but no weight was saved. Choose a weight you could lift 2 or 3 more times at the end of the set.`);
  if (!st && e.dist) { const mn = Math.min(...reps); return res('up', 0, mn + 5, `You did ${rl} metres last time. Try 5 metres more.`); }
  if (body && !W) { // no extra weight: more reps, later more weight
    const mn = Math.min(...reps), mx = Math.max(...reps); if (e.time) { if (mn >= hi && reps.length >= n) return res('hold', 0, hi, `You held ${rl} seconds. That is the top of the range. Keep it, or choose a harder exercise.`); { const go = Math.min(hi, Math.floor(mn / 5) * 5 + (hz ? 10 : 5)); if (h === 4) return res('repeat', 0, Math.min(hi, mn), `You held ${rl} seconds and had nothing left. Aim for the same again, then add time.`); if (hz) return res('up', 0, go, `You held ${rl} seconds and called it easy. Try ${go} seconds in every set.`); return res('up', 0, go, `You held ${rl} seconds last time. Try ${go} seconds in every set.`); }; }
    if (mn >= hi && reps.length >= n) return st ? res('up', st, lo, `You did ${rl} last time, the top of the ${lo} to ${hi} range. Add ${fmt(st)}${u} and start again at ${lo}.`) : res('hold', 0, hi, `You did ${rl}. That is the top of the range. Go slower, or choose a harder exercise.`);
    if (h === 4) return res('repeat', 0, Math.min(hi, mn), `You did ${rl} last time and had nothing left. Aim for the same reps again, then add one.`); if (hz && mn + 1 < hi) return res('repeat', 0, Math.min(hi, mn + 2), `You did ${rl} last time and called it easy. Try two more reps in the lowest set.`);
    return res('repeat', 0, Math.min(hi, mn + 1), `You did ${rl} last time. Try to add one rep to the lowest set.`);
  }
  const full = reps.length >= n, mn = Math.min(...reps), P = H[1], pW = P ? topWeight(P.sets) : null, pr = P ? P.sets.filter(s => (s.w || 0) === pW).map(s => s.r) : [];
  if (full && mn >= hi) { const same = P && pW === W && pr.length >= n && Math.min(...pr) >= hi, two = round(W + 2 * st, st); if (hz && !e.time && !e.dist && two <= W * 1.1) return res('up', two, lo, `You did ${rt} at ${fmt(W)}${u} and called the last set easy. So take a bigger step: ${fmt(two)}${u}.`); return res('up', round(W + st, st), lo, `You did ${rt} at ${fmt(W)}${u} ${same ? 'the last two times' : 'last time'}. That is the top of the ${lo} to ${hi} range, so try ${fmt(round(W + st, st))}${u}.${h === 4 ? ` You had nothing left, so ${lo} reps at the new weight is plenty.` : ''}`); }
  if (mn < lo) { const twice = P && pW === W && Math.min(...pr) < lo; if (twice) { const w = Math.max(isBar(e) ? barOf(unit) : st, round(W * .9, st)); return res('down', w, lo, `Two times in a row you were under ${lo}${unitOf(e)} at ${fmt(W)}${u}. Take 10% off and build up again. This is normal.`); } return res('repeat', W, lo, `You did ${rt} at ${fmt(W)}${u}. Stay at this weight and aim for at least ${lo} in every set.`); }
  if (full && hz && st && !e.time && !e.dist) return res('up', round(W + st, st), Math.min(hi, Math.max(lo, mn)), `You did ${rt} at ${fmt(W)}${u} and called the last set easy, with 4 or more left. So go up now: ${fmt(round(W + st, st))}${u}.`);
  if (H.length >= 4) { const b = H.slice(0, 4).map(h => best(h.sets)); if (b.every(x => x > 0) && H[0].t - H[3].t > 13 * DAY && Math.max(b[0], b[1], b[2]) <= b[3] * 1.001) return res('down', Math.max(isBar(e) ? barOf(unit) : st, round(W * .9, st)), lo, `No progress in your last 4 sessions of this exercise. Take 10% off for one session, then build up again.`); }
  if (!full) return res('repeat', W, Math.min(hi, mn), `You did ${reps.length} of ${n} sets at ${fmt(W)}${u}. Do all ${n} sets before you add weight.`);
  if (h === 4) return res('repeat', W, mn, `You did ${rt} at ${fmt(W)}${u} and had nothing left. Do the same once more. When it feels a little easier, add ${e.time ? 'time' : e.dist ? 'distance' : 'a rep'}.`);
  return res('repeat', W, Math.min(hi, mn + ad), `You did ${rt} at ${fmt(W)}${u}. Stay at this weight and add ${e.time ? '5 seconds' : e.dist ? '5 metres' : 'a rep'}. At ${n} × ${hi} you go up.${h === 2 ? ' You had 2 or 3 left, so it is there.' : h === 3 ? ' It was hard, so one more in the first set is enough.' : ''}`);
}
const at1 = (sets, w) => [...sets].reverse().find(s => (s.w || 0) === w);
// what the coach answers right after a set: [words, a new weight for the next set or null]
export function reply(e, s, left, unit) {
  const h = feelOf(s), st = stepOf(e, unit), u = ' ' + unit, load = st && s.w > 0 && !e.time && !e.dist; if (h === 1) { if (e.assist && s.w > 0) return left ? [`Easy. You can take less help: ${fmt(Math.max(0, round(s.w - st, st)))}${u}.`, Math.max(0, round(s.w - st, st))] : ['Easy. The next workout uses this.', null]; const w = round((s.w || 0) + st, st); return !left ? ['Easy. The coach uses this for the next workout.', null] : load ? [`Easy, with 4 or more left. You can go up for the next set.`, w] : ['Easy, with 4 or more left. Do a little more in the next set, or go slower.', null]; }
  if (h === 2) return [left ? 'Good. Most sets should feel like this. Keep going the same way.' : 'Good. Most sets should feel like this.', null]; if (h === 3) return [left ? 'Hard, with 1 left. Take the full rest before the next set.' : 'Hard, with 1 left. That was a strong set.', null];
  return [`${s.f ? 'To failure.' : 'Nothing left.'} ${left ? 'Rest longer now. A few reps fewer in the next set is normal.' : 'Next time you repeat this before you go up.'}`, null];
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
// a circuit has no weights and no counted reps, so one work interval counts as half a set for the muscles, and it is never a "hard set"
export function muscles(sessions, from, to = Infinity) { const m = {}; let sets = 0; for (const s of Object.values(sessions)) if (!s.x && s.t0 >= from && s.t0 < to) for (const c of s.c?.ex || []) if (EX[c.id] && c.n && !EX[c.id].quiet && EX[c.id].kind !== 'cardio') { for (const g of main(EX[c.id])) m[g] = (m[g] || 0) + c.n / 2; for (const g of help(EX[c.id])) m[g] = (m[g] || 0) + c.n / 4; } for (const s of Object.values(sessions)) if (!s.x && s.t0 >= from && s.t0 < to) for (const e of s.ex) if (!e.x && EX[e.id] && trains(EX[e.id])) { const n = work(e).length; sets += n; if (n) { for (const g of main(EX[e.id])) m[g] = (m[g] || 0) + n; for (const g of help(EX[e.id])) m[g] = (m[g] || 0) + n / 2; } } return { m, sets }; }
// a workout with something in it: at least one work set, or a circuit
export const did = s => !!s.c?.done || s.ex.some(e => !e.x && work(e).length);
export const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function weeks(sessions, n = 12, now = Date.now()) { // rolling 7-day blocks that end today
  const end = new Date(now); end.setHours(24, 0, 0, 0); const E = end.getTime(), out = Array.from({ length: n }, () => new Set()); for (const s of Object.values(sessions)) { if (s.x || !did(s)) continue; const k = Math.floor((E - s.t0) / (7 * DAY)); if (k >= 0 && k < n) out[n - 1 - k].add(dayKey(s.t0)); } return out.map(x => x.size); }
export function needsLight(sessions, now = Date.now()) { const w = weeks(sessions, 7, now); return w.slice(0, 6).every(x => x >= 2); }
export function trend(sessions, id) { return history(sessions, id).map(h => ({ t: h.t, sid: h.sid, v: trendOf(EX[id], h.sets), sets: h.sets })).reverse(); }
// what the line in the chart shows: help left, kilometres or minutes, seconds, metres, or the estimated one-rep max
export const trendKind = (e, all) => e.assist ? 'help' : e.cardio ? (all.some(s => s.w) ? 'km' : 'min') : e.time ? 'time' : e.dist ? 'dist' : best(all) ? 'orm' : 'reps';
const trendOf = (e, sets) => e.assist ? least(sets) : e.cardio ? topWeight(sets) || Math.max(...sets.map(s => s.r)) : e.time || e.dist || !best(sets) ? Math.max(...sets.map(s => s.r)) : best(sets);
export const volume = s => s.ex.filter(e => !e.x && EX[e.id] && !EX[e.id].time && !EX[e.id].dist && !EX[e.id].cardio && !EX[e.id].assist && !EX[e.id].quiet).reduce((a, e) => a + work(e).reduce((b, q) => b + ((q.w || 0) * q.r + dropKg(q)) * (EX[e.id]?.kind === 'dumbbell' && !EX[e.id].one ? 2 : 1), 0), 0);
// ---- sets per muscle a week. A common guide in strength training, not a law: about 6 to 12 hard sets a week in the first half year, about 10 to 20 later. Fewer workouts a week, fewer sets.
export const BIG = ['chest', 'lats', 'midback', 'fdelt', 'sdelt', 'rdelt', 'biceps', 'triceps', 'abs', 'glutes', 'quads', 'hams', 'calves'];
export function guide(sessions, goal = 3, now = Date.now()) { const T = Object.values(sessions).filter(s => !s.x && did(s)).map(s => s.t0), first = Math.min(now, ...T), w4 = weeks(sessions, 4, now), often = Math.max(goal, Math.round(w4.reduce((a, b) => a + b, 0) / 4)), old = now - first > 182 * DAY && T.length >= 40; return { lo: old ? (often > 2 ? 10 : 8) : often > 2 ? 6 : 4, hi: old ? (often > 2 ? 20 : 14) : often > 2 ? 12 : 10, old, often }; }
export const enough = (n, r) => n < r.lo ? 0 : n <= r.hi ? 1 : 2; // room for more, good, a lot
// the red of the figure says the same: pale under the range, clear red inside it, the deepest red above it
export const tone = (n, r) => n <= 0 ? 0 : n < r.lo ? .2 + .24 * n / r.lo : n <= r.hi ? .7 + .1 * (n - r.lo) / Math.max(1, r.hi - r.lo) : 1;
