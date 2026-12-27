// "My gym": what is there, chosen from pictures. Up to three places. The rules are in kit.js.
//   Saved in the settings: gyms = [{ id, name, kit: null (everything) or [piece ids], was: what was chosen before "Everything" }], gym = id of the place in use
//   kit()     the pieces of the place in use, or null for everything
//   place()   the place in use, or null when nobody has chosen anything yet
//   section(), views, acts   for the settings and the page #/gym
import { $, $$, esc, icon, toast } from './ui.js';
import * as K from './kit.js';
import * as Db from './store.js';
const MAX = 3, QUICK = [['full', 'Full gym'], ['homegym', 'Home gym'], ['dumbbells', 'Dumbbells'], ['home', 'No equipment']], NAMES0 = ['My gym', 'Home', 'Another gym'], norm = t => String(t).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export default (X, Two) => {
  const M = X.M, ids = new Set(K.KIT.map(k => k.id));
  // read with care: this may come from a file or from another device
  const places = () => (Array.isArray(M().gyms) ? M().gyms : []).filter(g => g && typeof g === 'object' && /^[a-z0-9-]{1,24}$/i.test(g.id)).slice(0, MAX).map(g => ({ id: g.id, name: String(g.name || 'My gym').slice(0, 40), kit: Array.isArray(g.kit) ? g.kit.filter(i => ids.has(i)) : null, was: Array.isArray(g.was) ? g.was.filter(i => ids.has(i)) : [] }));
  const place = () => { const L = places(); return L.find(g => g.id === M().gym) || L[0] || null; }, kit = () => place()?.kit ?? null, save = L => Db.setMeta({ gyms: L }), change = (id, f) => save(places().map(g => g.id === id ? f(g) || g : g));
  const start = kit => { const g = { id: 'g' + Db.uid(), name: NAMES0[0], kit }; Db.setMeta({ gyms: [g], gym: g.id }); return g; };
  const words = g => !g || !g.kit ? 'Everything' : !g.kit.length ? 'No equipment' : `${g.kit.length} chosen`;
  const all = K.KIT.map(k => k.id); let q = '', openG = null;
  function page() {
    const L = places(), g = L.find(p => p.id === X.route()[1]) || place(), id = g?.id || '', have = g ? g.kit : null, on = i => { const h = kitOf(); return !h || h.includes(i); }, cov = K.cover(have), hit = k => !q || norm(`${k.name} ${k.alt}`).includes(norm(q)); X.topBar({ right: '' });
    const tile = k => `<button class="kt" data-kt="${k.id}" aria-pressed="${on(k.id)}"><img src="img/${k.pic}.webp" alt="" width="360" height="360" loading="lazy" decoding="async"><span>${esc(k.name)}</span><i class="ck">${icon('check')}</i></button>`;
    X.el.sheet.innerHTML = `<h1 style="margin-top:4px">${L.length > 1 ? 'My gyms' : 'My gym'}</h1><p class="sub">Plans and swaps use only what is here.</p>${Two.later.find()}${L.length > 1 ? `<div class="chips" role="group" aria-label="Places">${L.map(p => `<button class="pick" data-gp="${esc(p.id)}" ${p.id === id ? 'aria-current="true"' : ''}>${esc(p.name)}</button>`).join('')}</div>` : ''}
    <div class="seg" role="group" aria-label="What is there" style="margin-top:14px"><button data-gq="all" aria-pressed="${!have}">Everything</button><button data-gq="some" aria-pressed="${!!have}">Choose</button></div>
    ${have ? `<p class="lab" style="margin-top:16px">Start with</p><div class="chips wrap" role="group" aria-label="Start with" style="margin-top:8px">${QUICK.map(([k, n]) => `<button class="pick" data-gs="${k}" aria-pressed="${same(have, k)}">${n}</button>`).join('')}</div>` : ''}
    <div class="search" style="margin-top:12px">${icon('search')}<input id="gf" type="search" autocomplete="off" autocapitalize="off" enterkeyhint="search" placeholder="Search equipment" aria-label="Search equipment" value="${esc(q)}"></div><p class="note" id="gn" role="status" style="margin-top:12px">${count(cov, have)}</p><div id="gl"></div>
    <section class="stack">${id ? `<div><label class="lab" for="gnm">Name of this place</label><input class="field" id="gnm" maxlength="40" value="${esc(g.name)}"></div>` : ''}${id && L.length < MAX ? `<button class="btn wide" data-a="gymadd">${icon('plus')}Add another place</button>` : ''}${L.length > 1 ? `<button class="btn bad wide" data-a="gymdel" data-id="${esc(id)}">Delete ${esc(g.name)}</button>` : ''}</section>${X.foot('<button class="big" data-a="gymdone">Done</button>')}`;
    // what is chosen comes first. A tap only changes the tick; the order is made anew when the page is opened or searched, so nothing moves under the finger
    const list = () => { const h = kitOf(), mine = h ? K.KIT.filter(x => h.includes(x.id) && hit(x)) : [], G = [...(mine.length ? [['Chosen', mine]] : []), ...K.GROUPS.map(([k, t]) => [t, K.KIT.filter(x => x.group === k && hit(x) && !mine.includes(x))])].filter(x => x[1].length); $('#gl').innerHTML = G.length ? G.map(([t, P]) => `<section style="margin-top:22px"><h2>${t}</h2><div class="kts">${P.map(tile).join('')}</div></section>`).join('') : '<p class="soft" style="margin-top:18px">Nothing with this name.</p>'; }; list();
    $('#gf').oninput = e => { q = e.target.value; list(); }; const nm = $('#gnm'); if (nm) nm.oninput = () => change(id, p => ({ ...p, name: nm.value.trim() || 'My gym' }));
    $('#gl').onclick = e => { const b = e.target.closest('[data-kt]'); if (!b) return; const k = b.dataset.kt, cur = place0(id), now = cur?.kit ?? all, next = now.includes(k) ? now.filter(i => i !== k) : [...now, k]; set(id, next); if (!cur?.kit) { X.render(1); return; } b.setAttribute('aria-pressed', next.includes(k)); refresh(); };
    $$('[data-gq]', X.el.sheet).forEach(b => b.onclick = () => { const h = kitOf(); if ((b.dataset.gq === 'all') === !h) return; if (h) set(id, null, h); else set(id, place0(id)?.was || []); X.render(1); });
    $$('[data-gs]', X.el.sheet).forEach(b => b.onclick = () => { const h = kitOf(); set(id, start0(b.dataset.gs)); X.render(1); if (h?.length && !same(h, b.dataset.gs)) toast('Changed', 'Undo', () => { set(id, h); if (X.route()[0] === 'gym') X.render(1); }); });
    $$('[data-gp]', X.el.sheet).forEach(b => b.onclick = () => { Db.setMeta({ gym: b.dataset.gp }); X.swapTo('#/gym/' + b.dataset.gp); });
  }
  const start0 = k => k === 'full' ? [...all] : [...K.PRESETS[k]], same = (h, k) => { const s = start0(k); return h.length === s.length && s.every(i => h.includes(i)); };
  const count = (c, h) => `${h ? `${h.length} chosen. ` : ''}${c.n} of ${c.of} exercises can be done here.`, place0 = id => places().find(p => p.id === id) || place();
  const set = (id, k, was) => { const g = place0(id); if (!g) start(k); else change(g.id, p => ({ ...p, kit: k, ...(was ? { was } : {}) })); };
  // after a tap on a picture only the numbers change, the page stays where it is
  const refresh = () => { const h = kitOf(); $('#gn').textContent = count(K.cover(h), h); $$('[data-gs]', X.el.sheet).forEach(b => b.setAttribute('aria-pressed', !!h && same(h, b.dataset.gs))); }, kitOf = () => (places().find(p => p.id === X.route()[1]) || place())?.kit ?? null;
  const row = () => `<li><a class="item" href="#/gym" style="min-height:60px"><div class="g"><h3>My gym</h3><p>${places().length > 1 ? places().map(p => esc(p.name)).join(', ') : words(place())}</p></div>${icon('next')}</a></li>`;
  const acts = {
    gymadd() { const L = places(); if (L.length >= MAX) return; const g = { id: 'g' + Db.uid(), name: NAMES0.find(n => !L.some(p => p.name === n)) || 'Another place', kit: null }; save([...L, g]); Db.setMeta({ gym: g.id }); q = ''; X.swapTo('#/gym/' + g.id); scrollTo(0, 0); },
    gymdel(b) { const L = M().gyms, was = M().gym, g = places().find(p => p.id === b.dataset.id); if (!g) return; save(L.filter(p => p.id !== g.id)); Db.setMeta({ gym: places()[0]?.id || null }); X.swapTo('#/gym'); toast(`${g.name} deleted`, 'Undo', () => { Db.setMeta({ gyms: L, gym: was }); if (X.route()[0] === 'gym') X.swapTo('#/gym/' + g.id); }); },
    gymdone() { q = ''; X.back('#/'); }
  };
  return { views: { gym: page }, acts, row, kit, place, places, words, start, set: k => set(place()?.id, k), use: id => Db.setMeta({ gym: id }) };
};
