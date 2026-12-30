// Corrections to movements that exist already (28 Dec 2026). Loaded last. A movement keeps its exercise, equipment, camera, moments and words;
// only what went through something, was too far away, slid or bent the wrong way is put right.
// fix(id, hooks): the old movement runs as before, and the hooks change single things on the way:
//  hand(s, h, up, fwd, u, b), arm(s, u, f, a, o, k, b), leg(s, f, u, b), torso(t, u, b), put(name, p, q, u, b) return what is used instead; after(b, u) runs at the end.
import { Q4, v3, X, Y, D, clamp, lerp, smooth, ax, rot } from './rig.js';
import { MOVES, key, SG, UP, HANDLE, sideDir } from './moves.js';
import { H } from './moves2.js';
import { LAB } from './moves4a.js';
export const OLD = {}; // the movements as they were, for the pictures before and after
const { armTo, lerpV } = H, LR = ['L', 'R'], both = f => { for (const s of LR) f(s, SG[s]); }, off = (u, a, z) => 1 - smooth(u, a, z), hump = (u, a, m, z) => u < m ? smooth(u, a, m) : 1 - smooth(u, m, z);
const swap = (o, n, f, run) => { const own = Object.prototype.hasOwnProperty.call(o, n), was = o[n]; o[n] = (...a) => f(was.bind(o), a); return () => { if (own) o[n] = was; else delete o[n]; }; };
function fix(ids, H) { for (const id of ids.split(' ')) { const m = MOVES[id], old = m.pose; OLD[id] = old; if (H.pose) { m.pose = H.pose; continue; }
  m.pose = (b, u) => { const r = b.r, back = []; if (H.torso) back.push(swap(r, 'torso', (f, [t]) => { const n = H.torso(t, u, b); if (b.t === t) b.t = n; return f(n); })); if (H.hand) back.push(swap(r, 'hand', (f, [s, h, up = 0, fw = 0]) => f(...H.hand(s, h, up, fw, u, b)))); if (H.arm) back.push(swap(b, 'arm', (f, [s, a, c, d, o = {}]) => f(...H.arm(s, a, c, d, o, u, b)))); if (H.leg) back.push(swap(r, 'leg', (f, [s, g]) => f(s, H.leg(s, g, u, b)))); if (H.put) back.push(swap(b, 'put', (f, [n, p, q]) => f(n, ...H.put(n, p, q, u, b))));
    try { old(b, u); } finally { while (back.length) back.pop()(); } H.after?.(b, u); }; } }
const move = (h, d) => ({ ...h, at: h.at.clone().add(d) });

// ---------------------------------------------------------------- the weight beside or in front of the legs, not in them
fix('kettlebell-romanian-deadlift', { hand: (s, h, up, fw, u) => [s, move(h, v3(SG[s] * .056 * off(u, .05, .6), .012 * off(u, 0, .6), .014 * off(u, 0, .5))), up, fw] });
fix('dumbbell-deadlift', { hand: (s, h, up, fw, u) => [s, move(h, v3(SG[s] * .052 * off(u, .1, .7), .010 * off(u, 0, .6), .012 * off(u, 0, .5))), up, fw] });
{ const d = (b, u) => v3(0, .004 - .010 * smooth(u, .1, .9), .040 - .088 * smooth(u, .1, .9)).applyQuaternion(b.r.q('pelvis')); /* at the bottom the thighs hold it away, at the top it lies on the hips */ fix('dumbbell-hip-thrust', { hand: (s, h, up, fw, u, b) => [s, move(h, d(b, u).multiplyScalar(u > .1 ? 1 : .9)), up, fw], put: (n, p, q, u, b) => [p.clone().add(d(b, u)), q] }); }
const wider = (g, x) => (s, a, f, t, o, u) => [s, a.clone().add(v3(SG[s] * x * g(u), 0, 0)), f.clone().add(v3(SG[s] * x * .5 * g(u), 0, 0)), t, o];
fix('seated-dumbbell-curl', { arm: wider(u => hump(u, 0, .33, .75), .16) });
fix('dumbbell-reverse-curl', { arm: wider(u => off(u, .1, .6), .07) });
fix('incline-front-raise', { arm: wider(u => hump(u, .0, .45, 1), .46) });
fix('kettlebell-curl', { arm: (s, a, f, t, o, u) => { const q = ax(X, -9 * D * off(u, 0, .5)); return [s, a.clone().applyQuaternion(q), f.clone().applyQuaternion(q), t.clone().applyQuaternion(q), o]; } });
fix('double-kettlebell-front-squat', { hand: (s, h, up, fw) => [s, h, up, fw], after(b, u) { both(s => { const c = LAB.RACKK; LAB.armOf(b, s, c, .016); LAB.bellIn(b, s, 'kb' + s, c.bp); }); b.load.splice(0, 2); } });

