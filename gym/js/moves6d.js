// Corrections after comparing with videos of real people (cardio, mobility, stretch, roller, band). Loaded last. fix(id, hooks): the old movement runs and single things are changed on the way.
import { Q4, v3, X, Y, Z, D, clamp, lerp, smooth, ax, rot } from './rig.js';
import { MOVES, SG, UP, sideDir, ease } from './moves.js';
import { L, line, loop, swingArms, RUN } from './moves4d.js';
import { BUILD } from './gear.js';
import { BIKES, ELL } from './gear4d.js';
export const OLD = {}; // the movements as they were, for the pictures before and after
const LR = ['L', 'R'], PI2 = 2 * Math.PI, both = f => { for (const s of LR) f(s, SG[s]); };
const swap = (o, n, f) => { const own = Object.prototype.hasOwnProperty.call(o, n), was = o[n]; o[n] = (...a) => f(was.bind(o), a); return () => { if (own) o[n] = was; else delete o[n]; }; };
function fix(ids, H) { for (const id of ids.split(' ')) { const m = MOVES[id], old = m.pose; OLD[id] = old;
  m.pose = (b, u) => { const r = b.r, back = []; if (H.torso) back.push(swap(r, 'torso', (f, [t]) => { const n = H.torso(t, u, b); if (b.t === t) b.t = n; return f(n); })); if (H.hand) back.push(swap(r, 'hand', (f, [s, h, up = 0, fw = 0]) => f(...H.hand(s, h, up, fw, u, b)))); if (H.arm) back.push(swap(b, 'arm', (f, [s, a, c, d, o = {}]) => f(...H.arm(s, a, c, d, o, u, b)))); if (H.leg) back.push(swap(r, 'leg', (f, [s, g]) => f(s, H.leg(s, g, u, b))));
    try { old(b, u); } finally { while (back.length) back.pop()(); } H.after?.(b, u); }; } }

// ---------------------------------------------------------------- cardio machines: the bars were too near, so the elbows were bent like in a curl. Real riders reach forward with almost straight arms
// and the saddle was too low: at the lowest pedal the knee is only a little bent (25 to 35 degrees), not 60
// (the machines themselves: gear4d.js)
const to = (x, y, z) => (s, h, up, fw) => [s, { ...h, at: v3(SG[s] * x, y, z) }, up, fw];
fix('stationary-bike', { hand: to(.185, 1.18, .36) });
fix('spin-bike', { hand: to(.19, 1.05, .60), torso: t => ({ ...t, pitch: 39 * D }) });
fix('recumbent-bike', { hand: (s, h, up, fw) => [s, { ...h, at: h.at.clone().add(v3(0, 0, -.05)) }, up, fw] });
fix('outdoor-cycling', { torso: t => ({ ...t, pitch: 31 * D }) });
// handles that swing: one arm almost straight at chest height, the other bent beside the ribs. P = axis, a0 = old angle of the grip, k = share of the old swing, g = new grip, ax = its direction
const swing = (P, a0, k, g, dir) => (s, h, up, fw) => { const d = h.at.clone().sub(P), q = rot((Math.atan2(d.z, d.y) - a0) * k, 0, 0); return [s, { ...h, at: v3(SG[s] * g.x, g.y, g.z).applyQuaternion(q).add(P), axis: v3(-SG[s] * .06, 1, dir).applyQuaternion(q) }, up, fw * .6]; };
fix('air-bike', { hand: swing(v3(0, .36, .075), Math.atan2(.077, .90), .75, v3(.26, .97, .23), -.13), after: b => { b.g.bike.h *= .75; } });
fix('elliptical', { hand: swing(v3(0, .50, .24), Math.atan2(.010, .845), .62, v3(.284, .99, .15), -.05), after: b => { b.g.ell.h *= .62; } });
// hands on the front of the rails, not beside the hips with the elbows behind the back
fix('stair-climber', { hand: (s, h, up, fw) => [s, { ...h, at: v3(SG[s] * .33, 1.186, .50), pole: v3(SG[s] * .5, -1, -.2) }, up, fw] });
fix('jump-rope double-under', { arm: (s, u, f, a, o) => [s, u, v3(SG[s] * .62, -.80, .52).add(v3(f.x - SG[s] * .70, f.y + .40, f.z - .60)), a, o] });

