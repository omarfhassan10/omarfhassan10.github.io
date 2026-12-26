// Every exercise as a movement: where the hips, back, hands and feet are at each point of the rep.
// u = 0 is the first position of the rep, u = 1 the far end. x = figure's left, y = up, z = forward.
import { Rig, V3, Q4, M4 as T4, v3, X, Y, Z, D, clamp, lerp, smooth, ax, rot } from './rig.js';
const SG = { L: 1, R: -1 }, both = f => ({ L: f('L', 1), R: f('R', -1) });
export const ease = u => u * u * u * (u * (6 * u - 15) + 10);
const mix3 = (a, b, t) => a.clone().lerp(b, t), key = (u, ...k) => { // piecewise smooth keys: [u0,v0],[u1,v1]..
  if (u <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (u <= k[i][0]) { const a = k[i - 1], b = k[i], t = (u - a[0]) / (b[0] - a[0]), s0 = i > 1 ? (b[1] - k[i - 2][1]) / (b[0] - k[i - 2][0]) : 0, s1 = i < k.length - 1 ? (k[i + 1][1] - a[1]) / (k[i + 1][0] - a[0]) : 0, h = b[0] - a[0], t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * h * s0 + (-2 * t3 + 3 * t2) * b[1] + (t3 - t2) * h * s1; } return k[k.length - 1][1];
};
export { key };
const BAR = .0145, HANDLE = .0155;

export class Body { // a thin helper around the rig for one frame
  constructor(rig) { this.r = rig; this.g = {}; this.load = []; }
  start() { this.g = {}; this.load = []; this.r.over = 0; this.r.overAt = null; }
  // feet flat: half-width x, toes turned out, ankle z
  feet(x, out = 0, z = -.05, pole) { if (x > .1) x -= this.r.hw; for (const s of ['L', 'R']) this.foot(s, { x: SG[s] * x, z, out, pole }); }
  foot(s, { x, z = 0, y = 0, out = 0, pitch = 0, toe = 0, pole, ball }) { // pitch > 0 lifts the heel (turning around the ball of the foot)
    const r = this.r, q = rot(pitch, SG[s] * out, 0), an = r.r('foot' + s), bl = r.r('toe' + s); let at;
    const flat = rot(0, SG[s] * out, 0), a0 = v3(x, an.y + y, z); if (pitch) { const bw = v3(bl.x - an.x, bl.y - an.y, bl.z - an.z), b = a0.clone().add(bw.clone().applyQuaternion(flat)); at = b.sub(bw.applyQuaternion(q)); } else at = a0;
    r.leg(s, { at, q, toe: toe || pitch, pole: pole || v3(SG[s] * Math.sin(out * 1.05 + .06), .12, Math.cos(out)) });
  }
  footAt(s, at, q, pole, toe) { this.r.leg(s, { at, q, pole, toe }); }
  torso(t) { this.t = t; this.r.torso(t); }
  // place the body so that a rest-space point on a bone lands on `target`
  anchor(t, bone, rest, target) { t = { ...t, hips: v3() }; this.r.torso(t); t.hips = target.clone().sub(this.r.lm(bone, rest)); this.torso(t); }
  // find the lean that puts a point of the chest over z
  lean(t, bone, rest, z, lo = -10 * D, hi = 80 * D) { for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; this.r.torso({ ...t, pitch: m }); if (this.r.lm(bone, rest).z > z) hi = m; else lo = m; } this.torso({ ...t, pitch: (lo + hi) / 2 }); return (lo + hi) / 2; }
  hand(s, h, up, fwd) { this.r.hand(s, h, up, fwd); }
  // both hands on a straight bar with centre c and direction d (default: x)
  bar(c, w, o = {}) { if (w > .12) w -= this.r.sw; const d = o.dir || X; for (const s of ['L', 'R']) { const sg = SG[s]; this.hand(s, { at: c.clone().addScaledVector(d, sg * w), axis: d.clone().multiplyScalar(o.under ? sg : -sg), pole: (typeof o.pole === 'function' ? o.pole(1) : o.pole || v3(0, -1, -.2)).clone().multiply(v3(sg, 1, 1)), ext: o.ext, r: o.r ?? BAR, thumb: o.thumb }, o.up, o.fwd); } }
  // arm from directions: upper arm u, forearm f (world), thumb-side axis a; returns grip centre
  arm(s, u, f, a, o = {}) {
    if (this.r.mod?.arm) [u, f, a, o] = this.r.mod.arm(s, u, f, a, o);
    const S = this.r.side[s]; this.r.girdle(s, o.up || 0, o.fwd || 0, u.clone().normalize()); const sh = this.r.p('ua0' + s), e = sh.clone().addScaledVector(u.clone().normalize(), S.a), w = e.clone().addScaledVector(f.clone().normalize(), S.b);
    const pole = e.clone().sub(sh.clone().add(w).multiplyScalar(.5)); if (pole.length() < .012) pole.copy(o.pole || v3(0, 0, -1)); const fd = f.clone().normalize(); if (o.ext) fd.applyQuaternion(ax(a.clone().normalize(), o.ext * SG[s]));
    this.r.hand(s, { wrist: w, axis: a, fd, pole, r: o.r ?? HANDLE, open: o.open, spread: o.spread, at: w }, o.up || 0, o.fwd || 0); return this.palm(s, o.r ?? HANDLE);
  }
  palm(s, r = HANDLE, depth = .086) { const S = this.r.side[s], q = this.r.q('hand' + s); return this.r.p('hand' + s).clone().add(S.fd.clone().multiplyScalar(depth).addScaledVector(S.palm, r + .013).addScaledVector(S.knuckle, S.kc).applyQuaternion(q)); }
  gripAxis(s) { return this.r.side[s].knuckle.clone().applyQuaternion(this.r.q('hand' + s)); }
  put(name, p, q) { if (this.r.mod?.put) [p, q] = this.r.mod.put(name, p, q); this.g[name] = { p: p.clone(), q: (q || new Q4()).clone() }; }
  dumbbell(s, name = 'db' + s, r = HANDLE) { const a = this.gripAxis(s), S = this.r.side[s], pn = S.palm.clone().applyQuaternion(this.r.q('hand' + s)); this.put(name, this.palm(s, r), new Q4().setFromRotationMatrix(new T4().makeBasis(a, pn, a.clone().cross(pn)))); }
  force(point, dir, w = 1) { this.load.push({ p: point.clone(), d: dir.clone().normalize(), w }); }
}
const DOWN = v3(0, -1, 0), UP = v3(0, 1, 0);
const sideDir = (sg, abd, fwd) => v3(sg * Math.sin(abd), -Math.cos(abd) * Math.cos(fwd), Math.cos(abd) * Math.sin(fwd)); // arm hanging, raised sideways by abd and forwards by fwd
// one hip position from joint angles: shin lean + thigh angle, with the knees tracking out by `out`
function hipFrom(b, ankleY, ankleZ, stance, shin, thigh, out) { const S = b.r.side.L, c = Math.cos(out), kz = ankleZ + S.d * Math.sin(shin) * c, ky = ankleY + S.d * Math.cos(shin); return v3(0, ky + S.c * Math.cos(thigh), kz - S.c * Math.sin(thigh) * c); }

export const MOVES = {};
const def = (id, o) => { MOVES[id] = { id, ...o }; };

