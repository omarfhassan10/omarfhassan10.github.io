// "Make me a plan": four answers in, an ordinary plan out. The same answers always give the same plan. No screen, nothing saved.
//
//   make(a)     a = { days: 2..6, minutes: 20..120, goal: 'strength' | 'size' | 'both', bigger: ['chest', ...], level, have, hurts, rest }
//        gives { name, days, note, plan: [{ name, ex: [[id, sets, lo, hi, pair]] }], week: { muscle: counted sets a week }, minutes: [per day], lack: [{ g, sets, why }] }
//        plan has the form the app uses for every plan, so it can be edited like the others. lack = big muscles that stay under 4 counted sets, and why ('time': tried, and fix says what helps: 'minutes', 'day' | 'kit' | 'hurts')
//        until = 1 when a sore place shaped it: a plan for now, called "Until it is better". Save it beside the person's own plan, never over it, and offer the old one when the place is better
//   sayLack(lack)       one line, or null when nothing is missing
//   count(plan)         counted sets a week: main muscle 1, helping muscle a half
//   range(level, g, a)  the weekly range for a muscle
//   suggest(g, a, not)  one exercise for a muscle, or null. a.full = muscles that already have enough
//   LIMITS
import { EX, NAMES, main, help, seen, COMMON } from './catalog.js';
import { trains, isBar } from './coach.js';
import { can, SKILL, EASY, TECH } from './kit.js';
import { sets as day, sides, PAIRS } from './sides.js';
import { pattern } from './pattern.js';
import { allowed, how } from './joints.js';
import { num, by } from './evidence.js';
import { seconds, comp as compOf } from './clock.js';
const LV = num('sets-level'), REPS = num('plan-reps'), P0 = num('plan-sets');
export const LIMITS = {
  min: { v: P0.min, id: 'plan-sets', why: 'Every big muscle gets at least 4 counted sets a week, if time and equipment allow it.' }, session: { v: P0.session, id: 'sets-session', why: 'At most 11 counted sets for one muscle in one workout.' }, week: { v: LV, id: 'sets-level', why: 'Counted sets a week by experience.' },
  sets: { v: [2, 4], id: null, why: 'Two to four sets of one exercise. A choice of this app.' }, over: { v: 0, id: null, why: 'No day is longer than the answer, as far as the app can tell. A choice of this app.' }, few: { v: 4, id: null, why: 'A day has at least four exercises when the time and the weekly range leave room for them. A choice of this app.' }, side: { v: num('f-ratio').factor, id: 'f-ratio', why: 'No side of the body gets less than half of the other: the plan must not be what Balance warns about.' }, most: { v: 9, id: null, why: 'At most nine exercises a day. A choice of this app.' }
};
export const BIGS = ['chest', 'lats', 'midback', 'fdelt', 'sdelt', 'rdelt', 'biceps', 'triceps', 'abs', 'glutes', 'quads', 'hams', 'calves'];
export const range = (level, g, a = {}) => { const [lo, hi] = by(LV, level); return a.bigger?.includes(g) ? [hi, hi + 2] : [lo, hi]; };
export function count(plan) { const m = {}; for (const d of plan) for (const [k, v] of Object.entries(day(d.ex))) m[k] = (m[k] || 0) + v; return m; }

