// The skeleton solver. It turns a short description of a pose (where the hips are, how the back is
// bent, what the hands hold, where the feet stand) into a rotation for every bone, using inverse
// kinematics so hands stay on the bar and feet stay on the floor.
// Axes: x = the figure's left, y = up, z = the way it faces. Metres and radians.
import { Vector3 as V3, Quaternion as Q4, Matrix4 as M4 } from '../vendor/three.module.min.js';
export { V3, Q4, M4 };
export const v3 = (x = 0, y = 0, z = 0) => new V3(x, y, z), X = v3(1), Y = v3(0, 1), Z = v3(0, 0, 1);
export const D = Math.PI / 180, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (x, a = 0, b = 1) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const ax = (a, r) => new Q4().setFromAxisAngle(a, r), rot = (x = 0, y = 0, z = 0) => ax(Y, y).multiply(ax(X, x)).multiply(ax(Z, z));
const TW = 72 * D; // middle of the forearm's natural turning range, measured from the rest pose (palms forward)
const SPINE = ['sp5', 'sp4', 'sp3', 'sp2', 'sp1'], BEND = [.16, .28, .26, .2, .1], TURN = [.08, .14, .22, .32, .24];
const basis = (a, b) => { // orthonormal frame from a main axis and a rough second axis
  const x = a.clone().normalize(), y = b.clone().addScaledVector(x, -b.dot(x)).normalize(), z = x.clone().cross(y); return new Q4().setFromRotationMatrix(new M4().makeBasis(x, y, z));
};
const between = (a0, b0, a1, b1) => basis(a1, b1).multiply(basis(a0, b0).invert());
export function twistOf(q, axis) { const d = q.x * axis.x + q.y * axis.y + q.z * axis.z; let a = 2 * Math.atan2(d, q.w); if (a > Math.PI) a -= 2 * Math.PI; if (a < -Math.PI) a += 2 * Math.PI; return a; }