// ---------------------------------------------------------------- squat
const BACKBAR = v3(0, 1.478, -.083);
function squatBody(b, u, o) {
  if (b.r.mod?.squat) o = { ...o, ...b.r.mod.squat(o) };
  const out = o.out ?? 24 * D, sh = lerp(6, o.shin ?? 31, u) * D, th = lerp(o.th0 ?? -2, o.thigh ?? 101, u) * D, an = b.r.r('footL').y, hips = hipFrom(b, an, -.055, 0, sh, th, out);
  b.lean({ hips, flex: lerp(o.f0 ?? -2, o.f1 ?? 3, u) * D, neck: lerp(2, -14, u) * D, head: lerp(0, -14, u) * D }, 'sp1', o.on, o.z ?? 0, -15 * D, 75 * D);
  b.feet(o.x ?? .2, out, -.055);
}
def('back-squat', {
  gear: b => [['bar'], ['rack', { z: -.62, saf: .62 }]], look: { az: 48, el: 6, y: .98, d: 4.3 }, trace: 'bar',
  pose(b, u) { squatBody(b, u, { on: BACKBAR }); const c = b.r.lm('sp1', BACKBAR); b.bar(c, .36, { pole: sg => v3(.15, -1, .1).applyQuaternion(b.r.chest), ext: 0, up: 6 * D, fwd: -9 * D }); b.put('bar', c); b.force(c, DOWN); },
});
// ---------------------------------------------------------------- bench press
const BENCH = .44;
// Lying for real: buttocks, upper back and head touch the pad, the lower back keeps its small arch f. The skin points come from the mesh (src/pad.mjs measures the result).
const SKIN = { butt: v3(.057, .888, -.072), back: v3(.087, 1.34, -.099), head: v3(0, 1.665, -.053) }, SHO = v3(0, 1.38, -.084), laid = new Map();
function layDown(b, o = {}) { // P = a point of the pad, n = its normal, al = along the pad towards the head, s = where the shoulders are along al
  const r = b.r, md = r.mod, P = o.P || v3(), n = o.n || UP, al = o.al || v3(0, 0, -1), f = o.f ?? -9 * D, key = [P.y, P.z, n.y, n.z, f, o.s, o.chin || 0].join(); let t = laid.get(key);
  if (!t) {
    r.mod = null; const h = q => q.clone().sub(P).dot(n), p0 = Math.atan2(al.z, al.y); t = { pitch: p0, flex: f, neck: 6 * D, head: 3 * D, hips: v3() }; const gap = p => { t.pitch = p; r.torso(t); return h(r.at('pelvis', SKIN.butt)) - h(r.at('sp1', SKIN.back)); };
    let lo = p0 - 30 * D, hi = p0 + 30 * D; const up = gap(hi) > gap(lo); for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (gap(m) > 0 === up) hi = m; else lo = m; }
    t.hips.addScaledVector(n, -.004 - h(r.at('sp1', SKIN.back))).addScaledVector(al, (o.s ?? 0) - r.lm('sp1', SHO).sub(P).dot(al)); lo = -25 * D; hi = 45 * D; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; t.neck = m; r.torso(t); if (h(r.at('head', SKIN.head)) > .002) hi = m; else lo = m; } t.neck = (lo + hi) / 2 + (o.chin || 0) * D; laid.set(key, t); r.mod = md;
  }
  if (md?.torso) { r.mod = null; r.torso(t); const at = r.lm('sp1', SHO); r.mod = md; b.anchor(t, 'sp1', SHO, at); } else b.torso(t); return t;
}
const FLAT = (b, f = 0, chin = 0) => { const md = b.r.mod; b.r.mod = null; const t = layDown(b, { f: f * D, s: .445, chin }); b.r.mod = md; return t; }; // the same on the floor: angles to start from
function lie(b, o = {}) { if (b.r.mod?.lie) o = { ...o, ...b.r.mod.lie(o) }; // on the back on a flat bench (or the floor), head toward -z
  layDown(b, { P: v3(0, o.h === undefined ? BENCH : o.h < .1 ? 0 : o.h, 0), f: Math.max(o.arch ?? -9 * D, -12 * D), s: .44, chin: o.chin });
}
def('bench-press', {
  gear: b => [['bar'], ['bench', { z: -.33 }], ['uprights', { z: -.60, y: 1.0 }]], look: { az: 58, el: 14, y: .72, d: 3.7, z: -.2 }, trace: 'bar',
  pose(b, u) {
    lie(b, { arch: -14 * D }); for (const s of ['L', 'R']) b.foot(s, { x: SG[s] * .27, z: .34, out: 12 * D, pole: v3(SG[s] * .25, 1, .5) });
    const chest = b.r.lm('sp1', v3(0, 1.285, .155)), sh = b.r.lm('sp1', v3(0, 1.43, .02)), k = Math.pow(u, 1.15); // u = 1: bar on the chest
    const top = v3(0, sh.y + .5582, sh.z + .012), low = v3(0, chest.y + .012, chest.z), c = v3(0, lerp(top.y, low.y, u), lerp(top.z, low.z, k));
    b.bar(c, .405, { pole: sg => v3(1 * lerp(.6, 1.3, u), -1, lerp(.2, .62, u)), ext: 9 * D, up: -5 * D, fwd: -13 * D }); b.put('bar', c); b.force(c, DOWN);
  },
});
// ---------------------------------------------------------------- deadlift
function hinge(b, u, o) { if (b.r.mod?.hinge) o = { ...o, ...b.r.mod.hinge(o) }; // u = 0 standing tall, u = 1 bottom. The bar height, straight arms and the knee bend are given; the lean of the back follows from them
  const y = lerp(o.top - (o.low < .4 || o.top > .7 ? .024 : 0), o.low, u), z = o.z, w = o.w > .12 ? o.w - b.r.sw : o.w, S = b.r.side.L, c = v3(0, y, z), reach = S.a + S.b + .0888 + (o.more || 0), up = lerp(-1, -4, u) * D, dz = lerp(o.over0 ?? -.072, o.over ?? .035, smooth(u, 0, .55));
  const place = p => { const t = { pitch: p, flex: lerp(-3, o.flex ?? -4, u) * D, neck: lerp(1, -16, u) * D, head: lerp(0, -8, u) * D }; b.r.torso({ ...t, hips: v3() }); for (const s of ['L', 'R']) b.r.girdle(s, up, 2 * D, v3(0, -1, 0)); const off = b.r.p('ua0L').clone(), dx = off.x - w, h = Math.sqrt(reach * reach - dx * dx - dz * dz) - .004; t.hips = v3(0, y + h - off.y, z + dz - off.z); return t; };
  let p = (o.p2 ?? 60) * D; if (o.knee) { // the more the back leans, the further the hips are from the feet
    const k = key(u, ...o.knee) * D, want = Math.sqrt(S.c * S.c + S.d * S.d + 2 * S.c * S.d * Math.cos(k)), an = v3(o.x - b.r.hw, b.r.r('footL').y, o.fz ?? -.05), far = q => { const t = place(q), h = b.r.at('pelvis', b.r.r('th0L')).add(t.hips); return h.distanceTo(an); };
    let lo = -1 * D, hi = 88 * D; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (far(m) > want) hi = m; else lo = m; } p = (lo + hi) / 2; }
  b.torso(place(p)); return c;
}
def('deadlift', {
  gear: b => [['bar']], look: { az: 62, el: 5, y: .85, d: 4.2 }, trace: 'bar', first: 1, floor: 1,
  pose(b, u) { const c = hinge(b, u, { top: .8107, low: .2265, z: .045, w: .225, over: .03, x: .125, knee: [[0, 4], [.3, 12], [.55, 25], [.78, 52], [1, 80]] }); b.feet(.125, 9 * D, -.05); b.bar(c, .225, { pole: v3(.3, 0, -1), up: lerp(-1, -4, u) * D, fwd: 2 * D }); b.put('bar', c); b.force(c, DOWN); },
});
// ---------------------------------------------------------------- pull-up
def('pull-up', {
  gear: b => [['pullbar', { y: 2.42, z: 0 }]], look: { az: 150, el: -2, y: 1.6, d: 4.2 }, trace: 'chest',
  pose(b, u) {
    const c = v3(0, 2.42, 0), w = .33, o = { under: false }; const p = lerp(2, -16, smooth(u)) * D, sy = lerp(2.42 - .7094, 2.42 - .155, u), sz = key(u, [0, -.015], [.5, -.115], [1, -.125]);
    b.anchor({ pitch: p, flex: lerp(-4, -12, u) * D, neck: lerp(-6, -10, u) * D, head: lerp(-4, -4, u) * D }, 'sp1', v3(0, 1.435, .019), v3(0, sy, sz));
    for (const s of ['L', 'R']) { const h = b.r.at('pelvis', b.r.r('th0' + s)); b.footAt(s, h.clone().add(v3(SG[s] * -.01, -.72, lerp(-.2, -.24, u) + SG[s] * .02)), rot(48 * D, 0, 0), v3(SG[s] * .12, 0, 1), 0); }
    b.bar(c, w, { pole: sg => v3(1.1, -1, lerp(.15, -.15, u)), up: lerp(16, -6, smooth(u, 0, .45)) * D, fwd: lerp(3, -9, u) * D }); b.force(c, UP);
    b.g.trace = { p: b.r.lm('sp1', v3(0, 1.36, .13)) };
  },
});
// ---------------------------------------------------------------- dumbbell curl
function stand(b, o = {}) { if (b.r.mod?.stand) o = { ...o, ...b.r.mod.stand(o) }; const an = b.r.r('footL').y, S = b.r.side.L, x = o.x ?? .125, hy = an + (S.c + S.d) * (o.bend ?? .9985); b.torso({ hips: v3(0, Math.sqrt(hy * hy - 0) - .001 - (x - .113) * .02, o.z ?? -.035), pitch: (o.pitch ?? 0) * D, flex: (o.flex ?? 0) * D, neck: (o.neck ?? 0) * D, head: 0, roll: o.roll, side: o.side, twist: o.twist }); b.feet(x, (o.out ?? 10) * D, -.05); }
def('dumbbell-curl', {
  gear: b => [['db', { id: 'dbL' }], ['db', { id: 'dbR' }]], look: { az: 32, el: 4, y: 1.0, d: 3.6 }, trace: 'dbL',
  pose(b, u) {
    stand(b, { pitch: lerp(0, -1.5, u) });
    for (const s of ['L', 'R']) { const sg = SG[s], fw = lerp(2, 13, smooth(u, .4, 1)) * D, th = lerp(9, 137, u) * D, ua = sideDir(sg, 8 * D, fw), fo = v3(sg * lerp(.16, .10, u), -Math.cos(fw + th), Math.sin(fw + th)); const tn = smooth(u, .05, .5) * 88 * D; // turn the palm up on the way
      // thumb direction: forward at the bottom, outward at the top
      const start = v3(0, Math.sin(fw + th), Math.cos(fw + th)), a = start.clone().applyQuaternion(ax(fo.clone().normalize(), -sg * tn)); b.arm(s, ua, fo, a, {}); b.dumbbell(s); b.force(b.palm(s), DOWN); }
  },
});

