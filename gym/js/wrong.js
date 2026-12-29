// Common mistakes as movements. Each one changes the right form of moves.js a little: the lean of the back, a knee, an elbow, the path of the bar.
// The words are in mistakes.js. mod(u, k): u = point of the rep, k = 0..1 how far the mistake has blended in.
import { v3, D, lerp, smooth, rot, ax, X } from './rig.js';
const SG = { L: 1, R: -1 }, S = smooth;
// ---- small tools
const both = (...f) => o => f.reduce((q, g) => ({ ...q, ...g }), o);
export const raise = (r, s, f, p) => { // heel up by the angle p, turning round the ball of the foot
  const an = r.r('foot' + s), bl = r.r('toe' + s), bw = v3(bl.x - an.x, bl.y - an.y, bl.z - an.z), q0 = f.q, q1 = q0.clone().multiply(rot(p, 0, 0)); return { ...f, q: q1, at: f.at.clone().add(bw.clone().applyQuaternion(q0)).sub(bw.applyQuaternion(q1)), toe: (f.toe || 0) + p };
};
const shift = (d, names) => ({ hand: (s, h, up, fwd) => [h.at && !h.wrist ? { ...h, at: h.at.clone().add(d) } : { ...h, wrist: h.wrist?.clone().add(d), at: h.at?.clone().add(d) }, up, fwd], put: (n, p, q) => !names || names.includes(n) ? [p.clone().add(d), q] : [p, q], cable: e => e.clone().add(d) });
const kneesIn = (k = 1, a = .2, b = .8) => (u, w) => ({ leg: (s, f) => { const t = S(u, a, b) * w * k, p = (f.pole || v3(0, 0, 1)).clone(); p.x = lerp(p.x, -SG[s] * .30, t); return { ...f, pole: p }; } });
const heelsUp = (deg = 24, a = .25, b = .85) => (u, w, r) => { const t = S(u, a, b) * w; return { leg: (s, f) => raise(r, s, f, deg * D * t) }; };
const roundBack = (deg = 42, a = .1, b = .7, neck = 14) => (u, w) => ({ torso: t => { const k = S(u, a, b) * w; return { ...t, flex: (t.flex || 0) + deg * D * k, neck: (t.neck || 0) + neck * D * k }; } });
// ---- where the mark sits
const J = (...n) => (b, u) => n.map(([j, r = .1, dx = 0, dy = 0, dz = 0]) => [b.r.p(j).clone().add(v3(dx, dy, dz)), r]);
const T = (...n) => (b, u) => n.map(([bone, y, z, r = .13, x = 0]) => [b.r.lm(bone, v3(x, y, z)), r]);
const KNEES = J(['shL', .115], ['shR', .115]), BACK = T(['sp3', 1.12, -.10, .17], ['sp2', 1.24, -.11, .15]), LOW = T(['sp5', 1.02, -.09, .17]), BARS = (b, u) => [1, -1].map(s => [b.g.bar.p.clone().add(v3(.13 * s, 0, 0)), .12]);