// ---------------------------------------------------------------- arms beside the body, not in it
const drag = (b, v, ...N) => { for (const n of N) { const g = b.g[n]; if (!g) continue; g.p?.add(v); for (const e of g.ends || []) e.add(v); } };
const pole = (x, y, z) => (s, h, up, fw) => [s, { ...h, pole: v3(SG[s] * x, y, z) }, up, fw];
{ const d = u => v3(0, 0, .040 * off(u, 0, .45)); fix('cable-curl', { hand: (s, h, up, fw, u) => [s, { ...move(h, d(u)), pole: v3(SG[s] * .55, -.35, -1) }, up, fw], put: (n, p, q, u) => [n === 'bar2' ? p.clone().add(d(u)) : p, q] });
  fix('narrow-grip-curl', { hand: (s, h, up, fw, u) => [s, { ...move(h, d(u)), pole: v3(SG[s] * .95, -.30, -.75) }, up, fw], put: (n, p, q, u) => [p.clone().add(d(u)), q] }); }
fix('sit-up', { torso: (t, u) => ({ ...t, pitch: t.pitch - 9 * D * smooth(u, .55, 1) }) }); // the weighted one is built on it
fix('cable-squat', { hand: (s, h, up, fw) => [s, { ...move(h, v3(-SG[s] * .055, 0, .02)), pole: v3(-SG[s] * .1, 0, -1) }, up, fw], after: b => drag(b, v3(0, 0, .02), 'bar2', 'stack') });
fix('lying-hamstring-stretch', { torso: t => ({ ...t, flexUp: (t.flexUp || 0) + 12 * D, neck: (t.neck || 0) + 2 * D }), hand: (s, h, up, fw) => [s, { ...move(h, v3(SG[s] * .02, -.03, -.01)), pole: v3(SG[s] * 1, .1, .1) }, up, fw + 8 * D] });

// ---------------------------------------------------------------- near enough to hold it
const near = (id, g, v, names) => fix(id, { hand: (s, h, up, fw, u) => [s, move(h, v.clone().multiplyScalar(g(u))), up, fw], after: (b, u) => drag(b, v.clone().multiplyScalar(g(u)), ...names) });
near('rope-cable-row', u => off(u, 0, .7), v3(0, 0, -.032), ['rope', 'stack']);
near('underhand-cable-row', u => off(u, 0, .7), v3(0, 0, -.030), ['shortbar', 'stack']);
near('wide-grip-cable-row', u => off(u, 0, .7), v3(0, 0, -.019), ['bar', 'latbar', 'stack']);
near('smith-incline-press', u => off(u, 0, .6), v3(0, -.029, 0), ['bar', 'car']);
fix('ab-wheel-rollout', { leg: (s, g, u, b) => { const at = g.at.clone(), k = v3(at.x, .088, -.02), d = b.r.side.L.d; at.z = k.z - Math.sqrt(d * d - (at.y - k.y) ** 2) + .001; return { ...g, at }; } });
fix('seated-knee-tuck', { torso: (t, u) => ({ ...t, pitch: t.pitch - 7 * D * u }), hand: (s, h, up, fw, u) => [s, h, up - 9 * D * u, fw] });
const FOURS = { torso: t => ({ ...t, pitch: t.pitch + 2.6 * D }), hand: (s, h, up, fw) => [s, h.at.y < .03 ? move(h, v3(0, 0, .040)) : h, up, fw] };
fix('bird-dog', FOURS); fix('donkey-kick', FOURS); fix('kneeling-rock-back', { ...FOURS, torso: (t, u) => ({ ...t, pitch: t.pitch + 2.6 * D * off(u, 0, 1) }) });
fix('inverted-row', { leg: (s, g, u) => ({ ...g, q: rot(-73 * D, SG[s] * 6 * D, 0) }), torso: (t, u) => { const a = 1.0 * D * off(u, 0, 1); return { ...t, hips: v3(0, .075, 1.12).add(t.hips.clone().sub(v3(0, .075, 1.12)).applyQuaternion(ax(X, a))), pitch: t.pitch + a }; } });