// ================================================================ the rest of the barbell lifts
const chestPt = (b, y, z, x = 0) => b.r.lm('sp1', v3(x, y, z)), S0 = b => b.r.side.L;
const FRONTBAR = v3(0, 1.452, .104);
def('front-squat', {
  gear: b => [['bar'], ['rack', { z: -.62, saf: .55 }]], look: { az: 48, el: 6, y: .98, d: 4.3 }, trace: 'bar',
  pose(b, u) { squatBody(b, u, { on: FRONTBAR, shin: 35, thigh: 104, f0: -3, f1: -2, z: .01 }); const c = b.r.lm('sp1', FRONTBAR), q = b.r.chest; for (const s of ['L', 'R']) { const sg = SG[s], hi = s === 'L' ? 1 : 0; // arms crossed, hands on top of the bar, elbows high
    b.hand(s, { at: c.clone().add(v3(-sg * .135, .026, .012 + .0 * hi).applyQuaternion(q)), q: b.flatAny(s, v3(-sg * .75, .12, -.62).applyQuaternion(q), v3(0, 1, .1).applyQuaternion(q)), open: .32, r: .004, pole: v3(-sg * .1, lerp(-.52, -.04, hi), 1).applyQuaternion(q) }, 9 * D, 14 * D); } b.put('bar', c); b.force(c, DOWN); },
});
def('good-morning', {
  gear: b => [['bar'], ['rack', { z: -.75, saf: .75 }]], look: { az: 66, el: 5, y: .95, d: 4.3 }, trace: 'bar',
  pose(b, u) { squatBody(b, u, { on: BACKBAR, shin: 1, thigh: 48, f0: -2, f1: -3, x: .16, out: 10 * D }); const c = b.r.lm('sp1', BACKBAR); b.bar(c, .36, { pole: sg => v3(.15, -1, .1).applyQuaternion(b.r.chest), ext: 0, up: 6 * D, fwd: -9 * D }); b.put('bar', c); b.force(c, DOWN); },
});
def('sumo-deadlift', {
  gear: b => [['bar']], look: { az: 40, el: 5, y: .85, d: 4.2 }, trace: 'bar', first: 1, floor: 1,
  pose(b, u) { const c = hinge(b, u, { top: .759, low: .2265, z: .042, w: .17, over: .02, over0: -.066, more: .003, x: .40, fz: -.045, knee: [[0, 4], [.3, 22], [.6, 52], [1, 94]] }); b.feet(.40, 38 * D, -.045); b.bar(c, .17, { pole: v3(.3, 0, -1), up: lerp(-1, -4, u) * D, fwd: 2 * D }); b.put('bar', c); b.force(c, DOWN); },
});
def('romanian-deadlift', {
  gear: b => [['bar']], look: { az: 72, el: 5, y: .88, d: 4.2 }, trace: 'bar',
  pose(b, u) { const c = hinge(b, u, { top: .8107, low: .47, z: .045, w: .225, over: .02, x: .125, knee: [[0, 4], [.4, 13], [1, 20]] }); b.feet(.125, 6 * D, -.05); b.bar(c, .225, { pole: v3(.3, 0, -1), up: lerp(-1, -4, u) * D, fwd: 2 * D }); b.put('bar', c); b.force(c, DOWN); },
});
def('barbell-shrug', {
  gear: b => [['bar']], look: { az: 30, el: 6, y: 1.05, d: 3.7 }, trace: 'bar',
  pose(b, u) { stand(b, { x: .12 }); const up = lerp(-5, 21, u) * D; for (const s of ['L', 'R']) b.r.girdle(s, up, 0, v3(SG[s] * .05, -1, 0)); const y = b.r.p('ua0L').y - .6088, c = v3(0, y, .125); b.bar(c, .245, { pole: v3(.4, 0, -1), up }); b.put('bar', c); b.force(c, DOWN); },
});
def('barbell-row', {
  gear: b => [['bar']], look: { az: 66, el: 6, y: .82, d: 3.9 }, trace: 'bar',
  pose(b, u) {
    hinge(b, 1, { top: .8, low: .455, z: .05, w: .3, p2: 62, over: .03, flex: -5 }); b.feet(.14, 8 * D, -.05); const a = v3(0, .447, .06), t = b.r.lm('sp3', v3(0, 1.165, .150)), c = v3(0, lerp(a.y, t.y, u), lerp(a.z, t.z, u));
    b.bar(c, .29, { pole: sg => v3(.45, .75, -.75), up: lerp(3, -3, u) * D, fwd: lerp(10, -15, u) * D }); b.put('bar', c); b.force(c, DOWN);
  },
});
def('overhead-press', {
  gear: b => [['bar']], look: { az: 42, el: 2, y: 1.2, d: 4.4 }, trace: 'bar',
  pose(b, u) {
    const lean = key(u, [0, -5], [.35, -7], [.75, -2], [1, 1]); stand(b, { x: .14, pitch: lean * .5, flex: lean * .8, neck: key(u, [0, -9], [.16, -19], [.38, -14], [.7, 2], [1, 4]), z: -.02 }); const f = b.r.lm('sp1', v3(0, 1.525, .125)), top = v3(0, f.y + .6274, .012), c = v3(0, lerp(f.y, top.y, u), key(u, [0, f.z], [.14, f.z + .034], [.34, f.z + .036], [.66, .075], [1, top.z]));
    b.bar(c, .268, { pole: sg => v3(lerp(.35, 1, u), -1, lerp(.45, .25, u)), ext: lerp(24, 10, u) * D, up: lerp(0, 9, u) * D, fwd: lerp(4, 0, u) * D }); b.put('bar', c); b.force(c, DOWN);
  },
});
def('close-grip-bench', {
  gear: b => [['bar'], ['bench', { z: -.33 }], ['uprights', { z: -.60, y: 1.0 }]], look: { az: 50, el: 16, y: .72, d: 3.7, z: -.2 }, trace: 'bar',
  pose(b, u) {
    lie(b, { arch: -11 * D }); for (const s of ['L', 'R']) b.foot(s, { x: SG[s] * .27, z: .34, out: 12 * D, pole: v3(SG[s] * .25, 1, .5) }); const chest = b.r.lm('sp1', v3(0, 1.25, .155)), sh = b.r.lm('sp1', v3(0, 1.43, .02)), c = v3(0, lerp(sh.y + .6241, chest.y + .012, u), lerp(sh.z + .02, chest.z, Math.pow(u, 1.15)));
    b.bar(c, .195, { pole: sg => v3(lerp(.5, .55, u), -1, lerp(.5, 1.1, u)), ext: 7 * D, up: -5 * D, fwd: -9 * D }); b.put('bar', c); b.force(c, DOWN);
  },
});
def('skull-crusher', {
  gear: b => [['bar'], ['bench', { z: -.33 }]], look: { az: 62, el: 14, y: .75, d: 3.6, z: -.2 }, trace: 'bar',
  pose(b, u) {
    lie(b, { arch: -9 * D, neck: 4 * D }); for (const s of ['L', 'R']) b.foot(s, { x: SG[s] * .27, z: .34, out: 12 * D, pole: v3(SG[s] * .25, 1, .5) }); const sh = b.r.lm('sp1', v3(0, 1.43, .02)), ua = lerp(100, 113, u) * D, e = v3(0, sh.y + .295 * Math.sin(ua), sh.z + .295 * Math.cos(ua)), fa = lerp(94, 200, u) * D, L = b.r.side.L.b + .106, c = v3(0, e.y + L * Math.sin(fa), e.z + L * Math.cos(fa) - .012);
    b.bar(c, .165, { pole: sg => v3(.35, .8, .8), ext: 3 * D, up: -2 * D, fwd: 2 * D }); b.put('bar', c); b.force(c, DOWN);
  },
});
def('barbell-curl', {
  gear: b => [['bar']], look: { az: 38, el: 4, y: 1.05, d: 3.7 }, trace: 'bar',
  pose(b, u) { stand(b, { pitch: lerp(0, -1.5, u), x: .13 }); const th = lerp(8, 134, u) * D, sh = b.r.lm('sp1', v3(0, 1.425, .02)), fw = lerp(3, 14, smooth(u, .4, 1)) * D, e = sh.clone().add(v3(0, -.258 * Math.cos(fw), .258 * Math.sin(fw))), a = fw + th, L = .278 + .0962, c = v3(0, e.y - L * Math.cos(a) + .012, Math.max(e.z + L * Math.sin(a) + .02, .125)); b.bar(c, .235, { under: 1, pole: v3(.10, -.35, -1), ext: 2 * D, up: -2 * D, fwd: -2 * D }); b.put('bar', c); b.force(c, DOWN); },
});
def('hip-thrust', {
  gear: b => [['bar'], ['bench', { z: -.62, turn: 1 }], ['barpad', { id: 'pad' }]], look: { az: 68, el: 8, y: .5, d: 3.6, z: -.05 }, trace: 'bar',
  pose(b, u) {
    b.anchor({ pitch: lerp(-58, -89, u) * D, flex: lerp(6, -2, u) * D, neck: lerp(18, 26, u) * D, head: lerp(8, 16, u) * D }, 'sp2', v3(0, 1.245, -.078), v3(0, lerp(.44, .452, u), -.475)); for (const s of ['L', 'R']) b.foot(s, { x: SG[s] * .17, z: .2881, out: 12 * D, pole: v3(SG[s] * .28, 1, .4) });
    const c = b.r.lm('pelvis', v3(0, .968, .190)); b.bar(c, .42, { pole: v3(1, .1, -.6), up: 2 * D }); b.put('bar', c); b.put('pad', c); b.force(b.r.p('footL'), UP);
  },
});
def('incline-bench-press', {
  gear: b => [['bar'], ['incline', { z: -.1, a: 32 }], ['uprights', { z: -.60, y: 1.2 }]], look: { az: 58, el: 9, y: .85, d: 3.8, z: -.1 }, trace: 'bar', pose: (b, u) => inclinePose(b, u, 1),
});
// lying against a pad at angle a, sitting on the seat
function sit(b, a, o = {}) { if (b.r.mod?.sit) { const q = b.r.mod.sit({ a, ...o }); a = q.a ?? a; o = { ...o, ...q }; } const y = (o.y ?? .44) + .106, t = { hips: v3(0, y, o.z ?? 0), pitch: -a * D, flex: (o.flex ?? -4) * D, neck: (o.neck ?? 4) * D, head: 0 }; b.torso(t); for (const s of ['L', 'R']) b.foot(s, { x: SG[s] * (o.fx ?? .24), z: o.fz ?? .40, out: (o.out ?? 14) * D, pole: v3(SG[s] * .3, 1, .5) }); }
function inclinePose(b, u, bar) {
  sit(b, 58, { flex: -9, z: .055, neck: 6 }); const sh = b.r.lm('sp1', v3(0, 1.43, .02)), ch = b.r.lm('sp1', v3(0, 1.345, .150));
  if (bar) { const c = v3(0, lerp(sh.y + .5738, ch.y + .012, u), lerp(sh.z + .03, ch.z + .004, Math.pow(u, 1.1))); b.bar(c, .40, { pole: sg => v3(lerp(.6, 1.2, u), -1, lerp(.1, .35, u)), ext: 10 * D, up: -4 * D, fwd: -12 * D }); b.put('bar', c); b.force(c, DOWN); return; }
  dbPress(b, u, sh, 1);
}
function dbPress(b, u, sh, inc) { for (const s of ['L', 'R']) { const sg = SG[s], at = v3(sg * key(u, [0, .185], [.5, .33], [1, .375]), sh.y + lerp(.6203, inc ? .075 : .055, u), sh.z + lerp(.01, inc ? .10 : .085, u)); b.hand(s, { at, axis: v3(-sg, 0, lerp(.12, .42, u)), pole: v3(sg * lerp(.7, 1.15, u), -1, lerp(.2, inc ? .3 : .55, u)), ext: 6 * D, r: HANDLE }, -4 * D, -10 * D); b.dumbbell(s); b.force(b.palm(s), DOWN); } }
def('incline-dumbbell-press', { gear: b => [['db', { id: 'dbL' }], ['db', { id: 'dbR' }], ['incline', { z: -.1, a: 32 }]], look: { az: 45, el: 9, y: .85, d: 3.6, z: -.1 }, trace: 'dbL', pose: (b, u) => inclinePose(b, u, 0) });
def('dumbbell-bench-press', {
  gear: b => [['db', { id: 'dbL' }], ['db', { id: 'dbR' }], ['bench', { z: -.33 }]], look: { az: 50, el: 16, y: .72, d: 3.6, z: -.2 }, trace: 'dbL',
  pose(b, u) { lie(b, { arch: -11 * D }); for (const s of ['L', 'R']) b.foot(s, { x: SG[s] * .27, z: .34, out: 12 * D, pole: v3(SG[s] * .25, 1, .5) }); dbPress(b, u, b.r.lm('sp1', v3(0, 1.43, .02)), 0); },
});
def('dumbbell-fly', {
  gear: b => [['db', { id: 'dbL' }], ['db', { id: 'dbR' }], ['bench', { z: -.33 }]], look: { az: 38, el: 20, y: .72, d: 3.6, z: -.2 }, trace: 'dbL',
  pose(b, u) { lie(b, { arch: -11 * D }); for (const s of ['L', 'R']) { const sg = SG[s]; b.foot(s, { x: sg * .27, z: .34, out: 12 * D, pole: v3(sg * .25, 1, .5) }); const an = lerp(14, 94, u) * D, be = lerp(14, 34, u) * D, ua = v3(sg * Math.sin(an), Math.cos(an), .16), f = v3(sg * Math.sin(an - be), Math.cos(an - be), .02); b.arm(s, ua, f, v3(-sg * .12, 0, -1), { fwd: lerp(2, -12, u) * D, up: -3 * D, pole: v3(sg, 0, .3) }); b.dumbbell(s); b.force(b.palm(s), DOWN); } },
});
// ================================================================ dumbbells, standing and seated
def('goblet-squat', {
  gear: b => [['db', { id: 'db', kg: 20 }]], look: { az: 40, el: 6, y: .85, d: 4.0 }, trace: 'db',
  pose(b, u) { const P = v3(0, 1.30, .235); squatBody(b, u, { on: P, z: .115, shin: 33, thigh: 106, f0: -2, f1: -1 }); const c = b.r.lm('sp1', P), q = b.r.chest.clone(); // hands cup the upper head
    for (const s of ['L', 'R']) { const sg = SG[s], up = v3(0, .82, .57).applyQuaternion(q).normalize(), at = c.clone().add(v3(sg * .052, .040, 0).applyQuaternion(q)); b.hand(s, { at, axis: v3(-.05 * sg, .25, -1).applyQuaternion(q), fd: v3(sg * .02, 1, .30).applyQuaternion(q).normalize(), pole: v3(sg * .30, -1, .12).applyQuaternion(q), open: .28, r: .004, depth: .07 }, 2 * D, 8 * D); }
    b.put('db', c, q.clone().multiply(rot(0, 0, 90 * D))); b.force(c, DOWN); },
});
const twoDb = [['db', { id: 'dbL' }], ['db', { id: 'dbR' }]];
def('seated-dumbbell-press', {
  gear: b => [...twoDb, ['incline', { z: -.1, a: 80 }]], look: { az: 35, el: 5, y: 1.0, d: 3.9 }, trace: 'dbL',
  pose(b, u) { sit(b, 9, { z: .05, flex: -5, neck: 3 }); const sh = b.r.lm('sp1', v3(0, 1.435, .02)); for (const s of ['L', 'R']) { const sg = SG[s], at = v3(sg * key(u, [0, .345], [.5, .30], [1, .20]), sh.y + lerp(.085, .7151, u), sh.z + key(u, [0, .085], [1, .03])); b.hand(s, { at, axis: v3(-sg, 0, lerp(.35, .1, u)), pole: v3(sg * lerp(.9, 1, u), -1, lerp(.25, .15, u)), ext: 5 * D, r: HANDLE }, lerp(-2, 7, u) * D, 2 * D); b.dumbbell(s); b.force(b.palm(s), DOWN); } },
});
def('lateral-raise', {
  gear: b => twoDb, look: { az: 12, el: 4, y: 1.05, d: 3.9 }, trace: 'dbL', kg: 8,
  pose(b, u) { stand(b, { pitch: 5, flex: 1, neck: -4, z: -.045 }); for (const s of ['L', 'R']) { const sg = SG[s], an = lerp(9, 83, u) * D, ua = v3(sg * Math.sin(an), -Math.cos(an), lerp(.10, .20, u)), f = v3(sg * Math.sin(an + 4 * D), -Math.cos(an + 4 * D), lerp(.22, .36, u)); b.arm(s, ua, f, v3(-sg * lerp(.25, .1, u), 0, 1), { pole: v3(0, .2, -1) }); b.dumbbell(s); b.force(b.palm(s), DOWN); } },
});
def('front-raise', {
  gear: b => twoDb, look: { az: 52, el: 4, y: 1.05, d: 3.8 }, trace: 'dbL', kg: 8,
  pose(b, u) { stand(b, { pitch: lerp(1, -2, u) }); for (const s of ['L', 'R']) { const sg = SG[s], an = lerp(15, 90, u) * D, ua = v3(sg * .10, -Math.cos(an), Math.sin(an)), f = v3(sg * .02, -Math.cos(an + 5 * D), Math.sin(an + 5 * D)); b.arm(s, ua, f, v3(-sg, 0, 0), { pole: v3(sg * .6, 0, -1), fwd: lerp(0, 5, u) * D }); b.dumbbell(s); b.force(b.palm(s), DOWN); } },
});
def('rear-delt-fly', {
  gear: b => twoDb, look: { az: 30, el: 14, y: .8, d: 3.8 }, trace: 'dbL', kg: 8,
  pose(b, u) { const hy = .84 * b.r.ky; b.torso({ hips: v3(0, hy, -.27), pitch: 74 * D, flex: -5 * D, neck: -10 * D, head: -4 * D }); b.feet(.14, 8 * D, -.05); for (const s of ['L', 'R']) { const sg = SG[s], an = lerp(6, 82, u) * D, ua = v3(sg * Math.sin(an), -Math.cos(an), .10), f = v3(sg * Math.sin(an - 8 * D), -Math.cos(an - 8 * D), .22); b.arm(s, ua, f, v3(-sg * .3, 0, 1), { pole: v3(sg * .3, .3, -1), fwd: lerp(7, -10, u) * D }); b.dumbbell(s); b.force(b.palm(s), DOWN); } },
});
def('one-arm-row', {
  gear: b => [['db', { id: 'dbL', kg: 24 }], ['bench', { x: -.15, z: .16 }]], look: { az: 58, el: 8, y: .75, d: 3.7 }, trace: 'dbL',
  pose(b, u) {
    b.torso({ hips: v3(0, .955 * b.r.ky, -.27), pitch: 80 * D, flex: -4 * D, neck: -8 * D, head: -4 * D, twist: lerp(-3, 5, u) * D }); b.foot('L', { x: .18, z: -.24, out: 10 * D }); const hp = b.r.at('pelvis', b.r.r('th0R')); // right knee and shin on the bench
    b.footAt('R', v3(-.12, .528, hp.z - .205), rot(162 * D, 0, 0), v3(0, -.5, 1), 0);
    const p = v3(-.17, .452, .200); b.hand('R', { at: p, q: b.flat('R', v3(0, 0, 1), UP), open: 0, spread: .10, r: .003, pole: v3(-.4, 0, -1), depth: .07 }, 2 * D, 6 * D);
    const sh = b.r.lm('sp1', v3(.19, 1.43, .02)), a = v3(.235, sh.y - .655, sh.z + .05), t = v3(.268, sh.y - .165, sh.z - .19), at = mix3(a, t, u); at.y = lerp(a.y, t.y, u); b.hand('L', { at, axis: v3(-.12, 0, 1), pole: v3(.22, 1, -.6), r: HANDLE }, lerp(2, -3, u) * D, lerp(14, -12, u) * D); b.dumbbell('L'); b.force(b.palm('L'), DOWN);
  },
});
def('hammer-curl', {
  gear: b => twoDb, look: { az: 40, el: 4, y: 1.0, d: 3.6 }, trace: 'dbL',
  pose(b, u) { stand(b, { pitch: lerp(0, -1.5, u) }); for (const s of ['L', 'R']) { const sg = SG[s], fw = lerp(2, 12, smooth(u, .4, 1)) * D, th = lerp(9, 134, u) * D, fo = v3(sg * lerp(.14, .02, u), -Math.cos(fw + th), Math.sin(fw + th)); b.arm(s, sideDir(sg, 8 * D, fw), fo, v3(0, Math.sin(fw + th), Math.cos(fw + th)), {}); b.dumbbell(s); b.force(b.palm(s), DOWN); } },
});
def('dumbbell-romanian-deadlift', {
  gear: b => twoDb, look: { az: 66, el: 5, y: .85, d: 4.0 }, trace: 'dbL', kg: 20,
  pose(b, u) { const c = hinge(b, u, { top: .8138, low: .46, z: .075, w: .19, over: .0, over0: -.10, x: .125, knee: [[0, 4], [.4, 13], [1, 20]] }); b.feet(.125, 6 * D, -.05); for (const s of ['L', 'R']) { const sg = SG[s]; b.hand(s, { at: v3(sg * .20, c.y, c.z + .035 - .03 * smooth(u, 0, .7)), axis: v3(-1 * sg, 0, lerp(.25, .12, u)), pole: v3(sg * .3, 0, -1), r: HANDLE }, 0, 2 * D); b.dumbbell(s); b.force(b.palm(s), DOWN); } },
});
function split1(b, u, o) { // one leg in front (left), one behind (right)
  const down = lerp(o.h0, o.h1, u) * b.r.ky, z = lerp(o.z0 ?? 0, o.z1 ?? 0, u); b.torso({ hips: v3(0, down, z), pitch: lerp(o.p0 ?? 2, o.p1 ?? 12, u) * D, flex: -2 * D, neck: lerp(0, -8, u) * D, head: 0 }); b.foot('L', { x: .10, z: o.fz, out: 4 * D }); if (o.rear) b.footAt('R', o.rear, o.rq, o.rp || v3(-.05, -.5, 1), o.rt ?? 0); else b.foot('R', { x: -.10, z: o.bz, pitch: lerp(o.hp0 ?? 28, o.hp1 ?? 48, u) * D, out: 2 * D });
}
function hangDb(b, x = .272, z = .03, fwd = 0) { for (const s of ['L', 'R']) { const sg = SG[s], sh = b.r.lm('sp1', v3(sg * .19, 1.43, .02)); b.hand(s, { at: v3(sg * x, sh.y - .6249, sh.z + z), axis: v3(-sg * .08, 0, 1), pole: v3(sg * .3, 0, -1), r: HANDLE }, 0, 2 * D); b.dumbbell(s); b.force(b.palm(s), DOWN); } }
def('split-squat', { gear: b => twoDb, look: { az: 68, el: 5, y: .85, d: 4.1 }, trace: 'dbL', pose(b, u) { split1(b, u, { h0: .882, h1: .555, z0: -.02, z1: -.04, fz: .27, bz: -.50, p1: 9 }); hangDb(b); } });
def('bulgarian-split-squat', {
  gear: b => [...twoDb, ['bench', { z: -.88, turn: 1 }]], look: { az: 68, el: 5, y: .85, d: 4.3, z: -.2 }, trace: 'dbL',
  pose(b, u) { split1(b, u, { h0: .90, h1: .575, z0: -.03, z1: -.09, fz: .22, p0: 6, p1: 20, rear: v3(-.10, .497, -.75), rq: rot(158 * D, 0, 0), rp: v3(-.05, -.6, 1) }); hangDb(b); },
});
def('reverse-lunge', {
  gear: b => twoDb, look: { az: 60, el: 5, y: .85, d: 4.2 }, trace: 'dbL', swap: 1,
  pose(b, u) { const k = smooth(u, 0, .72), h = lerp(.96, .565, smooth(u, .18, 1)) * b.r.ky, z = lerp(-.02, -.245, k); b.torso({ hips: v3(0, h, z), pitch: lerp(1, 13, u) * D, flex: -2 * D, neck: -6 * u * D, head: 0 }); b.foot('L', { x: lerp(.12, .10, u), z: .0, out: 5 * D }); const lift = Math.sin(Math.PI * clamp(k)) * .07; b.foot('R', { x: lerp(-.12, -.10, u), z: lerp(0, -.70, k), y: lift, pitch: key(k, [0, 0], [.35, 32], [1, 50]) * D, out: 3 * D, toe: key(k, [0, 0], [.6, 24], [1, 50]) * D }); hangDb(b); },
});
def('overhead-triceps-extension', {
  gear: b => [['db', { id: 'db', kg: 12 }], ['bench', { z: -.05, turn: 1 }]], look: { az: 70, el: 5, y: 1.1, d: 3.8 }, trace: 'db',
  pose(b, u) { sit(b, 8, { z: .05, flex: -5, neck: 2 }); const sh = b.r.lm('sp1', v3(0, 1.45, .02)), ua = lerp(88, 100, u) * D, e = sh.clone().add(v3(0, .262 * Math.sin(ua) + .02, .262 * Math.cos(ua))), fa = lerp(92, 208, u) * D, L = .278 + .0839, d = v3(0, Math.sin(fa), Math.cos(fa)), c = e.clone().addScaledVector(d, L);
    const n = v3(0, d.z, -d.y); for (const s of ['L', 'R']) { const sg = SG[s]; b.hand(s, { at: c.clone().add(v3(sg * .035, 0, 0)), axis: v3(sg * .8, 0, 0).addScaledVector(n, .6), fd: v3(-sg * .75, .25, 0).addScaledVector(d, .65).normalize(), pole: v3(sg * .75, .4, 1), open: .12, r: .004, depth: .075 }, 7 * D, 2 * D); }
    const hang = v3(0, -1, 0).lerp(d.clone().negate(), .25).normalize(); b.put('db', c.clone().addScaledVector(hang, .088), new Q4().setFromUnitVectors(X, hang)); b.force(c, DOWN); },
});
Body.prototype.flat = function (s, fd, n) { const S = this.r.side[s], k = v3(-SG[s], 0, 0), f = fd.clone().normalize(), want = n.clone().negate(); // palm toward -n
  const m0 = new T4().makeBasis(S.fd, S.knuckle, S.fd.clone().cross(S.knuckle)), kn = f.clone().cross(want).normalize(), p0 = S.fd.clone().cross(S.knuckle).dot(S.palm) > 0 ? 1 : -1; kn.copy(want).multiplyScalar(p0).cross(f).normalize(); return new Q4().setFromRotationMatrix(new T4().makeBasis(f, kn, f.clone().cross(kn))).multiply(new Q4().setFromRotationMatrix(m0).invert()); };