// ---------------------------------------------------------------- on the spot: real people RUN here (one foot lands while the other is still up, always on the front of the foot). Ours marched on a flat foot
// foot that stands on its ball at z = zb with the heel up by r degrees: where the ankle is
const onBall = (r, zb, y = 0) => v3(0, y, zb).add(v3(0, .069, -.134).applyQuaternion(rot(r * D, 0, 0)));
const C = .36, spot = (id, sec, n, o, m) => L(id, sec * n, (b, ph) => { const t = (ph * n) % 1, S = b.r.side.L, sw = Math.cos(PI2 * (t - .18)), hy = loop(t * 2 % 1, [[0, .888], [.34, .868], [.72, .896], [.86, .906]]);
  b.torso({ hips: v3(.012 * sw, hy, -.02), pitch: o.lean * D, yaw: 4 * D * sw, twist: -8 * D * sw, roll: 1.5 * D * sw, neck: -o.lean * .6 * D });
  both((s, sg) => { const h = (t + (sg < 0 ? .5 : 0)) % 1, x = sg * .075, zb = .055, hp = b.r.at('pelvis', b.r.r('th0' + s)), kn = (th, sk) => [hp.z + S.c * Math.sin(th * D) - S.d * Math.sin(sk * D), hp.y - S.c * Math.cos(th * D) - S.d * Math.cos(sk * D)]; let a, r, toe;
    if (h < C) { r = line(h / C, [[0, 26], [.35, 14], [.6, 16], [1, 42]]); a = onBall(r, zb); toe = r; }
    else { const k = (h - C) / (1 - C), A = onBall(42, zb), B = onBall(26, zb), K = o.keys.map(q => [q[0], ...kn(q[1], q[2]), q[3]]), e = i => line(k, [[0, i ? A.y : A.z], ...K.map(q => [q[0], q[1 + i]]), [1, i ? B.y : B.z]], i ? .4 : -.1, i ? -.5 : .1); a = v3(0, e(1), e(0)); r = line(k, [[0, 42], ...K.map(q => [q[0], q[3]]), [1, 26]]); toe = lerp(42, 0, smooth(k, 0, .25)) + 26 * smooth(k, .8, 1); }
    a.x = x; b.footAt(s, a, rot(r * D, 2 * sg * D, 0), v3(sg * .05, .1, 1), Math.max(0, toe) * D); });
  swingArms(b, Math.cos(PI2 * (t - .18)), { ...RUN, arm: o.arm, elbow: [92, 100] }); b.legW = 1; }, { loops: n, still: [.10 / n, .60 / n], gear: b => [], ...m });