// ---------------------------------------------------------------- feet that stay where they stand
fix('forward-lunge barbell-lunge bodyweight-lunge reverse-lunge barbell-reverse-lunge bodyweight-reverse-lunge smith-reverse-lunge kettlebell-lunge deficit-reverse-lunge', { leg: (s, g, u) => ({ ...g, at: g.at.clone().add(v3(SG[s] * .02 * u, 0, 0)) }), hand: (s, h, up, fw, u) => [s, h.at.y < .9 ? move(h, v3(SG[s] * .024 * hump(u, .1, .58, 1), 0, 0)) : h, up, fw] });
fix('cable-woodchop low-cable-woodchop cable-rotation', { leg: (s, g, u, b) => { if (s === 'R') return g; const a = b.r.r('footL'), t = b.r.r('toeL'), w = v3(t.x - a.x, 0, t.z - a.z); return { ...g, at: g.at.clone().add(w.clone().applyQuaternion(rot(0, 8 * D, 0))).sub(w.applyQuaternion(rot(0, lerp(8, -18, smooth(u)) * D, 0))) }; } });
fix('standing-oblique-crunch', { leg: (s, g, u) => s === 'R' ? { ...g, at: g.at.clone().add(v3(-.03 * u, 0, 0)) } : { ...g, at: g.at.clone().add(v3(0, .075 * hump(u, 0, .16, .6), 0)) } });
fix('butt-kicks', { leg: (s, g, u) => s === 'L' && u > 0 ? { ...g, at: g.at.clone().add(v3(0, .045 * hump(u, 0, .10, .4), 0)) } : g });
fix('bench-dip', { leg: (s, g) => ({ ...g, at: g.at.clone().add(v3(0, 0, -.018)) }) });

// ---------------------------------------------------------------- on the floor, not under it
fix('crunch', { torso: (t, u) => ({ ...t, neck: t.neck + 7 * D * off(u, 0, .8) }) });
fix('frog-pump', { leg: (s, g) => ({ ...g, at: g.at.clone().add(v3(0, .020, 0)) }) });
fix('butterfly-sit-up', { leg: (s, g) => ({ ...g, at: g.at.clone().add(v3(0, .019, 0)) }), torso: (t, u) => ({ ...t, neck: (t.neck || 0) + 5 * D * off(u, 0, .5) }) });

// ---------------------------------------------------------------- wrists
fix('staggered-push-up', { hand: (s, h, up, fw) => [s, s === 'R' ? move(h, v3(0, 0, .065)) : h, up, fw] });
fix('clamshell side-lying-leg-raise', { hand: (s, h, up, fw, u, b) => [s, s === 'L' ? { ...move(h, v3(-.04, 0, -.07)), q: b.flat('L', v3(-.35, 0, 1), UP) } : h, up, fw] });

