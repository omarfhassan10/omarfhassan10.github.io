// "Find my weight": the line under the name of an exercise that was never done, with where the number comes from. The rules are in startweight.js.
import { esc } from './ui.js';
import { EX, lowName } from './catalog.js';
import * as C from './coach.js';
import * as Sw from './startweight.js';
import { whyBox } from './sheet.js';
export default (X, Two) => {
  const find = (id, hi) => Sw.find(id, { S: X.S().sessions, hi, unit: X.unit(), level: Two.pain.spare(id) ? undefined : X.M().level, hurts: Two.adjust.hurts(), body: Two.pain.spare(id) ? null : { kg: Two.you.kg(), sex: Two.you.sex() } }), f = C.fmt;
  return {
    // the first weight for a new exercise, or 0
    start(id, hi) { const r = find(id, hi); return r?.kind === 'pair' || r?.kind === 'low' || r?.kind === 'body' ? r.w || 0 : 0; },
    words(id, x) { const r = find(id, x?.[3]); return r?.kind === 'pair' || r?.kind === 'body' ? `${f(r.w)} ${X.unit()}${r.hand ? ' each' : ''}` : ''; },
    // the line and the text under it: [line, html] or null
    line(e, x) { if (C.work(x).length) return null; const r = find(e.id, x.hi); if (!r) return null; const known = ['middle', 'long'].includes(X.M().level); /* a first weight from the body weight: careful, and easy to change */ if (r.kind === 'body' || r.body) return [known ? 'First time here: put in your usual weight' : r.kind === 'body' ? `Start at ${f(r.w)} ${X.unit()}${r.hand ? ' in each hand' : ''}` : r.w ? `Start at ${f(r.w)} ${X.unit()}, less than the bar` : 'Start lighter than the bar', `<p>${known ? 'Tap the number to type it, or use + and −. If you do not know it: ' : ''}${esc(known ? r.say.charAt(0).toLowerCase() + r.say.slice(1) : r.say)}</p>${whyBox('w-start')}`]; /* who has lifted for a while knows the weight: ask for it instead of the empty bar */ if (r.kind === 'light' && !Two.pain.spare(e.id) && ['middle', 'long'].includes(X.M().level)) return ['First time here: put in your usual weight', `<p>Tap the number to type it, or use + and −. The app goes on from there. If you do not know your weight: ${esc(r.say.charAt(0).toLowerCase() + r.say.slice(1))}</p>`]; if (r.kind === 'pair') return [`Start at ${f(r.w)} ${X.unit()}${r.hand ? ' in each hand' : ''}`, `<p>${esc(r.say)} The weight leaves 2 or 3 reps.</p>${whyBox('b-method')}`]; return r.kind === 'low' ? [r.w ? `Start at ${f(r.w)} ${X.unit()}, less than the bar` : 'Start lighter than usual', `<p>${esc(r.say)} ${esc(`From your ${lowName(EX[r.from.id])}, ${f(r.from.w)} ${X.unit()} × ${r.from.r}.`)}</p>`] : null; },
    // after a set of a new exercise: the weight for the next one, or null
    // The larger step up only while every set so far was easy, the step down only after the first set. Otherwise the coach's usual step
    next(e, x, set, first) { const W = C.work(x); if (!first || !(C.feelOf(set) === 1 ? W.every(q => C.feelOf(q) === 1) : W.length === 1)) return null; const r = Sw.after(e, set, { unit: X.unit(), lo: x.lo, kind: find(e.id, x.hi)?.kind || 'light' }); return r && r.w !== set.w ? r.w : null; }
  };
};
