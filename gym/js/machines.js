// "Find a machine by its picture": for somebody who stands in front of a machine and does not know its name.
//   #/machines   #/machine/<piece>     The pictures, names and texts are in kit.js
import { $, $$, esc, icon, toast } from './ui.js';
import { EX, NAMES } from './catalog.js';
import * as K from './kit.js';
import * as Db from './store.js';
const norm = t => String(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(), piece = id => K.KIT.find(k => k.id === id), low = s => s.charAt(0).toLowerCase() + s.slice(1);
// the exercise the man shows on it, and all others
const shown = k => EX[k.show] || K.uses(k.id)[0] || null, others = k => { const a = shown(k); return a ? [a, ...K.uses(k.id).filter(e => e !== a)] : []; };
export default (X, Two) => {
  let q = '', all = '';
  function list() {
    X.topBar({ right: '' }); X.el.sheet.innerHTML = `<h1 style="margin-top:4px">Find a machine</h1><p class="sub">Tap the picture that looks like it.</p><div class="search" style="margin-top:14px">${icon('search')}<input id="mf" type="search" autocomplete="off" autocapitalize="off" enterkeyhint="search" placeholder="Search machines" aria-label="Search machines" value="${esc(q)}"></div><div id="ml"></div>`;
    const draw = () => { const w = norm(q), G = K.GROUPS.map(([g, t]) => [t, K.KIT.filter(k => k.group === g && (!w || norm(`${k.name} ${k.alt}`).includes(w)))]).filter(x => x[1].length); $('#ml').innerHTML = G.length ? G.map(([t, P]) => `<section style="margin-top:22px"><h2>${t}</h2><div class="kts big2">${P.map(k => `<a class="kt" href="#/machine/${k.id}"><img src="img/${k.pic}.webp" alt="" width="360" height="360" loading="lazy" decoding="async"><span>${esc(k.name)}</span></a>`).join('')}</div></section>`).join('') : '<p class="soft" style="margin-top:18px">Nothing with this name.</p>'; };
    draw(); $('#mf').oninput = e => { q = e.target.value; draw(); };
  }
  function one(id) {
    const k = piece(id); if (!k) return void X.swapTo('#/machines'); const L = others(k), a = L[0], show = !!(a && (a.anim || a.like)), N = all === id ? L.length : 5, p = Two.gym.place(), have = p?.kit ? p.kit.includes(id) : null, there = a && X.active() && X.live(X.active()).some(x => x.id === a.id);
    if (show) X.show(a.id, { look: 1 }); X.topBar({ right: '' });
    X.el.sheet.innerHTML = `${show ? '' : `<img class="kpic" src="img/${k.pic}.webp" alt="" width="360" height="360">`}<h1>${esc(k.name)}</h1><p class="sub">${k.alt ? `Also called ${esc(k.alt)}` : ''}</p><p style="margin-top:10px">${esc(k.what)}</p><p class="note" style="margin-top:4px">Trains ${esc(k.muscles.slice(0, 3).map(g => NAMES[g].toLowerCase()).join(', '))}.</p>
    ${k.set.length ? `<section><h2>Set it up</h2><ul class="signs">${k.set.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}
    ${show ? `<div class="kside"><img src="img/${k.pic}.webp" alt="${esc(k.name)}" width="360" height="360" loading="lazy"></div>` : ''}
    ${L.length ? `<section><h2>Exercises on it</h2><ul class="list" style="margin-top:4px">${L.slice(0, N).map(e => `<li><a class="item" href="#/exercise/${esc(e.id)}">${X.thumb(e.id)}<h3 class="g">${esc(e.name)}</h3>${icon('next')}</a></li>`).join('')}</ul>${N < L.length ? `<button class="btn wide" style="margin-top:12px" data-a="machall" data-id="${id}">Show all ${L.length}</button>` : ''}</section>` : ''}
    ${have === null ? '' : `<ul class="list" style="margin-top:20px"><li class="sw"><div class="g"><h3>${esc(p.name)} has this</h3></div><button class="tog" role="switch" aria-checked="${have}" id="mg" aria-label="My gym has this"></button></li></ul>`}
    ${a && !there ? X.foot(`<button class="big" data-a="machadd" data-id="${esc(a.id)}">${X.active() ? 'Add to workout' : 'Add to today'}</button>`) : ''}`;
    const b = $('#mg'); if (b) b.onclick = () => { const cur = Two.gym.place().kit || [], on = !cur.includes(id); Two.gym.set(on ? [...cur, id] : cur.filter(i => i !== id)); b.setAttribute('aria-checked', on); };
  }
  const line = () => `<a class="item hurtl" href="#/machines"><h3 class="g">Find a machine by its picture</h3>${icon('next')}</a>`;
  return { views: { machines: list, machine: () => one(X.route()[1]) }, line, figure: id => { const k = piece(id), a = k && shown(k); return !!(a && (a.anim || a.like)); },
    acts: { machall(b) { all = b.dataset.id; const y = scrollY; X.render(1); scrollTo(0, y); }, machadd(b) { const id = b.dataset.id; if (!EX[id]) return; if (X.active()) return X.acts('addnow', b); Two.pain.before(id, () => { const u = Two.adjust.more(id); if (!u) return X.acts('addnow', b); X.leave('#/'); toast(`${EX[id].name} added to ${u.name}`, 'Undo', () => { u.undo(); X.render(1); }); }); } } };
};