fix('spiderman-plank', { leg: (s, g, u) => s === 'L' && u > 0 ? { ...g, at: g.at.clone().add(v3(0, .06 * hump(u, 0, .12, .5), 0)), q: rot(lerp(60, 110, smooth(u)) * D, lerp(0, 40, smooth(u)) * D, 0), pole: g.pole.clone().lerp(v3(1, -.6, .6), smooth(u)) } : g });
fix('lateral-lunge', { leg: (s, g, u) => s === 'L' ? { ...g, at: g.at.clone().add(v3(0, .03 * hump(u, 0, .12, .5), 0)) } : g, hand: (s, h, up, fw, u) => [s, move(h, v3(SG[s] * .015 * u, .075 * u, -.015 * u)), up, fw] });

// ================================================================ own movements that were weak
const un = u => { if (u <= 0) return 0; if (u >= 1) return 1; let a = 0, z = 1; for (let i = 0; i < 44; i++) { const m = (a + z) / 2; if (m * m * m * (m * (6 * m - 15) + 10) < u) a = m; else z = m; } return (a + z) / 2; };
// a smooth curve through [time, value] pairs that goes round without a corner
const ring = K => { const n = K.length - 1, at = i => { const w = Math.floor(i / n); return [K[i - w * n][0] + w, K[i - w * n][1]]; }; return t => { t -= Math.floor(t); let i = 0; while (i < n - 1 && t > K[i + 1][0]) i++; const [p, a, z, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)], h = z[0] - a[0], s = (t - a[0]) / h, m0 = (z[1] - p[1]) / (z[0] - p[0]) * h, m1 = (q[1] - a[1]) / (q[0] - a[0]) * h, s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * a[1] + (s3 - 2 * s2 + s) * m0 + (3 * s2 - 2 * s3) * z[1] + (s3 - s2) * m1; }; };
// figure eight: the arm outside goes round the leg and gives the bell behind the calf to the hand that comes between the legs
const Q8 = { dp: 21, x: .24, y: .41, z: -.23, r: .15 };
{ const X8 = ring([[0, 0], [.12, .27], [.25, .485], [.37, .42], [.45, .25], [.50, Q8.x], [.56, .10], [.66, .0], [.82, -.02], [1, 0]]), Z8 = ring([[0, .36], [.12, .32], [.25, .06], [.37, -.16], [.45, -.21], [.50, Q8.z], [.56, -.20], [.66, -.10], [.82, .22], [1, .36]]), Y8 = ring([[0, .50], [.14, .475], [.27, .455], [.40, .43], [.50, Q8.y], [.60, .43], [.75, .455], [1, .50]]);
  const P8 = ring([[0, 0], [.2, 2], [.38, 9], [.50, Q8.dp], [.62, 8], [.82, 1], [1, 0]]);
  fix('kettlebell-figure-eight', { pose(b, u) { const t = un(u) % 1, k = (t * 2) % 1, S = t < .5 ? 1 : -1, near = S > 0 ? 'L' : 'R', far = S > 0 ? 'R' : 'L', sw = Math.sin(2 * Math.PI * t), S0 = b.r.side.L, c1 = Math.cos(28 * D), an = b.r.r('footL').y;
    const kz = -.05 + S0.d * Math.sin(12 * D) * c1, ky = an + S0.d * Math.cos(12 * D), hy = ky + S0.c * Math.cos(64 * D), hz = kz - S0.c * Math.sin(64 * D) * c1, dp = P8(k);
    b.torso({ hips: v3(sw * .018, hy, hz - dp * .0022), pitch: (53 + dp) * D, flex: -3 * D, neck: (-18 - dp * .5) * D, head: -8 * D, twist: sw * 9 * D, side: S * -Q8.r * dp * D }); b.feet(.33, 20 * D, -.05); const c = v3(S * X8(k), Y8(k), Z8(k));
    const at = (s, m, c = v3(S * X8(k), Y8(k), Z8(k))) => { const sg = SG[s], g = c.clone().add(v3(sg * lerp(.0, .036, m), 0, 0)); return [g, v3(-sg * Math.max(.25, 1 - Math.abs(c.x) * 1.6 * (1 - m)), 0, Math.abs(c.x) * 2.2 * (1 - m) * (s === near ? 1 : .3))]; };
    const give = smooth(k, .36, .47) * (1 - smooth(k, .53, .64)), hold = (s, m) => { const sg = SG[s], [g, a] = at(s, m); b.hand(s, { at: g, axis: a, pole: s === near ? v3(sg, lerp(.35, -.05, give), lerp(-.5, -.35, give)) : v3(sg * .3, .2, -1), r: .016 }, lerp(-2, -7, give) * D, lerp(10, 2, smooth(k, 0, .3)) * D); };
    const h = k < .5 ? near : far, o = k < .5 ? far : near, w = k < .5 ? smooth(k, .30, .47) : 1 - smooth(k, .53, .74); hold(h, smooth(1 - Math.abs(k - .5) / .14)); const sg = SG[o]; if (Math.abs(k - .5) < .03) hold(o, 1); else { const e = Math.min(k, .53), [g, a] = at(o, 1, o === near ? v3(S * X8(e), Y8(e), Z8(e)) : undefined), rest = v3(sg * .15, .60, .20), way = o === near ? v3(sg * .60, .50, -.20) : v3(sg * .03, .50, .05), p = rest.multiplyScalar((1 - w) ** 2).addScaledVector(way, 2 * w * (1 - w)).addScaledVector(g, w * w); b.hand(o, { at: p, axis: v3(-sg * .3, 0, 1).lerp(a, w), pole: o === near ? v3(sg, lerp(.3, -.05, w), lerp(-.5, -.35, w)) : v3(sg * lerp(1, .3, w), lerp(.3, .2, w), lerp(-.4, -1, w)), open: Math.round(lerp(.25, .5, w) * 12) / 12, r: .010 }, lerp(0, -7, w) * D, 6 * D); }
    b.put('kb', c, rot(0, Math.atan2(c.x, 1) * 1.2 * (1 - give), 0)); b.force(c, v3(0, -1, 0)); } }); }

