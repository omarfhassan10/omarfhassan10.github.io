// "Surprise me": the same muscles, sets and time as today's plan day, with exercises that are not in the log yet. No screen, nothing saved. The plan itself stays as it is.
//
//   surprise(ex, o)     ex = [[id, sets, lo, hi, pair]] (today's plan day)
//        o = { S: sessions, have: kit list or null, hurts, seed: any whole number, beginner: true | false, weight: (id, sets, lo, hi) => anything }
//        gives { ex, items: [{ from, to, why, tech, weight }], minutes: [before, after], same }   items without "to" stayed the same, why says it, else null. Same seed, same answer
//   known(S)            the exercises that are in the log
//   TECH                lifts that need somebody who shows them: never chosen for a beginner, and always said for everybody else
import { EX, main, seen } from './catalog.js';
import * as C from './coach.js';
import { can, likeness, SKILL, TECH } from './kit.js';
import { hold } from './sides.js';
export { TECH };
import { pattern } from './pattern.js';
import { allowed } from './joints.js';
import { minutes } from './clock.js';
export const LIMITS = {
  like: { v: .72, id: null, why: 'How alike two exercises must be (same movement and muscles, 0 to 1). A choice of this app.' },
  time: { v: 5, id: null, why: 'The day stays within 5 minutes or 15%. A choice of this app.' },
  choice: { v: 6, id: null, why: 'It picks one of the six closest. A choice of this app.' }
};
const NEVER = e => SKILL.has(e.id) || ['power', 'hand', 'jump'].includes(pattern(e));
export const known = S => { const k = new Set(); for (const s of Object.values(S || {})) if (!s.x && !s.sample) for (const x of s.ex) if (!x.x && C.work(x).length) k.add(x.id); return k; };
const rnd = seed => { let z = (Math.abs(Math.trunc(seed)) % 2147483646) + 1; for (let i = 0; i < 5; i++) z = z * 16807 % 2147483647; return () => (z = z * 16807 % 2147483647) / 2147483647; };
export function surprise(ex, o = {}) {
  const R = rnd(Number.isFinite(o.seed) ? o.seed : 1), log = known(o.S), used = new Set(ex.map(x => x[0])), items = [], out = [];
  const T0 = { warm: true, rest: o.rest, level: o.level }, len = minutes(ex, T0), now = ex.map(x => [...x]); // the day with everything swapped so far: the muscles must keep their sets
  for (let at = 0; at < ex.length; at++) {
    const x = ex[at], e = EX[x[0]]; if (!e) { out.push([...x]); items.push({ from: x[0], to: null, why: null }); continue; }
    const L = Object.values(EX).filter(b => !b.own && seen(b) && !log.has(b.id) && !used.has(b.id) && !NEVER(b) && !(o.beginner && (TECH(b) || b.hard)) && can(b, o.have ?? null) && allowed(b, o.hurts) && !!b.time === !!e.time && !!b.dist === !!e.dist).map(b => ({ b, s: likeness(e, b) + (b.anim ? .05 : 0) - (TECH(b) && !TECH(e) ? .15 : 0) })).filter(q => q.s >= LIMITS.like.v && main(e).every(g => (q.b.work[g] || 0) >= .5)).filter(q => { const d = now.map((y, i) => i === at ? [q.b.id, ...x.slice(1)] : y); return hold(ex, d) && Math.abs(minutes(d, T0) - len) <= Math.max(LIMITS.time.v, len * .15); }).sort((p, q) => q.s - p.s || (p.b.id < q.b.id ? -1 : 1)).slice(0, LIMITS.choice.v);
    if (!L.length) { out.push([...x]); items.push({ from: e.id, to: null, why: 'Nothing new is close enough, so it stays.' }); continue; }
    const b = L[Math.floor(R() * L.length)].b, y = [b.id, x[1], x[2], x[3], x[4] || 0]; used.add(b.id); out.push(y); now[at] = y;
    items.push({ from: e.id, to: b.id, why: null, tech: TECH(b) ? 'Needs good technique. Start with the empty bar.' : null, weight: o.weight ? o.weight(b.id, x[1], x[2], x[3]) : null });
  }
  return { ex: out, items, minutes: [minutes(ex, { S: o.S, warm: true, rest: o.rest, level: o.level }), minutes(out, { S: o.S, warm: true, rest: o.rest, level: o.level })], same: items.every(i => !i.to) };
}