// ================================================================ cables
const cableTo = (b, name, end, w = 1) => { if (b.r.mod?.cable) end = b.r.mod.cable(end); (b.g[name] = b.g[name] || { ends: [] }).ends.push(end.clone()); b.load.push({ p: end.clone(), to: name, w }); };
def('lat-pulldown', {
  gear: b => [['pulldown', { id: 'stack' }], ['latbar', { id: 'latbar' }]], look: { az: 140, el: 5, y: 1.25, d: 4.3 }, trace: 'latbar', cable: 1,
  pose(b, u) {
    b.torso({ hips: v3(0, .604, -.02), pitch: lerp(-3, -15, u) * D, flex: lerp(-3, -9, u) * D, neck: lerp(-4, -2, u) * D, head: 0 }); for (const s of ['L', 'R']) b.foot(s, { x: SG[s] * .17, z: .36, out: 8 * D, pole: v3(SG[s] * .1, 1, .6) });
    const ch = b.r.lm('sp1', v3(0, 1.40, .175)), sh = b.r.lm('sp1', v3(0, 1.435, .02)), c = v3(0, lerp(sh.y + .649, ch.y, u), lerp(.14, ch.z, smooth(u, .1, 1)));
    b.bar(c, .40, { pole: sg => v3(1.0, -1, lerp(.35, -.12, u)), up: lerp(15, -6, smooth(u, 0, .45)) * D, fwd: lerp(3, -11, u) * D }); b.put('latbar', c); cableTo(b, 'stack', c.clone().add(v3(0, .075, 0)));
  },
});
def('seated-cable-row', {
  gear: b => [['rowmachine', { id: 'stack' }], ['vhandle', { id: 'handle' }]], look: { az: 64, el: 7, y: .8, d: 3.9, z: .3 }, trace: 'handle', cable: 1,
  pose(b, u) {
    b.torso({ hips: v3(0, .538, -.12), pitch: lerp(13, -4, u) * D, flex: lerp(6, -8, u) * D, neck: lerp(-10, 0, u) * D, head: 0 }); const q = rot(-32 * D, 0, 0); for (const s of ['L', 'R']) b.footAt(s, v3(SG[s] * .14, .415, .645), q, v3(SG[s] * .25, 1, .2));
    const sh = b.r.lm('sp1', v3(0, 1.43, .02)), bl = b.r.lm('sp3', v3(0, 1.16, .165)), c = v3(0, lerp(.77, bl.y, u), lerp(sh.z + .604, bl.z + .035, u)); for (const s of ['L', 'R']) { const sg = SG[s]; b.hand(s, { at: c.clone().add(v3(sg * .062, 0, 0)), axis: v3(sg * -.10, 1, .16), pole: v3(sg * .35, -1, -.55), r: HANDLE }, lerp(2, -4, u) * D, lerp(15, -16, u) * D); }
    b.put('handle', c); cableTo(b, 'stack', c.clone().add(v3(0, 0, .135)));
  },
});
function atTower(b, o = {}) { stand(b, { pitch: o.pitch ?? 8, flex: o.flex ?? 2, neck: o.neck ?? -4, bend: o.bend ?? .992, z: o.z ?? -.07, x: .13 }); }
def('triceps-pushdown', {
  gear: b => [['tower', { id: 'stack', z: .78, y: 2.02 }], ['shortbar', { id: 'bar2' }]], look: { az: 118, el: 5, y: 1.15, d: 3.8, z: .2 }, trace: 'bar2', cable: 1,
  pose(b, u) { atTower(b, { pitch: 11, flex: 3 }); const sh = b.r.lm('sp1', v3(0, 1.425, .02)), fw = lerp(9, 5, u) * D, e = sh.clone().add(v3(0, -.258 * Math.cos(fw), .258 * Math.sin(fw))), a = lerp(112, 14, u) * D, L = .278 + .105, c = v3(0, e.y - L * Math.cos(a), e.z + L * Math.sin(a)); b.bar(c, .165, { pole: v3(.12, -.4, -1), ext: -4 * D, up: -4 * D, fwd: 2 * D }); b.put('bar2', c); cableTo(b, 'stack', c.clone().add(v3(0, .05, 0))); },
});
def('straight-arm-pulldown', {
  gear: b => [['tower', { id: 'stack', z: 1.12, y: 2.02 }], ['shortbar', { id: 'bar2' }]], look: { az: 112, el: 5, y: 1.15, d: 4.2, z: .3 }, trace: 'bar2', cable: 1,
  pose(b, u) { atTower(b, { pitch: lerp(24, 14, u), flex: lerp(2, 0, u), neck: -10, bend: .985, z: -.10 }); const a = lerp(118, 24, u) * D, up = lerp(6, -5, u) * D, fw = lerp(6, -4, u) * D; b.r.girdle('L', up, fw, v3(0, -Math.cos(a), Math.sin(a))); const sh = b.r.p('ua0L').clone(), L = .6228, c = v3(0, sh.y - L * Math.cos(a), sh.z + L * Math.sin(a)); b.bar(c, .20, { pole: v3(1, .5, -.1), up, fwd: fw }); b.put('bar2', c); cableTo(b, 'stack', c.clone().add(v3(0, .02, .05))); },
});
def('face-pull', {
  gear: b => [['tower', { id: 'stack', z: 1.35, y: 1.72 }], ['rope', { id: 'rope' }]], look: { az: 40, el: 6, y: 1.3, d: 3.9, z: .3 }, trace: 'rope', cable: 1,
  pose(b, u) { stand(b, { pitch: -4, flex: -2, neck: 2, z: -.06, x: .14, bend: .99 }); const sh = b.r.lm('sp1', v3(0, 1.43, .02)), k = v3(0, lerp(sh.y + .05, sh.y + .20, u), lerp(sh.z + .74, sh.z + .44, u)); const ends = []; for (const s of ['L', 'R']) { const sg = SG[s], at = v3(sg * lerp(.055, .235, u), lerp(sh.y + .02, sh.y + .185, u), lerp(sh.z + .6502, sh.z + .135, u)); ends.push(at); b.hand(s, { at, axis: v3(-sg * lerp(.25, .75, u), lerp(.95, .25, u), lerp(-.25, -.62, u)), pole: v3(sg * 1.2, lerp(-.4, .02, u), lerp(.1, -.35, u)), r: .0135 }, lerp(0, 4, u) * D, lerp(12, -13, u) * D); } b.g.rope = { p: k, ends }; cableTo(b, 'stack', k); },
});
def('cable-fly', {
  gear: b => [['tower', { id: 'stackL', x: 1.35, z: -.22, y: 1.62, yaw: -90 }], ['tower', { id: 'stackR', x: -1.35, z: -.22, y: 1.62, yaw: 90 }], ['handle', { id: 'hL' }], ['handle', { id: 'hR' }]], look: { az: 22, el: 9, y: 1.15, d: 4.6 }, trace: 'hL', cable: 1,
  pose(b, u) { b.torso({ hips: v3(0, .905 * b.r.ky, .10), pitch: 13 * D, flex: -2 * D, neck: -6 * D }); b.foot('L', { x: .10, z: .22, out: 5 * D }); b.foot('R', { x: -.11, z: -.36, pitch: 30 * D, out: 6 * D }); for (const s of ['L', 'R']) { const sg = SG[s], an = lerp(80, 6, u) * D, be = lerp(16, 24, u) * D, dn = lerp(.10, .30, u), ua = v3(sg * Math.sin(an), -dn, Math.cos(an)), f = v3(sg * Math.sin(an - be), -dn - .06, Math.cos(an - be)); const at = b.arm(s, ua, f, v3(sg * lerp(.0, -.2, u), lerp(.95, .9, u), lerp(.3, .3, u)), { fwd: lerp(-8, 11, u) * D, pole: v3(sg, 0, -.3) }); const S = b.r.side[s], pn = S.palm.clone().applyQuaternion(b.r.q('hand' + s)), a = b.gripAxis(s); const pul = v3(sg * 1.19, 1.62, -.22), dir = pul.clone().sub(at).normalize(); const x = a.clone(), yy = dir.clone().addScaledVector(x, -dir.dot(x)).normalize(); b.put('h' + s, at, new Q4().setFromRotationMatrix(new T4().makeBasis(x, yy, x.clone().cross(yy)))); cableTo(b, 'stack' + s, at.clone().addScaledVector(yy, .115)); } },
});
const KNEEL = .062;
function kneel(b, hip, o = {}) { b.torso({ hips: hip, ...o }); for (const s of ['L', 'R']) { const kz = (o.kz ?? .02); b.footAt(s, v3(SG[s] * 0.115, .088, kz - .440), rot(163 * D, 0, 0), v3(SG[s] * .02, -.6, 1), 0); } }
def('cable-crunch', {
  gear: b => [['tower', { id: 'stack', z: .80, y: 1.95 }], ['rope', { id: 'rope' }], ['mat', { z: -.1 }]], look: { az: 76, el: 7, y: .75, d: 3.7, z: .1 }, trace: 'rope', cable: 1,
  pose(b, u) { kneel(b, v3(0, .510, -.045), { pitch: lerp(14, 30, u) * D, flex: lerp(0, 62, u) * D, neck: lerp(2, 20, u) * D, head: 8 * D }); const ends = [], k = b.r.lm('head', v3(0, 1.84, .23)); for (const s of ['L', 'R']) { const sg = SG[s], at = b.r.lm('head', v3(sg * .122, 1.675, .075)); ends.push(at); b.hand(s, { at, axis: at.clone().sub(k), pole: v3(sg * .35, -1, .75).applyQuaternion(b.r.chest), r: .0135 }, 0, 8 * D); } b.g.rope = { p: k, ends }; cableTo(b, 'stack', k); },
});
// ================================================================ machines
const pressBody = b => layDown(b, { P: v3(0, .37, -.13), n: v3(0, Math.cos(46 * D), Math.sin(46 * D)), al: v3(0, Math.sin(46 * D), -Math.cos(46 * D)), f: 2 * D, s: .483 }); // on the pad of the leg press
def('leg-press', {
  gear: b => [['legpress', { id: 'press' }], ['sled', { id: 'sled' }]], look: { az: 82, el: 8, y: .85, d: 4.6, z: .35 }, trace: 'sled',
  pose(b, u) { const h = v3(0, .43, -.05), d = v3(0, Math.SQRT1_2, Math.SQRT1_2), L = lerp(.882, .50, u) * b.r.lk; pressBody(b); const o = h.clone().addScaledVector(d, L).add(v3(0, .02, -.02)), q = rot(-135 * D, 0, 0); for (const s of ['L', 'R']) { const sg = SG[s]; b.footAt(s, o.clone().add(v3(sg * .17, 0, 0)), rot(-135 * D, 0, 0).multiply(rot(0, sg * 10 * D, 0)), v3(sg * .32, .75, -.65)); b.hand(s, { at: v3(sg * .30, .42, -.03), axis: v3(0, .5, 1), pole: v3(sg * .8, .1, -1), r: HANDLE }); }
    b.put('sled', o.clone().addScaledVector(d, b.r.r('footL').y)); b.force(o, d.clone().negate()); },
});
const seatKnee = (b, ang, o) => { for (const s of ['L', 'R']) { const hip = b.r.at('pelvis', b.r.r('th0' + s)), S = b.r.side[s], k = v3(SG[s] * .115, o.ky, hip.z + Math.sqrt(S.c * S.c - (o.ky - hip.y) ** 2 - (SG[s] * .115 - hip.x) ** 2)), an = k.clone().add(v3(0, -Math.cos(ang) * S.d, Math.sin(ang) * S.d)); b.footAt(s, an, rot(-ang + (o.pt ?? 8) * D, 0, 0), k.clone().sub(hip.clone().add(an).multiplyScalar(.5)).add(v3(0, .02, .02))); b.g.knee = { p: v3(0, k.y, k.z) }; } };
const holdSeat = (b, y = .60, z = -.02) => { for (const s of ['L', 'R']) b.hand(s, { at: v3(SG[s] * .275, y, z), axis: v3(0, 0, 1), pole: v3(SG[s] * .55, 0, -.9), r: HANDLE }, 0, 0); };
def('leg-extension', {
  gear: b => [['legmachine', { id: 'lm' }], ['lever', { id: 'lever', front: 1 }]], look: { az: 72, el: 6, y: .8, d: 3.8, z: .15 }, trace: 'foot',
  pose(b, u) { b.torso({ hips: v3(0, .634, .012), pitch: -14 * D, flex: -4 * D, neck: 8 * D }); const a = lerp(-12, 84, u) * D; seatKnee(b, a, { ky: .634, pt: 4 }); holdSeat(b); const k = b.g.knee.p; b.put('lever', k, rot(-a, 0, 0)); const pad = v3(0, -.355, .10).applyQuaternion(rot(-a, 0, 0)).add(k); b.g.trace = { p: pad }; b.load.push({ p: pad, d: v3(0, -Math.sin(a), -Math.cos(a)), w: 1 }); },
});
def('seated-leg-curl', {
  gear: b => [['legmachine', { id: 'lm', thigh: 1 }], ['lever', { id: 'lever', front: 0 }]], look: { az: 78, el: -9, y: .8, d: 3.8, z: .15 }, trace: 'foot',
  pose(b, u) { b.torso({ hips: v3(0, .634, .012), pitch: -14 * D, flex: -4 * D, neck: 8 * D }); const a = lerp(84, -16, u) * D; seatKnee(b, a, { ky: .634, pt: -4 }); holdSeat(b); const k = b.g.knee.p; b.put('lever', k, rot(-a, 0, 0)); const pad = v3(0, -.375, -.09).applyQuaternion(rot(-a, 0, 0)).add(k); b.g.trace = { p: pad }; b.load.push({ p: pad, d: v3(0, Math.sin(a), Math.cos(a)), w: 1 }); },
});
def('machine-chest-press', {
  gear: b => [['chestpress', { id: 'cp' }], ['cparms', { id: 'arms' }]], look: { az: 55, el: 7, y: 1.0, d: 3.9 }, trace: 'arms',
  pose(b, u) { sit(b, 7, { z: .034, y: .47, flex: -5, neck: 3, fz: .42 }); const sh = b.r.lm('sp1', v3(0, 1.43, .02)), P = v3(0, 1.72, .20), y0 = sh.y - .10, R = P.y - y0, zt = lerp(sh.z + .175, sh.z + .618, u), an = Math.asin((zt - P.z) / Math.hypot(R, .0)), at0 = v3(0, P.y - R * Math.cos(an), zt); for (const s of ['L', 'R']) { const sg = SG[s]; b.hand(s, { at: at0.clone().add(v3(sg * .265, 0, 0)), axis: v3(-sg, 0, 0), pole: v3(sg * 1.0, -.75, -.4), ext: 6 * D, r: .017 }, -3 * D, lerp(-13, -4, u) * D); } b.put('arms', P, rot(-an, 0, 0)); b.g.arms.R = R; b.g.trace = { p: at0.clone().add(v3(.265, 0, 0)) }; b.load.push({ p: at0, d: v3(0, 0, -1), w: 1 }); },
});
const footLift = (b, pitch) => { const a = b.r.r('footL'), t = b.r.r('toeL'), w = v3(t.x - a.x, t.y - a.y, t.z - a.z); return { dy: w.y - w.clone().applyQuaternion(rot(pitch, 0, 0)).y, dz: w.z - w.clone().applyQuaternion(rot(pitch, 0, 0)).z }; };
def('standing-calf-raise', {
  gear: b => [...twoDb, ['step', { h: .12, z: .215 }]], look: { az: 70, el: 4, y: .8, d: 4.0 }, trace: 'hip', kg: 20,
  pose(b, u) { const p = lerp(-17, 40, u) * D, l = footLift(b, p), h = .12; b.torso({ hips: v3(0, (.9599 * b.r.ky) + h + l.dy, l.dz - .02), pitch: 1 * D, neck: 0 }); for (const s of ['L', 'R']) b.foot(s, { x: SG[s] * .115, z: -.05, y: h, pitch: p, out: 4 * D, toe: Math.max(0, p) }); hangDb(b, .235, .02); b.load = []; b.force(b.r.p('toeL'), UP); b.g.trace = { p: b.r.lm('pelvis', v3(.17, .95, 0)) }; },
});
def('seated-calf-raise', {
  gear: b => [['calfmachine', { id: 'cm' }], ['calfarm', { id: 'arm' }]], look: { az: 66, el: 6, y: .6, d: 3.5, z: .2 }, trace: 'knee',
  pose(b, u) { const p = lerp(-20, 34, u) * D, h = .10; b.torso({ hips: v3(0, .548, -.02), pitch: 3 * D, flex: 0, neck: 4 * D }); for (const s of ['L', 'R']) b.foot(s, { x: SG[s] * .115, z: .36, y: h, pitch: p, out: 2 * D, pole: v3(SG[s] * .02, 1, .3) }); const k = b.r.p('shL'), P = v3(0, .60, .95), a = Math.atan2(k.y + .108 - P.y, P.z - (k.z - .035)); b.put('arm', P, rot(a, 0, 0)); b.g.trace = { p: k.clone().add(v3(0, .06, 0)) }; const hp = v3(0, .23, -.44).applyQuaternion(rot(a, 0, 0)).add(P); for (const s of ['L', 'R']) b.hand(s, { at: hp.clone().add(v3(SG[s] * .11, 0, 0)), axis: v3(-SG[s], 0, 0), pole: v3(SG[s] * .6, -1, -.2), r: HANDLE }); b.force(b.r.p('toeL'), UP); },
});
// ================================================================ bodyweight
def('chin-up', {
  gear: b => [['pullbar', { y: 2.42, z: 0 }]], look: { az: 40, el: -2, y: 1.6, d: 4.2 }, trace: 'chest',
  pose(b, u) { const c = v3(0, 2.42, 0), sy = lerp(2.42 - .7371, 2.42 - .150, u), sz = key(u, [0, -.01], [.5, -.15], [1, -.15]); b.anchor({ pitch: lerp(2, -13, smooth(u)) * D, flex: lerp(-3, -9, u) * D, neck: -6 * D, head: -4 * D }, 'sp1', v3(0, 1.435, .019), v3(0, sy, sz)); for (const s of ['L', 'R']) { const h = b.r.at('pelvis', b.r.r('th0' + s)); b.footAt(s, h.clone().add(v3(SG[s] * -.01, -.72, lerp(-.2, -.24, u) + SG[s] * .02)), rot(48 * D, 0, 0), v3(SG[s] * .12, 0, 1), 0); } b.bar(c, .205, { under: 1, pole: sg => v3(.35, -.7, 1), up: lerp(16, -6, smooth(u, 0, .45)) * D, fwd: lerp(6, -7, u) * D }); b.force(c, UP); b.g.trace = { p: b.r.lm('sp1', v3(0, 1.36, .13)) }; },
});
function plankBody(b, sy, zf, o = {}) { // straight line from the balls of the feet to the shoulders
  const pt = (o.fp ?? 60) * D, l = footLift(b, pt), an = v3(0, b.r.r('footL').y + l.dy, zf + l.dz), S = b.r.side.L, leg = (S.c + S.d) * .997, tr = b.r.tr, p = Math.acos(clamp((sy - an.y) / (leg + tr))), d = v3(0, Math.cos(p), Math.sin(p)); b.torso({ hips: an.clone().addScaledVector(d, leg), pitch: p + (o.sag ?? 0) * D, flex: (o.flex ?? 0) * D, neck: (o.neck ?? -8) * D, head: -4 * D }); for (const s of ['L', 'R']) b.foot(s, { x: SG[s] * (o.x ?? .09), z: zf, pitch: pt, pole: v3(0, -1, .3), toe: pt }); return p; }
