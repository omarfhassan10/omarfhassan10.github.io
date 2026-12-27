// "Move first": about five easy minutes before the workout, made from today's exercises. Not counted as sets. No screen, nothing saved.
//
//   moves(ex, o)     ex = [[id, sets, lo, hi]] (today) or a list of ids. o = { hurts, have }
//        gives { list: [{ id, sec, sides }], sec, say } : say = a line only when nothing is left; easy movement first, then movements for the places today's exercises use most. The man has a movement for every one
//   rising(e, w, lo, unit)   the lighter sets before the first work set: [[weight, reps]]. All steps for 6 reps or fewer, one lighter set for more
//   LIMITS
// No still stretches: research says none or at most 30 seconds before lifting, and always movement after them. What hurts is left out.
import { EX } from './catalog.js';
import * as C from './coach.js';
import { can } from './kit.js';
import { load, how } from './joints.js';
export const LIMITS = {
  sec: { v: 300, id: 'c-general', why: 'About 5 minutes. Longer or harder is not better before lifting.' }, first: { v: 90, id: 'c-general', why: 'Easy movement at the start. A choice of this app.' }, each: { v: 35, id: null, why: 'Seconds for one movement. A choice of this app.' },
  heavy: { v: 6, id: 'c-sets', why: 'At 6 reps or fewer all lighter sets stay.' }, one: { v: .6, id: 'c-sets', why: 'For 7 reps or more one lighter set is enough, at about 50 to 75% of the weight.' }, oneReps: { v: 6, id: 'c-sets', why: '3 to 8 reps in that set.' }
};
// [exercise, places it moves, one side at a time]. Only movements the man can show, easy enough for everybody
const EASY = [['march-in-place', ['hip', 'knee', 'ankle']], ['jumping-jack', ['shoulder', 'hip', 'ankle']], ['high-knees', ['hip', 'knee', 'ankle']]];
const MOVES = [['leg-swing-front', ['hip'], 1], ['leg-swing-side', ['hip'], 1], ['bodyweight-squat', ['hip', 'knee', 'ankle']], ['glute-bridge', ['hip', 'lowerback']], ['cat-cow', ['lowerback', 'upperback', 'neck']], ['kneeling-rock-back', ['hip', 'knee', 'ankle']], ['band-pull-apart', ['shoulder', 'upperback']], ['band-external-rotation', ['shoulder']], ['scapular-push-up', ['shoulder', 'upperback', 'wrist']], ['wall-push-up', ['shoulder', 'elbow', 'wrist']], ['bodyweight-calf-raise', ['ankle']], ['bird-dog', ['lowerback', 'hip', 'shoulder'], 1], ['bodyweight-reverse-lunge', ['hip', 'knee', 'ankle'], 1]];
const ok = ([id, places], o) => EX[id]?.anim && can(EX[id], o.have ?? null) && Object.entries(o.hurts || {}).every(([p, h]) => !how(h) || !places.includes(p) && load(EX[id], p) === 0);
export function moves(ex, o = {}) {
  const need = {}; for (const x of ex || []) { const e = EX[Array.isArray(x) ? x[0] : x], n = Array.isArray(x) ? x[1] || 1 : 1; if (!e || e.quiet || e.cardio) continue; for (const p of ['shoulder', 'elbow', 'wrist', 'upperback', 'lowerback', 'hip', 'knee', 'ankle', 'neck']) need[p] = (need[p] || 0) + load(e, p) * n; }
  const list = [], first = EASY.find(m => ok(m, o)) /* the march: jumps are no start for everybody */; let sec = 0; if (first) { list.push({ id: first[0], sec: LIMITS.first.v, sides: 0 }); sec = LIMITS.first.v; }
  const left = { ...need }, L = MOVES.filter(m => ok(m, o)); while (L.length && sec + LIMITS.each.v <= LIMITS.sec.v + 15) { // always the movement that serves the most used place that was served least so far
    const s = m => m[1].reduce((a, p) => a + (left[p] || 0), 0), b = L.reduce((a, m) => s(m) > s(a) ? m : a, L[0]); if (s(b) <= 0) break; L.splice(L.indexOf(b), 1); for (const p of b[1]) left[p] = (left[p] || 0) * .35; const t = b[2] ? Math.ceil(LIMITS.each.v / 10) * 10 + 10 : LIMITS.each.v; list.push({ id: b[0], sec: t, sides: b[2] || 0 }); sec += t; }
  // on the floor first, then standing, so nobody has to get down again
  const floor = x => /^(cat-cow|bird-dog|kneeling-rock-back|glute-bridge|scapular-push-up)$/.test(x.id) ? 0 : 1, rest = list.splice(first ? 1 : 0); list.push(...rest.sort((a, b) => floor(a) - floor(b))); return { list, sec, say: list.length ? null : 'No easy movement here spares the sore place. Start with very light sets.' };
}
export function rising(e, w, lo, unit = 'kg') { if (!(w > 0) || !e.step || e.assist || e.cardio || e.quiet || e.time || e.dist) return []; if (C.isBar(e) && lo <= LIMITS.heavy.v) return C.warmup(w, unit); const st = C.stepOf(e, unit), x = Math.max(C.isBar(e) ? C.barOf(unit) : st, Math.floor(w * LIMITS.one.v / st) * st); return x < w ? [[C.round(x, st), LIMITS.oneReps.v]] : []; }