// what a day is made of: kinds of movement in order, each with stand-ins. Full body for 2 and 3 days, upper and lower for 4, a split where each muscle comes about twice for 5 and 6
const U1 = [['press', 'incpress', 'fly'], ['row', 'pulldown', 'pullup'], ['over', 'side'], ['pulldown', 'pullup', 'row', 'pullover']], U2 = [['pullup', 'pulldown', 'row'], ['incpress', 'press', 'dip', 'fly'], ['row', 'pulldown', 'rear'], ['side', 'over', 'upright']], L1 = [['squat', 'legpress', 'lunge'], ['hinge', 'legcurl', 'thrust']], L2 = [['hinge', 'thrust', 'legcurl'], ['legpress', 'lunge', 'squat']];
const DAYS = {
  2: [['Full body A', [['squat', 'legpress', 'lunge'], ['press', 'incpress', 'dip'], ['row', 'pulldown', 'pullup'], ['side', 'over'], ['legcurl', 'thrust']]], ['Full body B', [['hinge', 'thrust', 'legcurl'], ['pulldown', 'pullup', 'row'], ['over', 'incpress', 'press'], ['lunge', 'legpress', 'squat'], ['rear', 'row']]]],
  3: [['Full body A', [['squat', 'legpress', 'lunge'], ['press', 'incpress', 'dip'], ['row', 'pulldown', 'pullup']]], ['Full body B', [['hinge', 'thrust', 'legcurl'], ['over', 'side'], ['pulldown', 'pullup', 'row']]], ['Full body C', [['legpress', 'lunge', 'squat'], ['incpress', 'press', 'dip', 'fly'], ['row', 'pulldown', 'rear'], ['legcurl', 'thrust', 'hinge']]]],
  4: [['Upper body A', U1], ['Lower body A', L1], ['Upper body B', U2], ['Lower body B', L2]],
  5: [['Upper body', U1], ['Lower body', L1], ['Push', [['incpress', 'press', 'dip', 'fly'], ['over', 'side']]], ['Pull', [['pullup', 'pulldown', 'row'], ['row', 'pulldown', 'rear']]], ['Legs', L2]],
  6: [['Push A', [['press', 'incpress', 'fly'], ['over', 'side']]], ['Pull A', [['row', 'pulldown', 'pullup'], ['pulldown', 'pullup', 'row']]], ['Legs A', L1], ['Push B', [['incpress', 'press', 'dip', 'fly'], ['side', 'over']]], ['Pull B', [['pullup', 'pulldown', 'row'], ['rear', 'row']]], ['Legs B', L2]]
};
// the wish is only legs and glutes: the same number of days, but legs come three times
const LOW = {
  4: [['Lower body A', L1], ['Upper body', U1], ['Lower body B', L2], ['Full body', [['thrust', 'lunge', 'legpress'], ['press', 'incpress', 'dip'], ['pulldown', 'pullup', 'row'], ['side', 'over']]]],
  5: [['Lower body A', L1], ['Upper body A', U1], ['Lower body B', L2], ['Upper body B', U2], ['Legs and glutes', [['thrust', 'hinge'], ['lunge', 'legpress', 'squat']]]]
}, LEG = new Set(['glutes', 'quads', 'hams', 'calves', 'adductors', 'abductors']), legs = a => a.bigger.filter(g => LEG.has(g)).length > 1 && a.bigger.every(g => LEG.has(g));
// the wish is squat, bench press and deadlift: they lead their days, bench twice a week (three with a close grip), squat twice when there are three days. The rest of the day stays as in every other plan
export const BIG3 = ['back-squat', 'bench-press', 'deadlift']; const strong = a => a.goal === 'strength' || a.goal === 'lifts', lead3 = (a, id) => a.goal === 'lifts' && BIG3.includes(id);
const LIFT = { 2: [['back-squat', 'bench-press'], ['deadlift', 'bench-press']], 3: [['back-squat', 'bench-press'], ['deadlift', 'close-grip-bench'], ['back-squat', 'bench-press']], 4: [['bench-press'], ['back-squat'], ['bench-press'], ['deadlift']], 5: [['bench-press'], ['back-squat'], ['bench-press'], [], ['deadlift']], 6: [['bench-press'], [], ['back-squat'], ['bench-press'], [], ['deadlift']] };
// the kinds of movement that train a muscle, and the days it belongs to
const FILL = { chest: ['fly', 'press', 'incpress'], lats: ['pulldown', 'pullup', 'row', 'pullover'], midback: ['row', 'rear'], fdelt: ['over', 'front', 'incpress'], sdelt: ['side', 'upright', 'over'], rdelt: ['rear', 'row'], biceps: ['curl'], triceps: ['triceps', 'overtri', 'dip', 'press'], abs: ['crunch', 'legraise', 'rollout', 'hold'], glutes: ['thrust', 'kick', 'hinge', 'lunge'], quads: ['legext', 'legpress', 'lunge', 'squat'], hams: ['legcurl', 'hinge', 'thrust'], calves: ['calf'], forearm: ['wrist'], traps: ['shrug'], obliques: ['sidecore', 'twist'], adductors: ['adduct', 'lunge'], abductors: ['abduct'], lowback: ['backext', 'hinge'] };
const PUSH = /full|upper|push/i, PULL = /full|upper|pull/i, HOME = { chest: PUSH, fdelt: PUSH, sdelt: PUSH, triceps: PUSH, lats: PULL, midback: PULL, rdelt: PULL, biceps: PULL, traps: PULL, forearm: PULL, cuff: /full|upper|push|pull/i, serratus: PUSH, neck: /^$/, abs: /./, obliques: /./ }, homeOf = g => HOME[g] || /full|lower|leg/i; /* 'Legs and glutes' is a leg day too */
const comp = id => compOf(EX[id]), fresh = a => a.level !== 'middle' && a.level !== 'long';
let ORD = null; const rank = id => (ORD ||= new Map(Object.keys(EX).map((i, k) => [i, k]))).get(id);
// every exercise that can and may be done, with a value: known ones first, easy to learn ones for new people
function pool(a) {
  const F = fresh(a), none = a.have && !a.have.length; return Object.values(EX).filter(e => !e.own && seen(e) && trains(e) && !e.dist && !SKILL.has(e.id) && can(e, a.have ?? null) && allowed(e, a.hurts) && !a.no?.includes(e.id) && !(F && e.hard) /* what ACE or NASM call advanced: after 6 months */ && !(F && isBar(e) && !compOf(e)) /* an empty bar is a lot for a curl or a raise */ && !(a.level === 'new' && (TECH(e) || isBar(e) || /^(barbell|ezbar|trapbar|safetybar)$/.test(e.kind)))).map(e => {
    const p = pattern(e); let v = 1; if (rank(e.id) < 59) v += .35; else if (COMMON.has(e.id)) v += .25; else v -= .2; /* what most people know first, a rare one only when nothing else fits */ if (e.anim) v += .15; if (EASY.has(e.id)) v -= a.level === 'new' ? .1 : .3; if (F && /^(machine|cable|plated|smith)$/.test(e.kind)) v += .15; if (TECH(e)) v += F ? -.25 : strong(a) ? .35 : .15;
    if (e.kind === 'body' && !e.step && compOf(e) && !none) v -= .35; if (e.assist) v += F ? .1 : -.4; if (F && !e.assist && e.kind === 'body' && (p === 'pullup' || p === 'dip')) v -= .7; /* the whole body weight is too much for many who are new; it stays when there is nothing else */ if (a.sex === 'w' && a.level === 'middle' && !e.assist && e.kind === 'body' && (p === 'pullup' || p === 'dip')) v -= .7; /* per kilo of body the upper body is weaker on average (Isenmann 2026): the pulldown first. After 2 years nothing is held back */ if (/negative|paused|tempo|scapular|hold$|squeeze|pinch/.test(e.id)) v -= .5; if (/^(band|ball|straps|rings|landmine|medball)$/.test(e.kind)) v -= .12; if (e.each && compOf(e)) v -= .08; return { e, p, v }; });
}
const reps = (e, a, lead) => e.time || e.kind === 'body' ? e.reps : fresh(a) ? a.level === 'new' ? REPS.new : REPS.early : a.goal === 'lifts' && compOf(e) ? lead3(a, e.id) ? [3, 6] : [6, 10] : compOf(e) && lead ? strong(a) ? [3, 6] : REPS.main : compOf(e) && strong(a) ? [6, 10] : REPS.rest;
// everything that a plan for these answers may use. a.no = [ids]: what he said his gym does not have
// Its value says how well known and how easy it is: a stand-in should not be a rare one
export const may = a => new Map(pool(clean(a)).map(o => [o.e.id, o.v]));
// seconds for one day, by the same clock that Today shows
export const secs = (ex, a) => seconds(ex, { rest: a.rest ?? undefined, level: a.level, warm: true });
const touch = id => [...main(EX[id]), ...help(EX[id])];
// small lifts for different muscles in pairs, behind the big ones
function pairs(ex) { const B = ex.filter(x => comp(x[0])), S = ex.filter(x => !comp(x[0])).map(x => { x[4] = 0; return x; }), out = []; for (const x of B) x[4] = 0; while (S.length) { const x = S.shift(), A = new Set(touch(x[0])), j = S.findIndex(y => !touch(y[0]).some(g => A.has(g))); out.push(x); if (j >= 0) { x[4] = 1; out.push(S.splice(j, 1)[0]); } } return [...B, ...out]; }