def('push-up', {
  gear: b => [['mat', { z: -.42, l: 2.1 }]], look: { az: 62, el: 9, y: .35, d: 3.9, z: -.45 }, trace: 'chest',
  pose(b, u) { plankBody(b, lerp(.600, .190, u), -1.32, { flex: 1, neck: lerp(-10, -20, u) }); const sh = v3(0, 0, .055); for (const s of ['L', 'R']) { const sg = SG[s]; b.hand(s, { at: v3(sg * .285, .022, .055), q: b.flat(s, v3(sg * .12, 0, 1), UP), open: 0, spread: .12, r: .002, depth: .07, pole: v3(sg * .85, lerp(0, .5, u), -1) }, -2 * D, lerp(9, -13, u) * D); } b.force(v3(0, 0, .055), UP); b.g.trace = { p: b.r.lm('sp1', v3(0, 1.30, .13)) }; },
});
def('dip', {
  gear: b => [['dipbars', {}]], look: { az: 52, el: 4, y: 1.25, d: 4.0 }, trace: 'chest',
  pose(b, u) { const y = 1.18, sy = lerp(y + .6501, y + .245, u), sz = lerp(.0, .09, u); b.anchor({ pitch: lerp(5, 27, u) * D, flex: lerp(0, 5, u) * D, neck: lerp(-2, -16, u) * D, head: -4 * D }, 'sp1', v3(0, 1.435, .019), v3(0, sy, sz)); for (const s of ['L', 'R']) { const sg = SG[s], h = b.r.at('pelvis', b.r.r('th0' + s)); b.footAt(s, h.clone().add(v3(-sg * .02, -.60, -.42 - sg * .03)), rot(70 * D, 0, 0), v3(sg * .1, -.3, 1), 0); b.hand(s, { at: v3(sg * .285, y, 0), axis: v3(0, 0, 1), pole: v3(sg * lerp(.25, .35, u), .2, -1), r: .0205, ext: 6 * D }, lerp(-8, 6, u) * D, lerp(2, -8, u) * D); } b.force(v3(0, y, 0), UP); b.g.trace = { p: b.r.lm('sp1', v3(0, 1.36, .13)) }; },
});
def('inverted-row', {
  gear: b => [['uprights', { z: -.10, y: .97, low: 1 }], ['bar', { empty: 1 }]], look: { az: 62, el: 8, y: .65, d: 4.0, z: .25 }, trace: 'chest',
  pose(b, u) { const c = v3(0, .97, -.05), sy = lerp(.97 - .6186, .97 - .155, u), an = v3(0, .075, 1.12), S = b.r.side.L, leg = (S.c + S.d) * .997, tr = b.r.tr, e = Math.asin((sy - an.y - .02) / (leg + tr)), d = v3(0, Math.sin(e), -Math.cos(e)), p = -(90 * D - e); b.torso({ hips: an.clone().addScaledVector(d, leg), pitch: p, flex: lerp(-2, -7, u) * D, neck: 4 * D }); for (const s of ['L', 'R']) b.footAt(s, v3(SG[s] * .10, .075, 1.12), rot(p + 6 * D, SG[s] * 6 * D, 0), v3(0, 1, .1)); b.bar(c, .33, { pole: sg => v3(1.0, -1, .55), fwd: lerp(9, -14, u) * D, up: -2 * D }); b.put('bar', c); b.force(c, UP); b.g.trace = { p: b.r.lm('sp1', v3(0, 1.30, .14)) }; },
});
def('plank', {
  gear: b => [['mat', { z: -.42, l: 2.1 }]], look: { az: 66, el: 9, y: .3, d: 3.7, z: -.45 }, hold: 1,
  pose(b, u) { const br = Math.sin(u * Math.PI) * .8; plankBody(b, .366, -1.33, { flex: 2 + br, neck: -4 }); for (const s of ['L', 'R']) { const sg = SG[s], sh = b.r.lm('sp1', v3(sg * .19, 1.43, .02)); b.arm(s, v3(sg * .02, -1, .05), v3(-sg * .34, .055, 1), v3(0, 1, .02), { r: .012, pole: v3(0, -1, 0), fwd: 5 * D }); } b.force(v3(0, .02, .1), UP); },
});
def('side-plank', {
  gear: b => [['mat', { x: 0, z: 0, l: 2.0, turn: 1 }]], look: { az: 14, el: 7, y: .38, d: 3.7 }, hold: 1,
  pose(b, u) { const br = Math.sin(u * Math.PI) * .6, a = -73 * D, Q = rot(0, 0, a), S = b.r.side.L; const an = v3(-.86, .085, 0), d = Y.clone().applyQuaternion(Q), leg = (S.c + S.d) * .995, hipL = an.clone().addScaledVector(d, leg); const mid = hipL.clone().add(v3(-.113, 0, 0).applyQuaternion(Q)); b.torso({ hips: mid, pelvisQ: Q, side: (-6 + br) * D, neck: 0 }); for (const s of ['L', 'R']) { const f = s === 'L' ? an : an.clone().add(v3(-.03, .115, -.02)); b.footAt(s, f, Q.clone().multiply(rot(8 * D, 0, 0)), v3(0, 0, 1)); }
    b.arm('L', v3(.02, -1, 0), v3(.12, .05, 1), v3(0, 1, 0), { r: .012, pole: v3(0, -1, 0), up: 5 * D }); const h = b.r.lm('pelvis', v3(-.175, .985, .02)); b.hand('R', { at: h, q: b.flatAny('R', v3(-.1, -.75, .55).applyQuaternion(Q), v3(-1, 0, .1).applyQuaternion(Q)), open: .15, r: .004, pole: v3(-1, .3, -.9).applyQuaternion(Q) }); b.force(v3(.45, 0, 0), UP); },
});
Body.prototype.flatAny = function (s, fd, n) { const S = this.r.side[s], f = fd.clone().normalize(), want = n.clone().negate(); const p0 = S.fd.clone().cross(S.knuckle).dot(S.palm) > 0 ? 1 : -1, kn = want.multiplyScalar(p0).cross(f).normalize(); const m0 = new T4().makeBasis(S.fd, S.knuckle, S.fd.clone().cross(S.knuckle)); return new Q4().setFromRotationMatrix(new T4().makeBasis(f, kn, f.clone().cross(kn))).multiply(new Q4().setFromRotationMatrix(m0).invert()); };
def('hanging-knee-raise', {
  gear: b => [['pullbar', { y: 2.42, z: 0 }]], look: { az: 58, el: 0, y: 1.45, d: 4.3 }, trace: 'knee',
  pose(b, u) { const c = v3(0, 2.42, 0); b.anchor({ pitch: lerp(2, -26, u) * D, flex: lerp(-2, 34, u) * D, neck: lerp(-2, 6, u) * D }, 'sp1', v3(0, 1.435, .019), v3(0, 1.7066, lerp(-.01, -.035, u))); const S = b.r.side.L, th = lerp(3, 112, u) * D, kn = lerp(6, 104, smooth(u, 0, .85)) * D; for (const s of ['L', 'R']) { const sg = SG[s], h = b.r.at('pelvis', b.r.r('th0' + s)), k = h.clone().add(v3(-sg * .02, -Math.cos(th) * S.c, Math.sin(th) * S.c)), a = th - kn, an = k.clone().add(v3(0, -Math.cos(a) * S.d, Math.sin(a) * S.d)); b.footAt(s, an, rot(-a + 28 * D, 0, 0), k.clone().sub(h.clone().add(an).multiplyScalar(.5)).add(v3(0, .005, .01))); } b.bar(c, .30, { pole: sg => v3(1, -.4, .25), up: 13 * D, fwd: 2 * D }); b.force(c, UP); b.g.trace = { p: b.r.p('shL').clone() }; b.legW = 1; },
});
const headHands = (b) => { for (const s of ['L', 'R']) { const sg = SG[s], hq = b.r.q('head'), at = b.r.lm('head', v3(sg * .098, 1.655, -.005)); b.hand(s, { at, q: b.flatAny(s, v3(sg * .05, .45, -.8).applyQuaternion(hq), v3(sg, 0, -.05).applyQuaternion(hq)), open: .22, r: .004, depth: .115, pole: v3(sg, -.15, .05).applyQuaternion(b.r.chest) }, 2 * D, 0); } };
def('crunch', {
  gear: b => [['mat', { z: -.15, l: 1.9 }]], look: { az: 72, el: 10, y: .28, d: 3.5, z: -.1 }, trace: 'chest',
  pose(b, u) { const t0 = FLAT(b, -4); b.torso({ hips: v3(0, t0.hips.y, 0), pitch: t0.pitch + 3 * D * u, flex: t0.flex + 27 * D * u, flexUp: lerp(0, 16, u) * D, neck: lerp(t0.neck, 12 * D, u), head: lerp(3, 8, u) * D }); for (const s of ['L', 'R']) b.foot(s, { x: SG[s] * .13, z: .40, out: 6 * D, pole: v3(SG[s] * .05, 1, .1) }); headHands(b); b.g.trace = { p: b.r.lm('sp1', v3(0, 1.36, .14)) }; b.force(b.r.lm('sp1', v3(0, 1.5, 0)), DOWN); },
});
def('dead-bug', {
  gear: b => [['mat', { z: -.15, l: 1.9 }]], look: { az: 64, el: 16, y: .3, d: 3.9, z: -.1 }, trace: 'foot', swap: 1,
  pose(b, u) { { const t0 = FLAT(b, 0); b.torso({ ...t0, hips: v3(0, t0.hips.y, 0) }); } const S = b.r.side.L, leg = (s, t) => { const h = b.r.at('pelvis', b.r.r('th0' + s)), th = lerp(90, 10, t) * D, a = lerp(4, 6, t) * D, k = h.clone().add(v3(-SG[s] * .01, Math.sin(th) * S.c, Math.cos(th) * S.c)), an = k.clone().add(v3(0, Math.sin(a) * S.d, Math.cos(a) * S.d)); b.footAt(s, an, rot(-90 * D + 22 * D, 0, 0), k.clone().sub(h.clone().add(an).multiplyScalar(.5)).add(v3(0, .01, 0))); }; leg('L', u); leg('R', 0); const arm = (s, t) => { const sg = SG[s], a = lerp(92, 166, t) * D, d = v3(sg * .05, Math.sin(a), Math.cos(a)); b.arm(s, d, d.clone().add(v3(0, .02, .02)), v3(0, -Math.cos(a), Math.sin(a)).multiplyScalar(1), { open: .12, r: .004, pole: v3(sg, 0, 0), up: 4 * D * t, fwd: lerp(8, 0, t) * D }); }; arm('R', u); arm('L', 0); b.g.trace = { p: b.r.p('footL').clone() }; b.legW = 1; b.force(b.r.p('footL'), DOWN); },
});
const bridgeBody = (b, u) => { const t0 = FLAT(b, -4); b.anchor({ pitch: lerp(t0.pitch, -118 * D, u), flex: lerp(t0.flex, 10 * D, u), neck: lerp(t0.neck, 27 * D, u), head: lerp(3, 8, u) * D }, 'sp1', v3(0, 1.41, -.085), v3(0, lerp(FLAT.y ??= (b.torso(t0), b.r.lm('sp1', v3(0, 1.41, -.085)).y), .012, u), -.455)); };
def('glute-bridge', {
  gear: b => [['mat', { z: -.15, l: 1.9 }]], look: { az: 70, el: 8, y: .3, d: 3.5, z: -.05 }, trace: 'hip',
  pose(b, u) { bridgeBody(b, u); for (const s of ['L', 'R']) { const sg = SG[s]; b.foot(s, { x: sg * .14, z: .36, out: 8 * D, pole: v3(sg * .1, 1, .2) }); b.hand(s, { at: v3(sg * .30, .022, .0929), q: b.flat(s, v3(sg * .10, 0, 1), UP), open: 0, spread: .05, r: .002, depth: .07, pole: v3(sg, .1, -.2) }); } b.g.trace = { p: b.r.lm('pelvis', v3(0, .95, .12)) }; b.force(b.r.p('footL'), UP); },
});
def('bird-dog', {
  gear: b => [['mat', { z: -.05, l: 1.9 }]], look: { az: 62, el: 9, y: .5, d: 3.9 }, trace: 'hand', swap: 1,
  pose(b, u) { b.torso({ hips: v3(0, .512, -.30), pitch: 80.7833 * D, flex: -4 * D, neck: -10 * D, head: -6 * D }); const S = b.r.side.L; { const h = b.r.at('pelvis', b.r.r('th0R')); b.footAt('R', v3(-.115, .078, h.z - .425), rot(163 * D, 0, 0), v3(0, -.6, 1), 0); }
    { const h = b.r.at('pelvis', b.r.r('th0L')), th = lerp(0, 90, u) * D, kn = lerp(90, 6, smooth(u, 0, .9)) * D, k = h.clone().add(v3(0, -Math.cos(th) * S.c, -Math.sin(th) * S.c)), a = Math.min(th + kn, 96 * D), an = k.clone().add(v3(0, -Math.cos(a) * S.d, -Math.sin(a) * S.d)); an.y = Math.max(an.y, .078); b.footAt('L', an, rot(lerp(163, 100, smooth(u, 0, .8)) * D, 0, 0), v3(0, -1, .3), 0); }
    const f = b.r.lm('sp1', v3(-.19, 1.43, .02)); b.hand('L', { at: v3(.19, .022, .20), q: b.flat('L', v3(.05, 0, 1), UP), open: 0, spread: .1, r: .002, depth: .07, pole: v3(.5, 0, -1) }, 0, 4 * D); const a = lerp(4, 96, u) * D, d = v3(-.02, -Math.cos(a), Math.sin(a)); if (u < .02) b.hand('R', { at: v3(-.19, .022, .20), q: b.flat('R', v3(-.05, 0, 1), UP), open: 0, spread: .1, r: .002, depth: .07, pole: v3(-.5, 0, -1) }, 0, 4 * D); else { const h0 = v3(-.19, .022, .20), h1 = f.clone().add(v3(-.03, .05, .60)), t = smooth(u, .02, 1), at = mix3(h0, h1, t); at.y += Math.sin(t * Math.PI) * .02; const q0 = b.flat('R', v3(-.05, 0, 1), UP), q1 = b.flatAny('R', v3(0, .04, 1), v3(-1, .15, 0)); b.hand('R', { at, q: q0.slerp(q1, smooth(u, .3, .9)), open: 0, spread: .1, r: .002, depth: .07, pole: v3(-.7, -.2, -.6) }, 6 * u * D, lerp(4, 8, u) * D); } b.g.trace = { p: b.r.p('handR').clone() }; b.legW = 1; b.force(b.r.p('footL'), DOWN); },
});
const crossArms = b => { for (const s of ['L', 'R']) { const sg = SG[s], q = b.r.chest, at = b.r.lm('sp1', v3(-sg * .075, 1.375 - (s === 'L' ? .02 : 0), .158 + (s === 'L' ? .03 : .004))); b.hand(s, { at, q: b.flatAny(s, v3(-sg, .42, -.10).applyQuaternion(q), v3(0, 0, 1).applyQuaternion(q)), open: .12, r: .004, pole: v3(sg * .5, -1, .35).applyQuaternion(q) }, 0, 12 * D); } };
def('back-extension', {
  gear: b => [['hyper', {}]], look: { az: 74, el: 6, y: .85, d: 3.9 }, trace: 'chest',
  pose(b, u) { const S = b.r.side.L, leg = (S.c + S.d) * .997, a = 48 * D, an = v3(0, .275, -.56), d = v3(0, Math.sin(a), Math.cos(a)); b.torso({ hips: an.clone().addScaledVector(d, leg), pitch: lerp(43, 100, u) * D, flex: lerp(-4, 22, u) * D, neck: lerp(-2, 4, u) * D }); for (const s of ['L', 'R']) b.footAt(s, v3(SG[s] * .10, an.y, an.z), rot(42 * D, 0, 0), v3(0, -.5, 1)); crossArms(b); b.g.trace = { p: b.r.lm('sp1', v3(0, 1.40, .17)) }; b.force(b.r.lm('sp1', v3(0, 1.42, 0)), DOWN); },
});
def('bodyweight-squat', {
  gear: b => [], look: { az: 50, el: 6, y: .85, d: 4.0 }, trace: 'hip',
  pose(b, u) { squatBody(b, u, { on: v3(0, 1.30, .19), z: .10, shin: 33, thigh: 103, f0: -1, f1: 2 }); for (const s of ['L', 'R']) { const sg = SG[s], a = lerp(12, 84, smooth(u, 0, .8)) * D, d = v3(sg * .02, -Math.cos(a), Math.sin(a)); b.arm(s, d, d.clone().add(v3(-sg * .03, .05, 0)), v3(0, Math.sin(a), Math.cos(a)), { open: .10, r: .004, pole: v3(sg, 0, -.4), fwd: 5 * u * D }); } b.g.trace = { p: b.r.lm('pelvis', v3(.17, .95, 0)) }; b.force(b.r.lm('sp1', v3(0, 1.2, .02)), DOWN); },
});
def('kettlebell-swing', {
  gear: b => [['kettlebell', { id: 'kb' }]], look: { az: 70, el: 5, y: .9, d: 4.2 }, trace: 'kb', swing: 1,
  pose(b, u) { const p = key(u, [0, 64], [.35, 40], [.7, 8], [1, -3]), sh = lerp(9, 2, u) * D, th = key(u, [0, 47], [.35, 32], [.7, 8], [1, 2]) * D, h = hipFrom(b, b.r.r('footL').y, -.05, 0, sh, th, 18 * D).add(v3(0, -.006, 0)); b.torso({ hips: h, pitch: p * D, flex: -4 * D, neck: lerp(-22, 0, u) * D, head: -4 * D }); b.feet(.225, 20 * D, -.05);
    const s0 = b.r.lm('sp1', v3(0, 1.43, .02)), a = key(u, [0, -31], [.35, 6], [.7, 48], [1, 86]) * D, L = .6342, c = v3(0, s0.y - L * Math.cos(a), s0.z + L * Math.sin(a)), d = c.clone().sub(s0).normalize(); for (const s of ['L', 'R']) b.hand(s, { at: c.clone().add(v3(SG[s] * .043, 0, 0)), axis: v3(-SG[s], 0, 0), pole: v3(SG[s], .1, -.2), r: .016 }, 0, lerp(8, 4, u) * D); b.put('kb', c, new Q4().setFromUnitVectors(DOWN, d)); b.force(c.clone().addScaledVector(d, .15), DOWN); },
});
// standing still, for the muscle map
def('stand', { gear: b => [], look: { az: 0, el: 3 }, pose(b, u) { stand(b, { x: .15 }); for (const s of ['L', 'R']) { const sg = SG[s]; b.arm(s, sideDir(sg, 27 * D, 0), v3(sg * .34, -1, .12), v3(0, .1, 1), { open: .22, r: .004 }); } } });
export { def, SG, BAR, HANDLE, DOWN, UP, BACKBAR, FRONTBAR, mix3, sideDir, hipFrom, squatBody, hinge, lie, sit, stand, dbPress, inclinePose, split1, hangDb, twoDb, cableTo, atTower, kneel, KNEEL, seatKnee, holdSeat, footLift, plankBody, headHands, crossArms, chestPt, layDown, FLAT, bridgeBody, pressBody };