spot('high-knees', .60, 8, { lean: 3, arm: [-40, 34], keys: [[.22, 40, 62, 44], [.42, 84, 32, 18], [.56, 95, 6, 2], [.74, 66, 2, 2], [.90, 30, 6, 16]] }, { look: { az: 60, el: 4 }, cues: [[0, .33, 'knee', 'Knees up to hip height'], [.34, .66, 'foot', 'Land on the front of the foot'], [.67, 1, 'hand', 'Quick arms']] });
spot('butt-kicks', .64, 8, { lean: 6, arm: [-34, 20], keys: [[.24, 6, 78, 84], [.44, 14, 116, 122], [.58, 17, 112, 118], [.76, 14, 62, 62], [.90, 11, 24, 32]] }, { look: { az: 72, el: 4 }, cues: [[0, .33, 'heel', 'Heels up to the bottom'], [.34, .66, 'knee', 'Knees point down'], [.67, 1, 'foot', 'Land softly on the front of the foot']] });
// jumping jack: two real jumps in one repetition, landing on the front of the feet with soft knees; the hands meet over the head with slightly bent elbows
L('jumping-jack', 1.04 * 5, (b, ph) => { const n = 5, t = (ph * n) % 1, S = b.r.side.L, h = t * 2 % 1, wide = t < .5 ? smooth(t, .10, .36) : 1 - smooth(t, .60, .86), air = h > .20 && h < .72 ? 4 * ((h - .20) / .52) * (1 - (h - .20) / .52) : 0, x = lerp(.075, .40, wide), y = .070 * air, r = loop(h, [[0, 6], [.10, 8], [.20, 34], [.45, 30], [.72, 22], [.84, 5]]), kn = loop(h, [[0, 20], [.08, 24], [.20, 9], [.45, 13], [.72, 12], [.88, 26]]), A = onBall(r, .10), len = Math.sqrt(S.c * S.c + S.d * S.d + 2 * S.c * S.d * Math.cos(kn * D)), hy = y + A.y + Math.sqrt(len * len - (x - .088) ** 2) + b.r.r('pelvis').y - b.r.r('th0L').y;
  b.torso({ hips: v3(0, b.r.ky ? hy : hy, -.02 - .02 * smooth(kn, 12, 26)), pitch: (3 + kn * .16) * D, flex: 1 * D, neck: -3 * D }); both((s, sg) => { b.footAt(s, onBall(r, .10, y).add(v3(sg * x, 0, 0)), rot(0, sg * (4 + 10 * wide) * D, 0).multiply(rot(r * D, 0, 0)), v3(sg * (.05 + .5 * wide), .1, 1), r * D);
    const q = t < .5 ? smooth(t, .05, .42) : 1 - smooth(t, .53, .93), a = lerp(10, 158, q) * D, e = lerp(12, 40, q) * D * 1, u = v3(sg * Math.sin(a), -Math.cos(a), .12), f = v3(sg * Math.sin(a + e * (q > .5 ? 1 : 1)), -Math.cos(a + e), .16); b.arm(s, u, f, v3(-sg * .3, 0, 1), { open: 1.2, r: .006, pole: v3(sg * Math.cos(a), Math.sin(a), -.3), up: 26 * q * D }); }); b.legW = 1; }, { loops: 5, still: [.01, .47 / 5], gear: b => [], look: { az: 14, el: 4 }, cues: [[0, .33, 'foot', 'Jump the feet wide'], [.34, .66, 'knee', 'Land softly, knees loose'], [.67, 1, 'hand', 'Arms up over the head']] });
// lateral shuffle: quarter squat with the hands close in front of the body, not stretched out to the sides
fix('lateral-shuffle', { torso: t => ({ ...t, pitch: 28 * D }), arm: (s, u, f, a, o) => [s, sideDir(SG[s], 14 * D, 16 * D), v3(-SG[s] * .22, .42, .86), v3(-SG[s] * .3, .9, -.35), o] });
// ---------------------------------------------------------------- bands
// good morning: a hinge, not a squat. Knees only a little bent, the back almost level at the end
fix('band-good-morning', { torso: (t, u) => ({ ...t, hips: t.hips.clone().add(v3(0, .058 * smooth(u, .25, 1), .035 * smooth(u, 0, 1))), pitch: lerp(t.pitch, 70 * D, smooth(u, 0, 1)), neck: -14 * D * u }) });
// kickback: real people lean well forward against the support and drive the leg back until it is in line with the trunk; ours stood upright and moved the foot a hand's width
fix('band-glute-kickback', { torso: (t, u) => ({ ...t, hips: t.hips.clone().add(v3(0, -.006, -.13)), pitch: lerp(30, 33, u) * D, neck: -12 * D }), hand: (s, h, up, fw) => [s, { ...h, at: v3(h.at.x, 1.27, h.at.z) }, up, fw],
  leg: (s, g, u, b) => { if (s === 'R') return { ...g, at: g.at.clone().add(v3(0, 0, -.09)) }; const S = b.r.side.L, L = (S.c + S.d) * lerp(.952, .996, smooth(u)), h = b.r.at('pelvis', b.r.r('th0L')), a = lerp(3, -36, u) * D; return { ...g, at: h.clone().add(v3(0, -Math.cos(a) * L, Math.sin(a) * L)), q: rot(-a - 7 * D * u, 0, 0) }; } });