// the best exercise for one muscle that can be done here and is not in the list yet, or null. Used where one tap adds an exercise
export function suggest(g, a = {}, not = []) { const b = pool({ goal: 'both', level: 'unknown', ...a }).filter(o => main(o.e).includes(g) && !not.includes(o.e.id) && !(a.full || []).some(f => main(o.e).includes(f)) && !(fresh({ level: a.level }) && (TECH(o.e) || isBar(o.e))) && (FILL[g] || []).includes(o.p)).map(o => ({ e: o.e, s: o.v - FILL[g].indexOf(o.p) * .1 })).sort((x, y) => y.s - x.s || rank(x.e.id) - rank(y.e.id))[0]; return b ? b.e.id : null; }

// one kind of calf raise a day is enough, and one kind of deadlift from the floor a week: the other hinge days get a Romanian deadlift or a hip thrust
const FLOOR = new Set(Object.keys(EX).filter(id => /deadlift/.test(id) && !/romanian|single-leg|stiff/.test(id)));
const whole = (x, d) => Number.isFinite(+x) && +x > 0 ? +x : d, clean = q => ({ goal: 'both', ...q, level: ['new', 'early', 'middle', 'long'].includes(q?.level) ? q.level : 'unknown', bigger: Array.isArray(q?.bigger) ? q.bigger.filter(g => NAMES[g]) : [], minutes: Math.max(15, whole(q?.minutes, 45)), days: Math.min(6, Math.max(2, Math.round(whole(q?.days, 3)))) });
function build(a) {
  const n = a.days, T = (a.minutes + LIMITS.over.v) * 60, L = pool(a), used = new Map(), big = a.bigger, plan = (a.goal !== 'lifts' && legs(a) && LOW[n] || DAYS[n]).map(([name, slots]) => ({ name, ex: [], slots }));
  const fits = (d, extra = 0) => secs(d.ex, a) + extra <= T, wk = () => count(plan), note = (id, k) => used.set(id, (used.get(id) || 0) + k);
  const best = (pats, g, ex) => { let b = null; pats.forEach((p, i) => { for (const o of L) { if (o.p !== p || ex.some(x => x[0] === o.e.id) || g && !main(o.e).includes(g) || p === 'calf' && ex.some(x => pattern(EX[x[0]]) === p) || FLOOR.has(o.e.id) && [...FLOOR].some(id => id !== o.e.id && used.get(id))) continue; const twins = ex.filter(x => pattern(EX[x[0]]) === p).length, s = o.v - i * .45 - (used.get(o.e.id) || 0) * .55 - twins * (compOf(o.e) ? .6 : .3) - (twins > 1 && compOf(o.e) ? 3 : 0) /* a third squat on one day only when nothing else is there */ + big.filter(h => main(o.e).includes(h)).length * .1; if (!b || s > b.s + 1e-9 || Math.abs(s - b.s) < 1e-9 && rank(o.e.id) < rank(b.e.id)) b = { ...o, s }; } }); return b?.e || null; };
  const put = (d, e, sets) => { const r = reps(e, a, d.ex.length < 2); d.ex.push([e.id, sets, r[0], r[1], 0]); note(e.id, 1); };
  // 1. the main movements of each day
  if (a.goal === 'lifts') plan.forEach((d, i) => { for (const id of LIFT[n][i]) { if (!L.some(o => o.e.id === id) || d.ex.length && !fits(d, 300)) continue; put(d, EX[id], a.minutes < 40 ? 2 : 3); const p = pattern(EX[id]), k = d.slots.findIndex(s => s[0] === p || s.includes(p)); if (k >= 0) d.slots = d.slots.filter((_, j) => j !== k); } });
  for (const d of plan) for (const s of d.slots) { if (d.ex.length && !fits(d, 360)) break; const e = best(s, null, d.ex); if (e) put(d, e, 2); }
  // 2. one set, or one small exercise, more for the muscle that is furthest under its goal
  const dead = new Set(), want = [...new Set([...big, ...BIGS])], ok = (d, g, top) => { const m = wk(), t = day(d.ex); return fits(d) && Object.values(t).every(v => v <= LIMITS.session.v) && BIGS.every(h => (m[h] || 0) <= range(a.level, h, a)[1]); };
  const grow = (g, top) => {
    const D = plan.map((d, i) => ({ d, i, n: day(d.ex)[g] || 0, t: secs(d.ex, a) })).filter(o => homeOf(g).test(o.d.name)).sort((x, y) => x.n - y.n || x.t - y.t || x.i - y.i); for (const { d } of D) {
      const xs = d.ex.filter(x => main(EX[x[0]]).includes(g) && x[1] < LIMITS.sets.v[1]).sort((x, y) => x[1] - y[1] || touch(x[0]).length - touch(y[0]).length), more = x => { x[1]++; if (ok(d, g, top)) return true; x[1]--; return false; };
      if (xs[0] && xs[0][1] < 3 && more(xs[0])) return true; const e = d.ex.length < LIMITS.most.v ? best(FILL[g] || [], g, d.ex) : null; if (e) { put(d, e, 2); if (ok(d, g, top)) return true; d.ex.pop(); note(e.id, -1); } if (xs.some(more)) return true;
    } return false; };
  const run = (list, to) => { for (let i = 0; i < 200; i++) { const m = wk(), g = list.filter(g => !dead.has(g) && (m[g] || 0) < to(g)).sort((x, y) => (m[x] || 0) / to(x) - (m[y] || 0) / to(y) || list.indexOf(x) - list.indexOf(y))[0]; if (!g) return; if (!grow(g, to(g))) dead.add(g); } }, floor = () => LIMITS.min.v, goal = g => range(a.level, g, a)[0];
  run(want, floor); let tight = false; if (want.some(g => (wk()[g] || 0) < LIMITS.min.v)) { tight = true; for (const d of plan) d.ex = pairs(d.ex); dead.clear(); run(want, floor); for (const d of plan) d.ex = pairs(d.ex); dead.clear(); run(want, floor); }
  dead.clear(); run(big, goal); run(want, goal);
  // 3. order: a wish first, then big lifts, small ones, belly last. The reps follow the order
  for (const d of plan) { const v = x => lead3(a, x[0]) ? -1 : !comp(x[0]) ? main(EX[x[0]]).includes('abs') ? 3 : 2 : main(EX[x[0]]).some(g => big.includes(g)) ? 0 : 1; d.ex = d.ex.map((x, i) => [x, i]).sort((x, y) => v(x[0]) - v(y[0]) || x[1] - y[1]).map(x => x[0]); const lay = () => d.ex.forEach((x, i) => { const r = reps(EX[x[0]], a, i < 2); x[2] = r[0]; x[3] = r[1]; }); for (const x of d.ex) x[4] = 0; lay(); if (tight || !fits(d)) { d.ex = pairs(d.ex); lay(); } }
  // 4. the reps changed with the order, so the length is checked once more: sets that are needed least go first
  for (const d of plan) for (let i = 0; i < 60 && !fits(d); i++) { const m = wk(), z = d.ex.map((x, k) => ({ x, k, c: (lead3(a, x[0]) ? 20 : 0) + (comp(x[0]) ? 2 : 0) + (main(EX[x[0]]).some(g => BIGS.includes(g) && (m[g] || 0) - 1 < LIMITS.min.v) ? 4 : 0) - x[1] * .3 })).sort((p, q) => p.c - q.c || q.k - p.k), o = z.find(o => o.x[1] > 1) || z[0]; if (o.x[1] > 1) o.x[1]--; else if (d.ex.length > 2) { if (o.k && d.ex[o.k - 1][4]) d.ex[o.k - 1][4] = 0; d.ex.splice(o.k, 1); } else break; }
  tidy(plan.filter(d => d.ex.length), a, L, T);
  // 5. what was added last goes to its place too: big lifts first, small ones, belly last. Pairs stay together
  const at = x => lead3(a, x[0]) ? -1 : !comp(x[0]) ? main(EX[x[0]]).includes('abs') ? 3 : 2 : main(EX[x[0]]).some(g => big.includes(g)) ? 0 : 1;
  for (const d of plan) { delete d.slots; if (!d.ex.length) continue; d.ex[d.ex.length - 1][4] = 0; const U = []; for (let i = 0; i < d.ex.length; i++) { const u = [d.ex[i]]; while (d.ex[i][4] && d.ex[i + 1]) u.push(d.ex[++i]); U.push(u); } d.ex = U.map((u, i) => [u, i, Math.min(...u.map(at))]).sort((x, y) => x[2] - y[2] || x[1] - y[1]).flatMap(x => x[0]); } return { P: plan.filter(d => d.ex.length), L };
}
// what must hold for the plan as a whole: one exercise has the same sets and reps on all its days (else the coach takes the shorter day for an unfinished one), no muscle over its weekly range, no side of the body under half of the other
function tidy(P, a, L, T) {
  const all = () => P.flatMap(d => d.ex), hi = g => range(a.level, g, a)[1], days = id => P.flatMap(d => d.ex.filter(x => x[0] === id)), off = (d, x) => { const i = d.ex.indexOf(x); if (i && d.ex[i - 1][4]) d.ex[i - 1][4] = 0; if (x[4]) x[4] = 0; d.ex.splice(i, 1); };
  const same = () => { for (const id of new Set(all().map(x => x[0]))) { const D = days(id); if (D.length < 2) continue; const n = Math.min(...D.map(x => x[1])); for (const x of D) { x[1] = n; x[2] = D[0][2]; x[3] = D[0][3]; } } };
  const low = m => BIGS.filter(g => (m[g] || 0) < LIMITS.min.v), worse = (w0, w1) => low(w1).some(g => !low(w0).includes(g) || (w1[g] || 0) < (w0[g] || 0));
  // take one set (on all days of that exercise) or one exercise away, only when no big muscle falls under 4 because of it
  const cut = (hit, least = 2) => { const w = count(P), C = []; for (const d of P) for (const x of d.ex) if (hit(x) && !lead3(a, x[0])) C.push([d, x]); C.sort((p, q) => q[1][1] - p[1][1] || comp(p[1][0]) - comp(q[1][0]) || days(q[1][0]).length - days(p[1][0]).length);
    for (const [d, x0] of C) { const x = d.ex.find(y => y[0] === x0[0]); if (!x) continue; const D = days(x[0]), was = JSON.stringify(P.map(d => d.ex)), back = () => JSON.parse(was).forEach((e, i) => P[i].ex = e); if (x[1] > least) for (const y of D) y[1]--; else if (d.ex.length > 2) off(d, x); else continue; const w1 = count(P); if (worse(w, w1) || a.bigger.length < 6 && a.bigger.some(g => (w1[g] || 0) < (w[g] || 0) && (w[g] || 0) <= hi(g))) { back(); continue; } return true; } return false; };
  const uneven = () => { const c = sides(all()), w = count(P); for (const [k, p, q] of PAIRS) { const [x, y] = c[k], S = x < y ? p : q, B = x < y ? q : p; if ((x + y) * 4 < num('f-ratio').minSets || Math.min(x, y) >= Math.max(x, y) * LIMITS.side.v) continue; const under = S[1].filter(g => (w[g] || 0) < range(a.level, g)[0] && L.some(o => main(o.e).includes(g))); if (under.length) return { S: S[1], B: B[1], under }; } return null; };
  const score = u => { if (!u) return 9; const l = all(), one = M => l.reduce((t, [id, n]) => t + n * (main(EX[id]).some(g => M.includes(g)) ? 1 : help(EX[id]).some(g => M.includes(g)) ? .5 : 0), 0); return one(u.S) / Math.max(1, one(u.B)); };
  const trade = u => { const s0 = score(u), w = count(P); for (const g of u.under) for (const d of P) { if (!homeOf(g).test(d.name)) continue; const e = L.filter(o => main(o.e).includes(g) && FILL[g]?.includes(o.p) && d.ex.filter(x => pattern(EX[x[0]]) === o.p).length < 2 && !u.B.some(b => main(o.e).includes(b)) && !all().some(x => x[0] === o.e.id)).sort((p, q) => q.v - p.v || rank(p.e.id) - rank(q.e.id))[0]?.e; if (!e) continue; const r = reps(e, a, false);
      for (const x of [null, ...d.ex.filter(x => !lead3(a, x[0]) && u.B.some(b => touch(x[0]).includes(b)) && !main(EX[x[0]]).some(m => u.S.includes(m))).reverse()]) { const was = JSON.stringify(d.ex); if (x) { const z = d.ex.find(y => y[0] === x[0]); if (!z) continue; off(d, z); } else if (d.ex.length >= LIMITS.most.v) continue; if (d.ex.length) d.ex[d.ex.length - 1][4] = 0; d.ex.push([e.id, 2, r[0], r[1], 0]); const w1 = count(P), ok = secs(d.ex, a) <= T && !worse(w, w1) && Object.values(day(d.ex)).every(v => v <= LIMITS.session.v) && BIGS.every(h => (w1[h] || 0) <= Math.max(hi(h), w[h] || 0)); const u1 = ok && uneven(); if (ok && (!u1 || score(u) > s0 + 1e-6)) return true; d.ex = JSON.parse(was); } } return false; };
  same(); for (let i = 0; i < 60; i++) { const w = count(P), g = BIGS.filter(g => (w[g] || 0) > hi(g)).sort((x, y) => w[y] - hi(y) - w[x] + hi(x)); if (!g.some(g => cut(x => main(EX[x[0]]).includes(g)) || cut(x => help(EX[x[0]]).includes(g)) || cut(x => main(EX[x[0]]).includes(g), 1))) break; }
  for (let i = 0; i < 40; i++) { const u = uneven(); if (!u) break; if (trade(u)) { same(); continue; } if (!cut(x => u.B.some(b => touch(x[0]).includes(b)) && !main(EX[x[0]]).some(m => u.S.includes(m)))) break; }
  same(); // the reps may have changed, so the length is checked last
  for (let i = 0; i < 30; i++) { const d = P.find(d => secs(d.ex, a) > T); if (!d || cut(x => d.ex.includes(x))) { if (!d) break; continue; } const z = [...d.ex].sort((x, y) => lead3(a, x[0]) - lead3(a, y[0]) || y[1] - x[1] || comp(x[0]) - comp(y[0]))[0]; if (z[1] > 1) for (const y of days(z[0])) y[1]--; else if (d.ex.length > 1) off(d, z); else break; }
  // a short day gets small exercises until it has four: first for the muscle that is furthest under its range, then for one of the small muscles
  for (const d of P) while (d.ex.length < LIMITS.few.v) {
    const w = count(P), ids = new Set(all().map(x => x[0])), gap = e => Math.max(-1, ...main(e).filter(g => BIGS.includes(g)).map(g => 1 - (w[g] || 0) / hi(g))), C = L.filter(o => !ids.has(o.e.id) && !comp(o.e.id) && main(o.e).length && main(o.e).every(g => homeOf(g).test(d.name)) && !d.ex.some(x => pattern(EX[x[0]]) === o.p)).map(o => ({ e: o.e, s: gap(o.e) + o.v })).sort((x, y) => y.s - x.s || rank(x.e.id) - rank(y.e.id)), u0 = uneven();
    if (!C.some(({ e }) => { const q = reps(e, a, false), last = d.ex[d.ex.length - 1], was = last?.[4]; if (last) last[4] = 0; d.ex.push([e.id, 2, q[0], q[1], 0]); const w1 = count(P); if (secs(d.ex, a) <= T && Object.values(day(d.ex)).every(v => v <= LIMITS.session.v) && BIGS.every(g => (w1[g] || 0) <= Math.max(hi(g), w[g] || 0)) && (u0 || !uneven())) return true; d.ex.pop(); if (last) last[4] = was; return false; })) break;
  }
}
export function make(q) {
  const a = clean(q), { P, L } = build(a); return judge(a, q, P, L);
}
// a plan that was changed by hand: its minutes, sets and what is missing, counted anew
export const again = (q, P) => { const a = clean(q); return judge(a, q, P, pool(a)); };
function judge(a, q, P, L) {
  const week = count(P), sore = Object.values(a.hurts || {}).some(how), any = g => Object.values(EX).some(e => !e.own && trains(e) && !e.dist && main(e).includes(g) && !SKILL.has(e.id) && !(fresh(a) && e.hard) && can(e, a.have ?? null)), few = w => BIGS.filter(g => (w[g] || 0) < LIMITS.min.v), miss = few(week), doable = miss.filter(g => L.some(o => main(o.e).includes(g)));
  // "more time would fix it" is only said after trying it
  const long = doable.length && a.minutes < 120 ? few(count(build({ ...a, minutes: 120 }).P)) : BIGS, more = doable.length && a.days < 6 ? few(count(build({ ...a, days: a.days + 1 }).P)) : BIGS;
  const lack = miss.map(g => { const fix = [!long.includes(g) && 'minutes', !more.includes(g) && 'day'].filter(Boolean), l = { g, sets: week[g] || 0, why: !any(g) ? 'kit' : !doable.includes(g) ? 'hurts' : fix.length ? 'time' : sore ? 'hurts' : 'kit' }; if (l.why === 'time') l.fix = fix; return l; });
  return { name: sore ? 'Until it is better' : `${a.days} days a week`, until: sore ? 1 : 0, days: P.length, note: '', plan: P, week, minutes: P.map(d => Math.round(secs(d.ex, a) / 60)), lack, say: Number.isFinite(+q?.days) && +q.days > 0 && Math.round(+q.days) !== a.days ? 'Plans have 2 to 6 days.' : null };
}
// one line for the screen, or null: only what the plan cannot do
export function sayLack(lack) {
  const of = (w, f = () => true) => lack.filter(l => l.why === w && f(l)), nm = L => L.map(l => NAMES[l.g].toLowerCase()), join = a => a.length < 2 ? a[0] : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], none = l => !l.sets, some = l => l.sets > 0, t = of('time'), fix = f => t.every(l => l.fix?.includes(f)), out = [];
  if (of('kit', none).length) out.push(`No exercise for ${join(nm(of('kit', none)))} with this equipment.`); if (of('kit', some).length) out.push(`Only a few sets for ${join(nm(of('kit', some)))} with this equipment.`); if (of('hurts', none).length) out.push(`Left out because of the sore place: ${join(nm(of('hurts', none)))}.`); if (of('hurts', some).length) out.push(`Fewer sets because of the sore place: ${join(nm(of('hurts', some)))}.`);
  if (t.length) out.push(`Under 4 sets a week for ${join(nm(t))}.${fix('minutes') && fix('day') ? ' More minutes or one more day would fix it.' : fix('minutes') ? ' More minutes would fix it.' : fix('day') ? ' One more day would fix it.' : ''}`); return out.join(' ') || null;
}
// sets of reps for one small exercise that is added to a plan by hand or by planfix.js
export const repsOf = (id, level) => { const r = reps(EX[id], clean({ level }), false); return [r[0], r[1]]; };
