// "I feel it somewhere else": tap the place on the man or in the list. Only pairs with a checked text get an answer. The texts are in wrongplace.js.
//   #/feel/<exercise>   #/feel/<exercise>/<muscle>
import { $, $$, esc, icon } from './ui.js';
import { EX, NAMES, main } from './catalog.js';
import * as W from './wrongplace.js';
import { mistakes } from './mistakes.js';
import { whyBox } from './sheet.js';
const has = new Set(W.listed().map(p => p[0])), BACK = new Set(['lats', 'midback', 'traps', 'rdelt', 'triceps', 'lowback', 'glutes', 'hams', 'calves', 'cuff']);
export default (X, Two) => {
  function view() {
    const [, id, g] = X.route(), e = EX[id]; if (!e || !has.has(id)) return void X.swapTo(e ? '#/exercise/' + id : '#/exercises'); if (g && !NAMES[g]) return void X.swapTo('#/feel/' + id); const first = [...new Set([...W.listed().filter(p => p[0] === id).map(p => p[1]), ...main(e)])], rest = Object.keys(NAMES).filter(n => !first.includes(n)), pick = n => `<button class="pick" data-fg="${n}" aria-pressed="${n === g}">${NAMES[n]}</button>`;
    X.show('stand', { map: g ? { [g]: .9 } : {}, force: 1, look: 1, az: g && BACK.has(g) ? 180 : 0 }); X.topBar({ right: '' }); X.el.side.innerHTML = X.G ? `<button class="ic corner" data-a="turn" aria-label="Turn the figure">${icon('turn')}</button>` : '';
    const chips = `<div class="chips wrap" role="group" aria-label="Where do you feel it?" style="margin-top:14px">${first.map(pick).join('')}</div><details ${g && rest.includes(g) ? 'open' : ''}><summary>Other places</summary><div class="chips wrap" style="margin:0 0 8px">${rest.map(pick).join('')}</div></details>`, pain = `<a class="btn wide" style="margin-top:20px" href="#/hurt">It is pain, not effort</a>`;
    if (!g) X.el.sheet.innerHTML = `<h1>Where do you feel it?</h1><p class="sub">${esc(e.name)}. ${X.G ? 'Tap the place on the figure or here.' : 'Tap the place.'}</p>${chips}${pain}`;
    else { const a = W.ask(id, g, { have: Two.gym.kit(), hurts: Two.adjust.hurts() }), m = a.mistake && (mistakes(id) || []).find(z => z[0] === a.mistake), o = a.other && EX[a.other]; X.el.sheet.innerHTML = `<h1>${NAMES[g]}</h1><p style="margin-top:8px" role="status">${esc(a.say)}</p>${a.tips.map(t => `<p style="margin-top:6px">${esc(t)}</p>`).join('')}${m ? `<section><h2>Check this first</h2><p style="margin-top:4px">${esc(m[1])}. ${esc(m[3])}</p><a class="btn wide" style="margin-top:10px" href="#/exercise/${esc(id)}/${esc(m[0])}">See it</a></section>` : ''}${o ? `<section><h2>Less of it there</h2><ul class="list" style="margin-top:4px"><li><a class="item" href="#/exercise/${esc(o.id)}">${X.thumb(o.id)}<h3 class="g">${esc(o.name)}</h3>${icon('next')}</a></li></ul></section>` : ''}${a.why ? whyBox('g-table') : ''}<h2 style="margin-top:26px">Another place?</h2>${chips}${pain}`; }
    $$('[data-fg]', X.el.sheet).forEach(b => b.onclick = () => pickG(b.dataset.fg));
  }
  const pickG = n => { const [, id, g] = X.route(), h = `#/feel/${id}/${n}`; g ? X.swapTo(h) : X.go(h); };
  return { views: { feel: view }, acts: {}, has: id => has.has(id), tap: n => { if (X.route()[0] !== 'feel' || !n) return false; pickG(n); return true; } };
};