// ---------------------------------------------------------------- stretches: long arms. The elbows were bent 80 to 125 degrees where real people reach
const flatAt = (b, s, at, f, n, pole, h = {}) => ({ at, q: b.flatAny(s, f, n), open: 0, spread: .1, r: .003, depth: .07, pole, ...h });
const from = (b, s) => b.r.lm('sp1', v3(SG[s] * .19, 1.43, .02)); // the shoulder before the arm is placed
const floorReach = (sh, x, L, y = .022) => v3(x, y, sh.z + Math.sqrt(Math.max(.01, L * L - (sh.y - y) ** 2 - (sh.x - x) ** 2)));
fix('downward-dog', { hand: (s, h, up, fw, u, b) => { const sh = b.r.p('ua0' + s).clone(); return [s, { ...h, at: floorReach(sh, SG[s] * .205, .604), pole: v3(SG[s] * .8, .5, 0) }, up, fw]; } });
fix('childs-pose', { hand: (s, h, up, fw, u, b) => { const sh = from(b, s); return [s, { ...h, at: floorReach(sh, SG[s] * .20, .69), pole: v3(SG[s] * .9, .2, 0) }, up, fw]; } });
fix('seated-forward-fold', { torso: t => ({ ...t, pitch: t.pitch - 17 * D, flex: t.flex + 4 * D, neck: 22 * D, head: 8 * D }), hand: (s, h, up, fw, u, b) => { const f = b.r.p('foot' + s); return [s, flatAt(b, s, f.clone().add(v3(SG[s] * .01, .118, .045)), v3(0, .55, .83), v3(0, .83, -.55), v3(SG[s] * .8, -.3, 0), { open: .25 }), up, fw + 6]; } });
fix('standing-side-stretch', { torso: t => ({ ...t, side: (t.side || 0) * 1.35 }), arm: (s, u, f, a, o) => s === 'L' ? [s, u.clone().add(v3(-.22, 0, 0)).normalize(), f.clone().add(v3(-.42, 0, 0)).normalize(), a, o] : [s, u, f, a, o] });
// lying hamstring stretch: flat on the back with the strap that the text names, not curled up to the thigh
{ const id = 'lying-hamstring-stretch', g0 = MOVES[id].gear, sole = b => b.r.p('footL').clone().add(v3(0, -.066, .118).applyQuaternion(b.r.q('footL')));
  MOVES[id].gear = b => [...g0(b), ['cords', { id: 'band', n: 2, r: .009 }]];
  fix(id, { torso: t => ({ ...t, hips: t.hips.clone().add(v3(0, .010, 0)), flex: t.flex - 4 * D, flexUp: 0, neck: 0 }), hand: (s, h, up, fw, u, b) => { const sh = from(b, s), d = sole(b).sub(sh).normalize(); return [s, { at: sh.addScaledVector(d, .53), axis: v3(0, d.z, -d.y).normalize(), r: .011, pole: v3(SG[s] * .7, -.7, 0) }, 0, 6 * D]; }, after: b => { const e = sole(b); b.g.band = { p: e, ends: [b.palm('L'), e, b.palm('R'), e] }; } }); }