export class Rig {
  constructor(info) {
    this.names = info.bones.map(b => b.n); this.n = this.names.length; this.i = {}; this.names.forEach((n, i) => this.i[n] = i);
    this.rest = info.bones.map(b => new V3(...b.p)); this.R = this.rest.map(() => new Q4()); this.P = this.rest.map(p => p.clone());
    this.tips = info.joints; this.mat = new Float32Array(this.n * 16);
    const r = n => this.rest[this.i[n]]; this.r = r;
    this.warp = info.warp; this.side = {};
    for (const s of ['L', 'R']) {
      const u0 = r('fa0' + s).clone().sub(r('ua0' + s)), f0 = r('hand' + s).clone().sub(r('fa0' + s)), t0 = r('sh' + s).clone().sub(r('th0' + s)), k0 = r('foot' + s).clone().sub(r('sh' + s));
      const knuckle = r('f21' + s).clone().sub(r('f51' + s)).normalize(), fd = r('f31' + s).clone().sub(r('hand' + s)); fd.addScaledVector(knuckle, -fd.dot(knuckle)).normalize();
      const palm = fd.clone().cross(knuckle).normalize(); if (info.palm ? palm.z < 0 : palm.y > 0) palm.negate(); // at rest the palms face forward
      const leg = r("foot" + s).clone().sub(r("th0" + s)).normalize(), hinge = Z.clone().cross(leg).normalize(); // the knee opens around this axis
      const kc = [2, 3, 4, 5].reduce((q, a) => q + r(`f${a}1${s}`).clone().sub(r('hand' + s)).dot(knuckle), 0) / 4 + .005;
      this.side[s] = { kc, u0, f0, h0: u0.clone().cross(f0).normalize(), a: u0.length(), b: f0.length(), t0, k0, c: t0.length(), d: k0.length(), hinge, knuckle, fd, palm, sg: s === 'L' ? 1 : -1 };
    }
    this.grips = {}; const S0 = this.side.L; this.tr = this.rest[this.i.ua0L].y - this.rest[this.i.th0L].y; this.sw = .19399 - this.rest[this.i.ua0L].x; this.hw = .11286 - this.rest[this.i.th0L].x; /* narrower shoulders and hips than the first figure: grips and feet move in by the same amount */ this.lk = (S0.c + S0.d) / .8891; this.ky = (S0.c + S0.d + this.rest[this.i.footL].y) / .9634; // leg length against the first figure: hip heights in moves.js are multiplied by it
  }
  p(n) { return this.P[this.i[n]]; }
  q(n) { return this.R[this.i[n]]; }
  // a point given in rest coordinates, carried by a bone
  at(bone, rest) { const i = this.i[bone]; return rest.clone().sub(this.rest[i]).applyQuaternion(this.R[i]).add(this.P[i]); }
  // the same for a landmark of the trunk or head written down for the first figure (1.80 m); the table moves it to this body
  lm(bone, p) {
    const w = this.warp; if (!w || !/^(sp|pelvis|neck|head)/.test(bone)) return this.at(bone, p);
    let i = 0; const n = w.y0.length; while (i < n - 2 && p.y > w.y0[i + 1]) i++; const f = clamp((p.y - w.y0[i]) / (w.y0[i + 1] - w.y0[i]), -.5, 1.5), g = k => lerp(w[k][i], w[k][i + 1], f);
    const b0 = g('b0'), f0 = g('f0'), b1 = g('b1'), f1 = g('f1'), t = (p.z - b0) / (f0 - b0), z = t < 0 ? b1 + p.z - b0 : t > 1 ? f1 + p.z - f0 : lerp(b1, f1, t); return this.at(bone, v3(p.x * g('x'), g('y1'), z));
  }
  dir(bone, d) { return d.clone().applyQuaternion(this.R[this.i[bone]]); }
  set(name, q, from) { const i = this.i[name]; this.R[i].copy(q); if (from) this.P[i].copy(this.at(from, this.rest[i])); }
  // pelvis + spine + neck
  // mod = what a wrong form changes in the right one: the back, a leg, a hand (see wrong.js)
  torso(t) {
    if (this.mod?.torso) t = this.mod.torso(t);
    const pr = t.pelvisQ || rot(t.pitch || 0, t.yaw || 0, t.roll || 0), i = this.i.pelvis, hip = this.r('th0L').clone().add(this.r('th0R')).multiplyScalar(.5);
    this.R[i].copy(pr); // t.hips = middle of the two hip joints in the world
    this.P[i].copy(this.rest[i]).sub(hip).applyQuaternion(pr).add(t.hips); this.hipMid = t.hips.clone();
    let prev = 'pelvis', q = pr.clone(); const f = t.flex || 0, up = t.flexUp || 0, sb = t.side || 0, tw = t.twist || 0;
    SPINE.forEach((b, k) => { q = q.clone().multiply(rot(f * BEND[k] + up * [0, 0, .2, .5, .3][k], tw * TURN[k], sb * BEND[k])); this.set(b, q, prev); prev = b; });
    const nk = t.neck ?? 0, hd = t.head ?? nk, turn = t.look || 0; // neck bend relative to the chest (+ = chin down)
    this.set('neck', q.clone().multiply(rot(nk * .6, turn * .4, 0)), 'sp1'); this.set('head', q.clone().multiply(rot(nk * .6 + hd * .6, turn, 0)), 'neck');
    this.chest = q;
  }
  // shoulder blade and collar bone: up (shrug), fwd (reach), plus the natural rise when the arm goes up
  girdle(s, up = 0, fwd = 0, dirUA) {
    const S = this.side[s], sg = S.sg; let el = 0, f = 0;
    if (dirUA) { const d = dirUA.clone().applyQuaternion(this.chest.clone().invert()); el = Math.acos(clamp(-d.y, -1, 1)); f = d.z; }
    const rise = smooth(el, 35 * D, 170 * D) * 34 * D, c = this.chest.clone().multiply(rot(0, -sg * (fwd * .7 + f * 6 * D), sg * (up + rise * .55 - 3 * D)));
    this.set('clav' + s, c, 'sp1');
    const g = this.chest.clone().multiply(rot(0, -sg * (fwd * 1.1 + f * 9 * D), sg * (up * .8 + rise * 1.0 - 3 * D))); this.set('scap' + s, g, 'clav' + s);
    this.p('ua0' + s).copy(this.at('scap' + s, this.r('ua0' + s)));
  }
  // two-bone reach. returns the middle joint
  static reach(A, T, a, b, pole) {
    const d = T.clone().sub(A); let L = d.length(); const max = (a + b) * .9995; d.multiplyScalar(1 / L); const over = L > max ? L - max : 0; L = Math.min(L, max);
    const x = (a * a - b * b + L * L) / (2 * L), h = Math.sqrt(Math.max(0, a * a - x * x)), p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-8) p.set(0, 0, -1); p.normalize();
    return { mid: A.clone().addScaledVector(d, x).addScaledVector(p, h), end: A.clone().addScaledVector(d, L), over, d, p };
  }
  // hand on a bar: h.at = point on the bar's centre line in the middle of the palm, h.axis = bar direction from
  // little finger to thumb, h.pole = where the elbow points, h.ext = wrist bend back, h.r = bar radius
  hand(s, h, up = 0, fwd = 0) {
    if (this.mod?.hand) [h, up, fwd] = this.mod.hand(s, h, up, fwd);
    const S = this.side[s], H = this.r('hand' + s); let q, W, sol, dir = null; const A = (h.axis || X).clone().normalize(), r = h.r ?? .0145;
    const depth = h.depth ?? .086, c0 = S.fd.clone().multiplyScalar(depth).addScaledVector(S.palm, r + .013).addScaledVector(S.knuckle, S.kc); // palm centre from the wrist, at rest
    let f = h.fd ? h.fd.clone() : null;
    for (let k = 0; k < 9; k++) {
      this.girdle(s, up, fwd, dir); const sh = this.p('ua0' + s);
      if (h.q) q = h.q.clone(); else {
        if (!f) f = h.at.clone().sub(sh).normalize();
        let fd = f.clone().addScaledVector(A, -f.dot(A)).normalize();
        if (!h.fd && h.ext) fd.applyQuaternion(ax(A, h.ext * S.sg * (h.flip || 1))); // bend the wrist
        q = between(S.fd, S.knuckle, fd, A);
      }
      W = h.wrist ? h.wrist.clone() : h.at.clone().sub(c0.clone().applyQuaternion(q));
      sol = Rig.reach(sh, W, S.a, S.b, h.pole || v3(0, -1, -.3)); dir = sol.mid.clone().sub(sh).normalize();
      if (!h.fd) { const nf = sol.end.clone().sub(sol.mid).normalize(); f = f ? f.lerp(nf, .8).normalize() : nf; }
    }
    const u = dir, fo = sol.end.clone().sub(sol.mid).normalize(), hinge = sol.p.clone().cross(sol.d).normalize();
    const full = between(S.u0, S.h0, u, hinge), sc = this.q('scap' + s), u0w = S.u0.clone().normalize().applyQuaternion(sc), sw = new Q4().setFromUnitVectors(u0w, u).multiply(sc);
    this.set('ua0' + s, sw.clone().slerp(full, .12), 'scap' + s); this.set('ua1' + s, sw.clone().slerp(full, .55), 'scap' + s); this.set('ua2' + s, full, 'scap' + s);
    const el = between(S.f0, S.h0, fo, hinge); this.set('fa0' + s, el, 'ua2' + s);
    let tw = twistOf(q.clone().multiply(el.clone().invert()), fo); const mid = S.sg * TW; if (tw - mid > Math.PI) tw -= 2 * Math.PI; if (mid - tw > Math.PI) tw += 2 * Math.PI; this.twist = this.twist || {}; this.twist[s] = tw;
    this.set('fa1' + s, ax(fo, tw * .5).multiply(el), 'ua2' + s); this.set('fa2' + s, ax(fo, tw * .95).multiply(el), 'ua2' + s);
    this.set('hand' + s, q, 'fa0' + s); this.p('hand' + s).copy(sol.end);
    this.fingers(s, h); this.over = Math.max(this.over || 0, sol.over); if (sol.over > .004) this.overAt = s;
  }
  fingers(s, h) {
    const S = this.side[s], key = s + (h.open !== undefined ? 'o' + h.open + '/' + (h.spread || 0) : 'r' + (h.r ?? .0145).toFixed(3) + (h.thumb || '')); let g = this.grips[key];
    if (!g) g = this.grips[key] = this.solveGrip(s, h); const q = this.q('hand' + s);
    for (let a = 1; a <= 5; a++) for (let b = 1; b <= 3; b++) this.set(`f${a}${b}${s}`, q.clone().multiply(g[a][b - 1]), b === 1 ? 'hand' + s : `f${a}${b - 1}${s}`);
  }
  // curl every finger until it touches the bar
  solveGrip(s, h) {
    const S = this.side[s], H = this.r('hand' + s), r = h.r ?? .0145, out = {}, k = S.knuckle.clone(), curlAxis = S.fd.clone().cross(S.palm).normalize(); // rotates fingers toward the palm
    const C = H.clone().addScaledVector(S.fd, h.depth ?? .086).addScaledVector(S.palm, r + .013);
    const pts = a => [1, 2, 3].map(b => this.r(`f${a}${b}${s}`).clone()).concat(new V3(...this.tips[`tip${a}${s}`]));
    const dist = p => { const e = p.clone().sub(C); return e.addScaledVector(k, -e.dot(k)).length(); }, half = [0, .0105, .009, .0085, .0085, .0075];
    for (let a = 2; a <= 5; a++) {
      const p = pts(a), qs = []; let q = new Q4(), base = p[0].clone(), acc = 0; // the scan holds the fingers apart: bring them together first
      const s0 = p[1].clone().sub(p[0]), fan = Math.atan2(s0.dot(k), s0.dot(S.fd)), unfan = new Q4().setFromUnitVectors(S.fd.clone().multiplyScalar(Math.cos(fan)).addScaledVector(k, Math.sin(fan)), S.fd.clone().multiplyScalar(Math.cos(fan * .22)).addScaledVector(k, Math.sin(fan * .22)));
      const spread = ax(S.palm, (h.spread || 0) * (a - 3.4) * S.sg).multiply(unfan);
      // straighten the relaxed rest curl first
      const natural = [0, 1, 2].map(b => { const d = p[b + 1].clone().sub(p[b]); return Math.atan2(d.dot(S.palm), d.dot(S.fd)); });
      for (let b = 0; b < 3; b++) {
        const seg = p[b + 1].clone().sub(p[b]); let ang;
        if (h.open !== undefined) ang = h.open * [35, 70, 95][b] * D - natural[b]; else {
          const lim = [95, 100, 70][b] * D, gap = r + half[a]; ang = b ? acc : -natural[0]; let hit = false;
          for (let t = 0; t <= 60; t++) { const an = acc + (b ? 0 : -natural[0]) + lim * t / 60, qq = ax(curlAxis, an), e = base.clone().add(seg.clone().applyQuaternion(qq)), m = base.clone().lerp(e, .55); ang = an; if (Math.min(dist(m), dist(e)) < gap && t > 0) { hit = true; break; } }
        }
        q = ax(curlAxis, ang).multiply(spread); qs.push(q); base = base.clone().add(seg.applyQuaternion(q)); acc = ang;
      }
      out[a] = qs;
    }
    { // thumb: search for the bend that wraps it round the bar from the other side (or lays it beside an open hand)
      const p = pts(1), sg = p.slice(1).map((e, i) => e.clone().sub(p[i])), hinge = sg[0].clone().cross(sg[2]).normalize(); if (hinge.lengthSq() < .5) hinge.copy(S.fd);
      const build = v => { const q1 = ax(X, v[0]).multiply(ax(Y, v[1])).multiply(ax(Z, v[2])), q2 = q1.clone().multiply(ax(hinge, v[3])), q3 = q2.clone().multiply(ax(hinge, v[4])); return [q1, q2, q3]; };
      const cost = v => { const q = build(v); let c = 0, e = p[0].clone(); const mid = [];
        for (let b = 0; b < 3; b++) { const n = e.clone().add(sg[b].clone().applyQuaternion(q[b])); mid.push(e.clone().lerp(n, .5), n); e = n; }
        c += .0006 * (v[0] ** 2 + v[1] ** 2 + v[2] ** 2) + .0002 * ((v[3] - .4) ** 2 + (v[4] - .5) ** 2) + (Math.max(0, -v[3]) + Math.max(0, -v[4]) + Math.max(0, v[3] - 1.2) + Math.max(0, v[4] - 1.3)) * .01;
        if (h.open !== undefined) { const t = e.clone().sub(p[0]).normalize(), w = S.fd.clone().multiplyScalar(.75).addScaledVector(k, .62 - h.open * .3).addScaledVector(S.palm, .05 + h.open * .75).normalize(); return c + .02 * (1 - t.dot(w)); }
        const g = r + .0105; mid.forEach((m, i) => { if (i > 1) { const d = dist(m) - g; c += d * d * (d < 0 ? 30 : 6); } else { const d = dist(m) - g; if (d < 0) c += d * d * 30; } });
        const rel = e.clone().sub(C), al = rel.dot(k), idx = this.r(`f21${s}`).clone().sub(C).dot(k), want = h.thumb === 'along' ? S.palm.clone().multiplyScalar(.2).addScaledVector(S.fd, -1) : S.palm.clone().addScaledVector(S.fd, -.12); rel.addScaledVector(k, -al).normalize();
        return c + .004 * (1 - rel.dot(want.normalize())) + 1.5 * (al - idx + .004) ** 2; };
      let best = [0, 0, 0, .3, .3], bc = cost(best), seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - .5;
      for (let i = 0; i < 1500; i++) { const st = i < 700 ? 1.1 : i < 1100 ? .3 : .08, v = best.map(x => x + rnd() * st * (rnd() > 0 ? 1 : .2)), c = cost(v); if (c < bc) { bc = c; best = v; } }
      out[1] = build(best);
    }
    return out;
  }
  // foot on the floor (or a plate): f.at = ankle joint position, f.q = foot rotation, f.pole = where the knee points
  leg(s, f) {
    if (this.mod?.leg) f = this.mod.leg(s, f);
    const S = this.side[s], hip = this.at('pelvis', this.r('th0' + s)), q = f.q || new Q4(), sol = Rig.reach(hip, f.at, S.c, S.d, f.pole || Z);
    const t = sol.mid.clone().sub(hip).normalize(), k = sol.end.clone().sub(sol.mid).normalize(), hinge = sol.p.clone().cross(sol.d).normalize();
    const h0 = S.hinge, full = between(S.t0, h0, t, hinge), pq = this.q('pelvis'), sw = new Q4().setFromUnitVectors(S.t0.clone().normalize().applyQuaternion(pq), t).multiply(pq);
    this.set('th0' + s, sw.clone().slerp(full, .15), 'pelvis'); this.set('th1' + s, sw.clone().slerp(full, .6), 'pelvis'); this.set('th2' + s, full, 'pelvis');
    this.set('sh' + s, between(S.k0, h0, k, hinge), 'th2' + s); this.set('foot' + s, q, 'sh' + s); this.p('foot' + s).copy(sol.end);
    this.set('toe' + s, q.clone().multiply(ax(X, -(f.toe || 0))), 'foot' + s); this.over = Math.max(this.over || 0, sol.over); if (sol.over > .004) this.overAt = 'leg' + s;
  }
  // ankle joint position for a foot flat on the floor with the given heel spot
  ankle(s, x, z, q = new Q4(), y = 0) { const r = this.r('foot' + s); return v3(0, r.y, 0).applyQuaternion(q).add(v3(x, y, z)); }
  finish() { // half-way bones keep the joints round, then write the matrices
    const h = (n, a, b, k = .5) => { for (const s of ['L', 'R']) { const i = this.i[n + s]; this.R[i].copy(this.q(a[0] === 'p' ? a : a + s)).slerp(this.q(b + s), k); this.P[i].copy(this.p(b + s)); } };
    h('jsho', 'scap', 'ua1'); h('jelb', 'ua2', 'fa0'); h('jwri', 'fa2', 'hand'); h('jhip', 'pelvis', 'th1'); h('jkne', 'th2', 'sh'); h('jank', 'sh', 'foot');
    const m = new M4(), one = v3(1, 1, 1), t = v3();
    for (let i = 0; i < this.n; i++) { t.copy(this.rest[i]).applyQuaternion(this.R[i]).negate().add(this.P[i]); m.compose(t, this.R[i], one); m.toArray(this.mat, i * 16); }
  }
}