const W0 = n => ({ ref: n });
const W = {
  'back-squat/knees-in': { mod: kneesIn(.72), at: KNEES, look: { az: 8, el: 6 } },
  'back-squat/heels-up': { mod: heelsUp(26), at: J(['footL', .10, 0, -.03, -.03], ['footR', .10, 0, -.03, -.03]), look: { az: 80, el: 4 } },
  'back-squat/round-back': { mod: roundBack(52), at: BACK, look: { az: 100, el: 5 } },
  'bench-press/elbows-out': { mod: (u, w) => { const k = S(u, .1, 1) * w, d = v3(0, .012 * k, -.135 * k), m = shift(d, ['bar']); return { ...m, hand: (s, h, up, fwd) => { const [q, a, f] = m.hand(s, h, up, fwd); return [{ ...q, pole: h.pole.clone().lerp(v3(SG[s] * 1.6, -.9, -.55), k) }, a, f]; } }; }, at: J(['fa0L', .12], ['fa0R', .12]), look: { az: 4, el: 52 } },
  'bench-press/hips-up': { mod: (u, w) => { const k = w * (.35 + .65 * S(u, .1, .7)); return { torso: t => ({ ...t, pitch: t.pitch - 27 * D * k, flex: (t.flex || 0) + 20 * D * k }) }; }, at: (b, u) => [[b.r.p('pelvis').clone().add(v3(0, -.06, 0)), .20]], look: { az: 84, el: 7 } },
  'bench-press/wrists-back': { mod: (u, w) => ({ hand: (s, h, up, fwd) => [{ ...h, ext: lerp(h.ext || 0, 62 * D, w) }, up, fwd] }), at: J(['handL', .10, 0, .03, 0], ['handR', .10, 0, .03, 0]), look: { az: 62, el: 14 }, zoom: .8 },
  'deadlift/round-back': { weight: 60, mod: roundBack(58, 0, .6), at: BACK, look: { az: 84, el: 5 } },
  'deadlift/bar-far': { mod: (u, w) => ({ hinge: o => ({ z: o.z + .19 * S(u, .05, .6) * w }) }), at: (b, u) => [[b.g.bar.p.clone().add(v3(.13, 0, 0)), .12], [b.g.bar.p.clone().add(v3(-.13, 0, 0)), .12]], look: { az: 66, el: 24 }, weight: 60 },
  'deadlift/hips-first': { weight: 60, still: .74, mod: (u, w) => ({ hinge: o => ({ knee: [[0, 4], [.3, lerp(12, 6, w)], [.55, lerp(25, 8, w)], [.78, lerp(52, 14, w)], [1, 80]] }) }), at: J(['pelvis', .20, 0, .03, -.06]), look: { az: 84, el: 5 } },
  'barbell-row/body-swings': { mod: (u, w) => { const k = S(u, 0, .8) * w; return { hinge: o => ({ p2: lerp(o.p2, 24, k), low: lerp(o.low, .69, k) }) }; }, at: LOW, look: { az: 84, el: 5 } },
  'barbell-row/round-back': { mod: roundBack(36, -1, -.5), at: BACK, look: { az: 100, el: 6 } },
  'barbell-curl/back-swings': { mod: (u, w) => { const k = S(u, .1, .7) * w; return { stand: o => ({ pitch: (o.pitch || 0) - 5 * k, flex: (o.flex || 0) - 22 * k, z: (o.z || -.05) + .05 * k }) }; }, at: LOW, look: { az: 84, el: 4 } },
  'barbell-curl/elbows-forward': { mod: (u, w) => { const k = S(u, .3, 1) * w; return shift(v3(0, .10 * k, .12 * k)); }, at: J(['fa0L', .10], ['fa0R', .10]), look: { az: 84, el: 4 } },
  // ---- the same mistake in many exercises
  '*/knees-in': { mod: kneesIn(.72), at: KNEES, look: { az: 8, el: 6 } },
  '*/heels-up': { mod: heelsUp(26), at: J(['footL', .10, 0, -.03, -.03], ['footR', .10, 0, -.03, -.03]), look: { az: 80, el: 4 } },
  '*/round-back': { mod: roundBack(46), at: BACK, look: { az: 98, el: 5 } },
  '*/chest-falls': { mod: (u, w) => ({ torso: t => ({ ...t, pitch: (t.pitch || 0) + 30 * D * S(u, .1, .8) * w }) }), at: T(['sp2', 1.24, .12, .16]), look: { az: 78, el: 5 } },
  '*/front-knee-in': { mod: (u, w) => ({ leg: (s, f) => { if (s !== 'L') return f; const p = (f.pole || v3(0, 0, 1)).clone(); p.x = lerp(p.x, -.62, S(u, .2, .9) * w); return { ...f, pole: p }; } }), at: J(['shL', .12]), look: { az: 14, el: 6 } },
  '*/short-step': { mod: (u, w, r) => ({ leg: (s, f) => { if (s !== 'L') return f; const k = w; f = { ...f, at: f.at.clone().add(v3(0, 0, -.27 * k)) }; return raise(r, s, f, 24 * D * S(u, .3, 1) * k); } }), at: J(['shL', .12]), look: { az: 82, el: 4 } },
  '*/leans-back': { mod: (u, w) => { const k = S(u, .1, .8) * w; return { torso: t => ({ ...t, pitch: (t.pitch || 0) - 7 * D * k, flex: (t.flex || 0) - 24 * D * k, neck: (t.neck || 0) + 8 * D * k }) }; }, at: LOW, look: { az: 84, el: 4 } },
  '*/body-swings': { mod: (u, w) => ({ torso: t => ({ ...t, pitch: (t.pitch || 0) + lerp(16, -24, S(u, 0, .8)) * D * w }) }), at: LOW, look: { az: 86, el: 5 } },
  '*/back-swings': { mod: (u, w) => { const k = S(u, .1, .7) * w; return { stand: o => ({ pitch: (o.pitch || 0) - 5 * k, flex: (o.flex || 0) - 22 * k, z: (o.z ?? -.05) + .05 * k }) }; }, at: LOW, look: { az: 84, el: 4 } },
  '*/elbows-forward': { mod: (u, w) => { const k = S(u, .3, 1) * w; return { arm: (s, ua, f, a, o) => { const q = ax(X, -42 * D * k); return [ua.clone().applyQuaternion(q), f, a, o]; } }; }, at: J(['fa0L', .10], ['fa0R', .10]), look: { az: 84, el: 4 } },
  '*/elbows-out': { mod: (u, w) => { const k = S(u, .1, 1) * w, d = v3(0, 0, -.11 * k); return { hand: (s, h, up, fwd) => [{ ...h, at: h.at.clone().add(d), pole: h.pole.clone().lerp(v3(SG[s] * 1.6, -.8, -.5), k) }, up, fwd] }; }, at: J(['fa0L', .12], ['fa0R', .12]), look: { az: 4, el: 50 } },
  '*/hips-up': W0('hips-up'),
  '*/shrug': { mod: (u, w) => { const up = 24 * D * S(u, .1, .8) * w; return { hand: (s, h, a, f) => [h, a + up, f], arm: (s, ua, f, a, o) => [ua, f, a, { ...o, up: (o.up || 0) + up }] }; }, at: J(['ua0L', .11, -.05, .06, -.02], ['ua0R', .11, .05, .06, -.02]), look: { az: 14, el: 5 } },
  '*/half': { still: 1, mod: (u, w) => ({ u: lerp(u, u * .5, w) }), at: J(['shL', .11], ['shR', .11]), look: { az: 70, el: 5 } },
  '*/half-hang': { still: 0, mod: (u, w) => ({ u: lerp(u, .42 + .58 * u, w) }), at: J(['fa0L', .11], ['fa0R', .11]) },
  '*/hips-sag': { still: 0, mod: (u, w0) => { const w = w0 * lerp(1, .35, u); return { torso: t => ({ ...t, hips: t.hips.clone().add(v3(0, -.125 * w, 0)), pitch: t.pitch - 1 * D * w, flex: (t.flex || 0) - 30 * D * w, neck: (t.neck || 0) + 4 * D * w }) }; }, at: (b) => [[b.r.p('pelvis').clone(), .19]], look: { az: 86, el: 4 } },
  '*/hips-high': { mod: (u, w) => ({ torso: t => ({ ...t, hips: t.hips.clone().add(v3(0, .17 * w, .02 * w)), pitch: t.pitch + 22 * D * w, flex: (t.flex || 0) + 2 * D * w }) }), at: (b) => [[b.r.p('pelvis').clone(), .19]], look: { az: 86, el: 4 } },
  '*/over-arch': { mod: (u, w) => { const k = S(u, .4, 1) * w; return { torso: t => ({ ...t, pitch: t.pitch - 24 * D * k, flex: (t.flex || 0) - 20 * D * k * -1 }) }; }, at: LOW, look: { az: 84, el: 4 } },
  // ---- for one exercise
  'cable-curl/elbows-forward': { ref: 'barbell-curl/elbows-forward' }, 'ez-bar-curl/elbows-forward': { ref: 'barbell-curl/elbows-forward', weight: 20 }, 'ez-bar-curl/back-swings': { ref: '*/back-swings', weight: 20 }, 'rear-delt-fly/round-back': { mod: roundBack(40), at: BACK, look: { az: 82, el: 6 } },
  'bodyweight-squat/chest-falls': { mod: (u, w) => { const k = S(u, .1, .8) * w; return { squat: o => ({ z: (o.z || 0) + .075 * k, f1: 10 * k }) }; }, at: T(['sp2', 1.24, .12, .17]), look: { az: 84, el: 5 } },
  'sumo-squat/chest-falls': { mod: (u, w) => { const k = S(u, .1, .8) * w; return { squat: o => ({ z: (o.z || 0) + .075 * k, f1: 10 * k }) }; }, at: T(['sp2', 1.24, .12, .17]), look: { az: 84, el: 5 } },
  'kettlebell-swing/round-back': { still: 0, mod: (u, w) => roundBack(46)(1 - u, w), at: BACK, look: { az: 98, el: 5 } },
  'romanian-deadlift/bar-far': { mod: (u, w) => ({ hinge: o => ({ z: o.z + .20 * S(u, .1, .7) * w }) }), at: BARS, look: { az: 78, el: 14 } },
  '*/knees-bend': { mod: (u, w) => ({ hinge: o => ({ knee: [[0, 4], [.4, lerp(13, 46, w)], [1, lerp(20, 88, w)]] }) }), at: KNEES, look: { az: 84, el: 5 } },
  'standing-calf-raise/knees-bend': { mod: (u, w) => ({ torso: t => ({ ...t, hips: t.hips.clone().add(v3(0, -.10 * w, -.02 * w)) }) }), at: KNEES, look: { az: 84, el: 4 } },
  'incline-bench-press/wrists-back': W0('wrists-back'), 'close-grip-bench/wrists-back': W0('wrists-back'), 'close-grip-bench/hips-up': W0('hips-up'),
  'incline-bench-press/elbows-out': W0('elbows-out'),
  'overhead-press/bar-forward': { still: .62, mod: (u, w) => shift(v3(0, -.02, .27 * Math.sin(Math.PI * Math.min(1, u * .8)) * w)), at: J(['handL', .12, 0, .03, 0], ['handR', .12, 0, .03, 0]), look: { az: 84, el: 3 } },
  '*/body-lifts': { mod: (u, w) => ({ torso: t => ({ ...t, pitch: t.pitch - 34 * D * S(u, 0, .8) * w }) }), at: T(['sp2', 1.24, .02, .19]), look: { az: 72, el: 6 } },
  'barbell-shrug/elbows-bend': { mod: (u, w) => shift(v3(0, .13 * S(u, 0, .9) * w, .02 * u * w)), at: J(['fa0L', .11], ['fa0R', .11]), look: { az: 20, el: 5 } },
  'pull-up/half-hang': { still: 0, mod: (u, w) => ({ u: lerp(u, .42 + .58 * u, w) }), at: J(['fa0L', .12], ['fa0R', .12]), look: { az: 170, el: 0 } },
  '*/legs-swing': { still: .5, mod: (u, w) => ({ leg: (s, f) => ({ ...f, at: f.at.clone().add(v3(0, .20 * Math.sin(u * Math.PI) * w, .62 * Math.sin(u * Math.PI) * w)) }) }), at: J(['footL', .15], ['footR', .15]), look: { az: 80, el: 0 } },
  'hanging-knee-raise/legs-swing': { still: 1, mod: (u, w) => ({ torso: t => ({ ...t, pitch: (t.pitch || 0) + lerp(26, -34, u) * D * w }) }), at: (b) => [[b.r.p('pelvis').clone(), .20]], look: { az: 84, el: 0 } },
  'lat-pulldown/leans-back': { mod: (u, w) => ({ torso: t => ({ ...t, pitch: t.pitch - 34 * D * S(u, 0, .8) * w }) }), at: T(['sp3', 1.12, -.10, .18]), look: { az: 88, el: 4 } },
  'lat-pulldown/shrug': { mod: (u, w) => ({ hand: (s, h, a, f) => [{ ...h, at: h.at.clone().add(v3(0, .10 * w, 0)) }, a + 26 * D * w, f], put: (n, p, q) => [p.clone().add(v3(0, .10 * w, 0)), q], cable: e => e.clone().add(v3(0, .10 * w, 0)) }), at: J(['ua0L', .12, -.05, .06, -.02], ['ua0R', .12, .05, .06, -.02]), look: { az: 168, el: 4 } },
  'seated-cable-row/shrug': { mod: (u, w) => ({ hand: (s, h, a, f) => [h, a + 28 * D * w, f] }), at: J(['ua0L', .12, -.04, .07, -.02], ['ua0R', .12, .04, .07, -.02]), look: { az: 140, el: 8 } },
  'machine-row/shrug': { mod: (u, w) => ({ hand: (s, h, a, f) => [h, a + 28 * D * w, f] }), at: J(['ua0L', .12, -.04, .07, -.02], ['ua0R', .12, .04, .07, -.02]), look: { az: 150, el: 8 } },
  'one-arm-row/twists': { mod: (u, w) => ({ torso: t => ({ ...t, twist: (t.twist || 0) + 46 * D * S(u, .1, .9) * w }) }), at: T(['sp1', 1.36, .06, .19]), look: { az: 40, el: 6 } },
  '*/elbows-drift': { still: .25, mod: (u, w) => { const k = (1 - S(u, .15, 1)) * w; return { arm: (s, ua, f, a, o) => [ua.clone().applyQuaternion(ax(X, -46 * D * k)), f, a, o] }; }, at: J(['fa0L', .11], ['fa0R', .11]), look: { az: 100, el: 4 } },
  'triceps-pushdown/elbows-drift': { still: .25, mod: (u, w) => { const k = (1 - S(u, .15, 1)) * w; return shift(v3(0, .03 * k, .15 * k)); }, at: J(['fa0L', .11], ['fa0R', .11]), look: { az: 100, el: 4 } },
  '*/elbows-wide': { mod: (u, w) => ({ hand: (s, h, up, f) => [{ ...h, pole: h.pole.clone().lerp(v3(SG[s] * 1.7, .2, .05), S(u, 0, .7) * w) }, up, f] }), at: J(['fa0L', .11], ['fa0R', .11]), look: { az: 6, el: 6 } },
  'skull-crusher/elbows-wide': { mod: (u, w) => ({ hand: (s, h, up, f) => [{ ...h, pole: h.pole.clone().lerp(v3(SG[s] * 1.7, .5, .3), S(u, 0, .7) * w) }, up, f] }), at: J(['fa0L', .11], ['fa0R', .11]), look: { az: 4, el: 38 } },
  'leg-press/hips-roll': { mod: (u, w) => { const k = S(u, .45, 1) * w; return { torso: t => ({ ...t, pitch: t.pitch - 24 * D * k, flex: (t.flex || 0) + 34 * D * k }) }; }, at: (b) => [[b.r.p('pelvis').clone().add(v3(0, -.03, -.02)), .20]], look: { az: 86, el: 5 } },
  'leg-press/knees-in': { mod: (u, w) => ({ leg: (s, f) => { const t = S(u, .2, .9) * w, p = f.pole.clone(); p.x = lerp(p.x, -SG[s] * .55, t); return { ...f, pole: p }; } }), at: KNEES, look: { az: 158, el: 42 } },
  'leg-extension/leans-back': { mod: (u, w) => { const k = S(u, 0, .8) * w; return { torso: t => ({ ...t, hips: t.hips.clone().add(v3(0, .05 * k, .02 * k)), pitch: t.pitch - 12 * D * k, flex: (t.flex || 0) - 12 * D * k }) }; }, at: (b) => [[b.r.p('pelvis').clone(), .19]], look: { az: 84, el: 5 } },
  'crunch/neck-pull': { mod: (u, w) => { const k = S(u, 0, .6) * w; return { torso: t => ({ ...t, flex: t.flex * (1 - .5 * k), flexUp: (t.flexUp || 0) * (1 - .4 * k), neck: t.neck + 40 * D * k, head: (t.head || 0) + 20 * D * k }) }; }, at: (b) => [[b.r.p('neck').clone().lerp(b.r.p('head'), .7), .15]], look: { az: 78, el: 8 } },
  '*/back-arch': { mod: (u, w) => { const k = (u < 0 ? 0 : 1) * w; return { torso: t => ({ ...t, flex: (t.flex || 0) - 34 * D * k, pitch: t.pitch + 25 * D * k }) }; }, at: LOW, look: { az: 86, el: 4 } },
  'lying-leg-raise/back-arch': { still: 0, mod: (u, w) => { const k = (1 - S(u, 0, .6)) * w; return { torso: t => ({ ...t, flex: (t.flex || 0) - 34 * D * k, pitch: t.pitch + 25 * D * k }) }; }, at: LOW, look: { az: 86, el: 4 } },
  'push-up/half': { still: 1, mod: (u, w) => ({ u: lerp(u, u * .45, w) }), at: J(['fa0L', .11], ['fa0R', .11]), look: { az: 80, el: 6 } },
  'knee-push-up/half': { still: 1, mod: (u, w) => ({ u: lerp(u, u * .45, w) }), at: J(['fa0L', .11], ['fa0R', .11]), look: { az: 80, el: 6 } },
  'dip/half': { still: 1, mod: (u, w) => ({ u: lerp(u, u * .4, w) }), at: J(['fa0L', .11], ['fa0R', .11]), look: { az: 74, el: 4 } },
  'seated-dumbbell-press/half': { still: 1, mod: (u, w) => ({ u: lerp(u, u * .45, w) }), at: J(['fa0L', .11], ['fa0R', .11]), look: { az: 20, el: 4 } },
  'standing-calf-raise/half': { still: 1, mod: (u, w) => ({ u: lerp(u, .30 + u * .25, w) }), at: J(['footL', .11], ['footR', .11]), look: { az: 74, el: 3 }, zoom: 1 },
  'hip-thrust/half': { still: 1, mod: (u, w) => ({ u: lerp(u, u * .5, w) }), at: (b) => [[b.r.p('pelvis').clone(), .19]], look: { az: 80, el: 5 } },
  'glute-bridge/half': { still: 1, mod: (u, w) => ({ u: lerp(u, u * .45, w) }), at: (b) => [[b.r.p('pelvis').clone(), .19]], look: { az: 84, el: 5 } },
};
// an exercise may use the mistake of a relative; what is given in USE wins over the original
const USE = {};
export function WRONG(id, name) { const k = USE[id + '/' + name]; let w = W[id + '/' + name] || W['*/' + name]; if (w?.ref) w = { ...W[w.ref.includes('/') ? w.ref : 'bench-press/' + w.ref], ...w }; return w ? { ...w, ...(k || {}) } : null; }
export const marks = (w, b, u) => w.at(b, u);