// arms almost straight behind the back, not bent
fix('hands-behind-back-stretch', { hand: (s, h, up, fw, u, b) => { const y = .885 + (h.at.y - .915); return [s, { ...h, at: v3(SG[s] * .036, y, -.405), pole: v3(SG[s], .2, -.3) }, up, fw]; } });
// band row: starts with long arms
fix('band-row', { torso: t => ({ ...t, hips: t.hips.clone().add(v3(0, .040, .05)) }), hand: (s, h, up, fw, u, b) => { const sh = from(b, s), d = h.at.clone().sub(sh), k = 1 - smooth(u, 0, .5); return [s, { ...h, at: h.at.clone().lerp(sh.add(d.setLength(.63)), k) }, up, fw]; } });
// ---------------------------------------------------------------- mobility on hands and knees
// rocking back: the hands stay where they are and the arms get long; ours kept the hands too near and sank onto bent elbows
const onF = (b, s, x, y, z, f, n, pole, fwd = 4, o = {}) => b.hand(s, { at: v3(x, y, z), q: b.flatAny(s, f, n), open: 0, spread: .1, r: .003, depth: .07, pole, ...o }, 0, fwd * D);
const far = z => (s, h, up, fw) => [s, { ...h, at: v3(h.at.x, h.at.y, z), pole: v3(SG[s] * .8, .1, -.6) }, up, fw];
fix('kneeling-rock-back', { hand: far(.405) }); fix('adductor-rock-back', { hand: far(.50) });
// thread the needle: the arm goes all the way under the chest until the shoulder and the side of the head lie on the floor; ours stopped half way
{ const st = (p, K) => { if (p <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (p <= K[i][0]) return lerp(K[i - 1][1], K[i][1], smooth(p, K[i - 1][0], K[i][0])); return K[K.length - 1][1]; }, id = 'thread-the-needle', m0 = MOVES[id], old = m0.pose;
  const O0 = { ...m0 };
  L(id, 8, (b, ph) => { const U = st(ph, [[0, 0], [.04, 0], [.26, 1], [.40, 1], [.57, 0]]); if (U <= 0 || ph > .57) { O0.pose(b, ease(ph)); return; }
    b.torso({ hips: v3(0, .512, -.30), pitch: (84 + 34 * U) * D, flex: (-4 + 4 * U) * D, twist: -62 * U * D, neck: (-10 + 6 * U) * D, head: -6 * D, look: -20 * U * D }); both((s, sg) => b.footAt(s, v3(sg * .115, .078, -.727), rot(163 * D, 0, 0), v3(0, -.6, 1), 0));
    onF(b, 'R', -.21 - .05 * U, .022, .245 + .10 * U, v3(-.05, 0, 1), UP, v3(-.7 - .5 * U, .5 * U, -1 + .3 * U));
    const h0 = v3(.19, .022, .20), h1 = v3(-.50, .055, .17), at = h0.clone().lerp(h1, U); at.y += .05 * Math.sin(Math.PI * U); b.hand('L', { at, q: b.flatAny('L', v3(.05, 0, 1), UP).slerp(b.flatAny('L', v3(-1, .02, -.1), v3(0, -1, .1)), smooth(U, .1, .8)), open: .05, spread: .1, r: .002, depth: .07, pole: v3(.6 - .2 * U, .3 * U, -1) }, 0, (4 + 14 * U) * D); }, { gear: b => [['mat', { z: -.05, l: 1.9 }]], one: { midback: 'L', rdelt: 'L', other: .5 }, look: { az: 34, el: 14 }, still: [.33, .8], moments: [0, .16, .33, .55, .66, .8], cues: [[0, .4, 'hand', 'Slide the arm under the body until the shoulder lies down'], [.45, .7, 'hip', 'Hips stay over the knees'], [.7, 1, 'hand', 'Open up, eyes follow the hand']] }); }
// straight-arm pulldown: hips far back and the trunk well forward while the arms are up, coming up as the hands reach the thighs
fix('band-straight-arm-pulldown', { torso: (t, u) => ({ ...t, hips: t.hips.clone().add(v3(0, -.004, lerp(-.13, -.05, u))), pitch: lerp(48, 24, smooth(u, 0, 1)) * D, neck: lerp(-26, -10, u) * D }) });
// cobra: the chest higher, arms nearly long at the top
fix('cobra-stretch', { torso: t => ({ ...t, pitch: t.pitch - 7 * D, flexUp: (t.flexUp || 0) - 6 * D }) });