const bump = (t, a, m, n, z) => smooth(t, a, m) * (1 - smooth(t, n, z)); // up from a to m, stays, down from n to z
const timed = (id, H) => { let t = 0; const g = {}; for (const k in H) g[k] = (...a) => H[k](...a, t); fix(id, g); const p = MOVES[id].pose; MOVES[id].pose = (b, u) => { t = un(u); p(b, u); }; };
// the knees go a little further out while the hands are on the floor, so the arms have room; the feet are off the floor before they travel
const room5 = (a, z) => (s, g, u, b, t) => { const k = a.reduce((m, q) => Math.max(m, bump(t, ...q)), 0), j = z.reduce((m, q) => Math.max(m, bump(t, ...q)), 0); return { ...g, at: g.at.clone().add(v3(0, .022 * j, 0)), pole: (g.pole || v3(0, 0, 1)).clone().normalize().add(v3(SG[s] * .42 * k, 0, 0)) }; };
timed('devils-press', { leg: room5([[.05, .10, .12, .15], [.468, .486, .49, .525]], []) });
timed('man-maker', { leg: room5([[.04, .075, .10, .125], [.55, .57, .58, .61]], [[.518, .530, .532, .55]]) });
timed('dumbbell-snatch', { hand: (s, h, up, fw, u, b, t) => [s, s === 'L' ? move(h, v3(0, 0, .030 * bump(t, .68, .73, .76, .80))) : h, up, fw] });
timed('turkish-get-up', { leg: (s, g, u, b, t) => s === 'R' ? { ...g, at: g.at.clone().add(v3(0, .025 * bump(t, .185, .20, .21, .24), 0)) } : g });
fix('dumbbell-swing', { put: (n, p, q) => [n === 'db' ? p.clone().add(v3(-.02, 0, 0).applyQuaternion(q)) : p, q] });

// ---------------------------------------------------------------- he sits on the end of the bench, so the dumbbells hang beside it and not in it
export const OLDGEAR = {};
for (const id of ['seated-dumbbell-curl', 'seated-hammer-curl', 'seated-lateral-raise']) { const m = MOVES[id], g = m.gear; OLDGEAR[id] = g; m.gear = b => g(b).map(x => x[0] === 'bench' ? ['bench', { z: -.51 }] : x); }
