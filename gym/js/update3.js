// Everything of update 3 in one place. With UPDATE3 = false nothing of it can be seen or opened: every line is empty, every address leads back to Today
export const UPDATE3 = false;
import machines from './machines.js';
import film, { count as videos, clear as wipe } from './film.js';
import strong from './strong.js';
import trial from './trial.js';
import feel from './feel.js';
import { mistakes } from './mistakes.js';
import { icon } from './ui.js';
export default (X, Two, on = UPDATE3) => {
  const none = () => '', off = { on: false, views: {}, acts: {}, leave() { }, tap: () => false, cls: () => '', low: () => false, man: () => false, videos: async () => 0, wipe: async () => { }, tab: r => r, find: none, map: m => m, side: h => h, list: h => h, tag: () => null, swt: none, bal: none, under: none, buttons: none, coach: none, test: none, result: none, conditions: none, wrong() { } }; if (!on) { Two.later = off; return off; }
  const m = machines(X, Two), v = film(X, Two), s = strong(X, Two), t = trial(X, Two), f = feel(X, Two), P = [m, v, s, t, f], T = {
    on: true, views: Object.assign({}, ...P.map(p => p.views)), acts: Object.assign({}, ...P.map(p => p.acts)), leave: r => { v.leave(r); t.leave(r); s.leave(r); }, tap: f.tap,
    // what the page looks like: man = the figure above, low = no figure on a phone
    cls: (r, a) => r === 'feel' ? 'man' : r === 'test' ? a === 'go' ? 'fig quest' : 'man' : r === 'film' ? a === 'new' ? 'low quest' : a ? 'film quest' : 'fig' : '', low: (r, id, sub) => r === 'machines' || r === 'machine' && !m.figure(id), man: (r, id) => r === 'machine' && m.figure(id), tab: r => ({ machines: 'exercises', machine: 'exercises', film: 'exercises', feel: 'exercises', test: 'exercises' })[r] ?? r,
    videos, wipe, find: m.line, map: s.map, side: s.side, list: s.list, tag: s.tag, swt: s.swt, bal: s.bal, under: s.stuck, coach: s.coach, conditions: s.conditions, test: t.link, result: t.result,
    buttons: e => { const h = v.link(e) + (f.has(e.id) ? `<a class="item" href="#/feel/${e.id}"><h3 class="g">I feel it somewhere else</h3>${icon('next')}</a>` : ''); return h ? `<div class="exb">${h}</div>` : ''; },
    // #/exercise/<id>/<mistake>: opens the page with that mistake shown
    wrong(id, name) { const i = name ? (mistakes(id) || []).findIndex(q => q[0] === name) : -1; if (i < 0) return; const b = document.querySelector('#forms .seg [data-fm="0"]'); b?.click(); if (i) document.querySelector(`#forms .ms [data-fm="${i}"]`)?.click(); }
  }; Two.later = T; return T;
};
