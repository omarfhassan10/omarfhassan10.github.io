// "My gym doesn't have this" on the page of a new plan: what may be missing, and the same plan without it. No screen, nothing saved here.
//   parts(e, have)            the pieces he uses for it: { list: [kit ids], sure } . sure = one machine that is made for this: no question is needed
//   without(have, piece)      the list of equipment without this piece
//   others(P, a, day, id, n)  the closest exercises that can be done, not in this plan yet
//   change(P, a, o)           a copy of the plan in which everything that cannot be done is replaced. o = { id: this one goes on every day, to: by this one, day: only on this day }
//                             { plan, swaps: [{ day, from, to }], gone: [{ day, id }] }
//   a = the answers of planmaker.js (level, have, hurts, no ...)
import { EX, main } from './catalog.js';
import * as K from './kit.js';
import { may, repsOf, suggest } from './planmaker.js';
import { comp as compOf } from './clock.js';
const real = i => i === 'lowbar' ? 'rack' : i, BROAD = 14; // a piece for more exercises than this is a rack, dumbbells, a cable tower: there it is asked what is missing
export function parts(e, have) {
  const ok = K.needs(e).filter(a => K.can(e, have) ? a.every(i => K.has(have, i)) : true), a = ok[0] || [], list = [...new Set(a.map(real))]; return { list, sure: list.length === 1 && K.uses(list[0]).length <= BROAD };
}
export function without(have, piece) {
  const no = new Set([piece]); if (piece === 'tower') no.add('towers'); if (!have && K.GIVES.multigym.includes(piece)) no.add('multigym'); return (have || K.KIT.map(k => k.id)).filter(i => !no.has(i));
}
const all = P => P.flatMap(d => d.ex), dayOk = (id, d) => !d.ex.some(x => x[0] === id);
const close = (id, a, not, n, min) => { const ok = may(a); return K.nearest(EX[id], a.have ?? null, { n: 40, min, not: [...not, id], ok: e => ok.has(e.id) }).map(o => [o.id, o.score + .25 * ok.get(o.id) - (compOf(EX[o.id]) === compOf(EX[id]) ? 0 : .15)]).sort((x, y) => y[1] - x[1]).slice(0, n).map(x => x[0]); };
export function others(P, a, day, id, n = 3) {
  const ok = may(a), used = all(P).map(x => x[0]); let out = close(id, a, used, n); if (out.length < n) out = [...new Set([...out, ...close(id, a, used, n, .4)])].slice(0, n);
  if (out.length < n) { const m = main(EX[id])[0], s = m && suggest(m, a, [...used, id, ...out]); if (s && ok.has(s)) out.push(s); } return out;
}
export function change(P, a, o = {}) {
  const plan = P.map(d => ({ ...d, ex: d.ex.map(x => [...x]) })), swaps = [], gone = [], map = new Map(o.to ? [[o.id, o.to]] : []), bad = (x, i) => x[0] === o.id && (o.day === undefined || o.day === i) || o.day === undefined && !K.can(EX[x[0]], a.have ?? null);
  plan.forEach((d, i) => { for (let k = 0; k < d.ex.length; k++) { const x = d.ex[k]; if (!bad(x, i)) continue; const e = EX[x[0]];
    let to = map.get(e.id); if (!to || !dayOk(to, d)) { to = others(plan, a, i, e.id, 1)[0]; if (!to) { to = close(e.id, a, d.ex.map(y => y[0]), 1, .4)[0]; } }
    if (!to) { gone.push({ day: i, id: e.id }); if (k && !x[4]) d.ex[k - 1][4] = 0; d.ex.splice(k--, 1); continue; }
    const b = EX[to], twin = all(plan).find(y => y[0] === to), keep = !!b.time === !!e.time && !!b.dist === !!e.dist && (b.kind === 'body') === (e.kind === 'body') && compOf(b) === compOf(e), r = twin ? [twin[2], twin[3]] : keep ? [x[2], x[3]] : repsOf(to, a.level);
    d.ex[k] = [to, twin ? twin[1] : x[1], r[0], r[1], x[4] || 0]; map.set(e.id, to); swaps.push({ day: i, from: e.id, to });
  } if (d.ex.length) d.ex[d.ex.length - 1][4] = 0; });
  return { plan: plan.filter(d => d.ex.length), swaps, gone };
}
