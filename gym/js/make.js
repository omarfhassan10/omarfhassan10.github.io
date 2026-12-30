// "Make me a plan" and the short start for a new person: one question on a screen, big answers, back works. The plan is made in planmaker.js.
//   #/make/<question>, #/make/plan      #/start/<question> (experience, equipment, units first)
//   The answers are kept in the settings (make), so nothing has to be answered twice
import { $, $$, esc, icon, toast } from './ui.js';
import { EX, NAMES } from './catalog.js';
import * as C from './coach.js';
import * as Db from './store.js';
import * as K from './kit.js';
import * as Pm from './planmaker.js';
import { LEVELS } from './evidence.js';
import { whyBox } from './sheet.js';
const FULL = ['level', 'gym', 'unit', 'days', 'minutes', 'goal', 'bigger'], SHORT = ['days', 'minutes', 'goal', 'bigger'];
const GYMS = [['all', 'A full gym'], ['small', 'A small gym'], ['homegym', 'A home gym'], ['dumbbells', 'Dumbbells only'], ['home', 'No equipment']], GOALS = [['strength', 'Get stronger'], ['size', 'Build muscle'], ['both', 'Both']], BIG = ['chest', 'lats', 'midback', 'fdelt', 'sdelt', 'rdelt', 'biceps', 'triceps', 'abs', 'glutes', 'quads', 'hams', 'calves'];
export default (X, Two) => {
  const M = X.M, A = () => (M().make && typeof M().make === 'object' ? M().make : {}), put = o => Db.setMeta({ make: { ...A(), ...o } }), sheet = X.el.sheet, eq = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  const Q = {
    level: { t: 'How long have you been lifting?', L: LEVELS, now: () => M().level, set: v => X.level(v) },
    gym: { t: 'Where do you train?', get L() { return this.now() === 'mine' ? [...GYMS, ['mine', `My own choice, ${Two.gym.place().kit.length} chosen`]] : GYMS; }, now: () => { const g = Two.gym.place(); return g && (GYMS.find(([k]) => eq(K.PRESETS[k], g.kit))?.[0] || 'mine'); }, set: v => { if (v === 'mine') return; const mine = Q.gym.now() === 'mine' ? Two.gym.place() : null; Two.gym.place() ? Two.gym.set(K.PRESETS[v]) : Two.gym.start(K.PRESETS[v]); if (mine) toast('My gym is changed', 'Undo', () => { Two.gym.set(mine.kit); X.render(1); }); }, more: '<a href="#/gym">Choose from pictures</a>' },
    unit: { t: 'Kilograms or pounds?', L: [['kg', 'kg'], ['lb', 'lb']], now: () => X.unit(), set: v => X.setUnit(v) },
    days: { t: 'How many days a week?', L: [2, 3, 4, 5, 6].map(n => [n, String(n)]), now: () => A().days, set: v => put({ days: +v }), grid: 1 },
    minutes: { t: 'How many minutes each time?', L: [20, 30, 45, 60, 75, 90].map(n => [n, String(n)]), now: () => A().minutes, set: v => put({ minutes: +v }), grid: 1 },
    goal: { t: 'What matters most?', L: GOALS, now: () => A().goal, set: v => put({ goal: v }) },
    bigger: { t: 'Want a muscle to grow more?' }
  };
  // what the app does not know (also after everything was erased) is asked first: without the experience every plan would be one for a beginner
  let pre = []; const unknown = () => [!LEVELS.some(l => l[0] === M().level) && 'level', !Two.gym.place() && 'gym'].filter(Boolean), list = kind => kind === 'start' ? FULL : [...pre, ...SHORT];
  const step = (kind, k) => { const L = list(kind), i = L.indexOf(k); return i < L.length - 1 ? `#/${kind}/${L[i + 1]}` : '#/make/plan'; }, bigger = () => (Array.isArray(A().bigger) ? A().bigger.filter(g => NAMES[g]) : []);
  function ask(kind) {
    if (kind === 'make' && !pre.length && (!SHORT.includes(X.route()[1]) || X.route()[1] === SHORT[0]) && unknown().length) { pre = unknown(); if (X.route()[1] !== pre[0]) return X.leave(`#/make/${pre[0]}`); /* the same address after a reload: go on here */ } const L = list(kind), k = L.includes(X.route()[1]) ? X.route()[1] : L[0], q = Q[k], i = L.indexOf(k); X.show('stand', { map: {} }); X.topBar({ right: '', s: `${i + 1} of ${L.length}` }); const next = step(kind, k), ready = kind === 'start' ? '<a class="link skip" href="#/plans">See ready plans</a>' : '';
    if (k === 'bigger') { const on = bigger(); sheet.innerHTML = `<h1>${q.t}</h1><p class="sub">It gets more sets every week. Pick up to three, or leave it empty.</p><div class="ask1"><div class="chips wrap" role="group" aria-label="Muscles">${BIG.map(g => `<button class="pick" data-g="${g}" aria-pressed="${on.includes(g)}">${NAMES[g]}</button>`).join('')}</div>${ready ? `<div class="skips">${ready}</div>` : ''}</div>${X.foot(`<a class="big" href="${next}">Make the plan</a>`)}`; $$('[data-g]', sheet).forEach(b => b.onclick = () => { const cur = bigger(), g = b.dataset.g, n = cur.includes(g) ? cur.filter(x => x !== g) : cur.length < 3 ? [...cur, g] : cur; if (n === cur) return toast('Three is the most. Take one away first'); put({ bigger: n }); b.setAttribute('aria-pressed', n.includes(g)); }); return; }
    const v = q.now(); sheet.innerHTML = `<h1>${q.t}</h1><div class="ask1"><div class="answers ${q.grid ? 'grid' : ''}" style="--n:${q.L.length > 5 ? 3 : q.L.length}" role="group" aria-label="${esc(q.t)}">${q.L.map(([a, t]) => `<button data-v="${a}" aria-pressed="${String(v) === String(a)}">${esc(t)}</button>`).join('')}${q.more || ''}</div><div class="skips"><a class="link skip" href="${next}">Skip</a>${ready}</div></div>`;
    $$('[data-v]', sheet).forEach(b => b.onclick = () => { q.set(b.dataset.v); X.go(next); });
  }
  const answers = () => ({ days: A().days || 3, minutes: A().minutes || 45, goal: A().goal || 'both', bigger: bigger(), level: C.levelNow(X.S().sessions, M().level), have: Two.gym.kit(), hurts: Two.adjust.hurts(), rest: M().rest ?? null });
  let made = null;
  function result() {
    pre = []; const a = answers(), r = made = Pm.make(a), lack = Pm.sayLack(r.lack), lv = LEVELS.find(l => l[0] === a.level)?.[1], ln = a.bigger.map(g => NAMES[g].toLowerCase()); if (r.plan[0]) X.show(r.plan[0].ex[0][0]); X.topBar({ right: '' });
    if (!r.plan.length) { sheet.innerHTML = `<h1>No plan is possible</h1><p class="sub">Nothing can be done with this equipment${r.until ? ' and the sore place' : ''}.</p><a class="btn wide" style="margin-top:14px" href="#/gym">Change my gym</a>`; return; }
    sheet.innerHTML = `<h1>${esc(r.name)}</h1><p class="sub">${Math.max(...r.minutes) - Math.min(...r.minutes) > 5 ? `${Math.min(...r.minutes)} to ${Math.max(...r.minutes)}` : `About ${Math.max(...r.minutes)}`} min each time${ln.length ? `, more for ${esc(ln.join(', '))}` : ''}</p>${lack ? `<p style="margin-top:10px">${esc(lack)}</p>` : ''}${Math.max(...r.minutes) < a.minutes * .75 && !r.until ? `<p class="note" style="margin-top:8px">Shorter than the ${a.minutes} minutes you chose. More sets would go over the range for ${lv ? `your experience (${lv.charAt(0).toLowerCase() + lv.slice(1)})` : 'somebody whose experience is not known'}. Fewer days would make each one longer.</p>` : ''}<div class="two" style="margin-top:14px"><button class="btn wide" data-a="makeedit">Edit</button><a class="btn wide" href="#/make/days" data-a="makeagain">Other answers</a></div>
    ${r.plan.map((d, i) => `<section><div class="line"><h2>${esc(d.name)}</h2><p>about ${r.minutes[i]} min</p></div><ul class="list" style="margin-top:4px">${d.ex.map(([id, n, lo, hi, ss]) => `<li><a class="item" href="#/exercise/${id}">${X.thumb(id)}<div class="g"><h3>${esc(EX[id].name)}</h3>${ss ? '<p>Paired with the next</p>' : ''}</div><span class="num">${n} × ${X.range(EX[id], lo, hi)}</span></a></li>`).join('')}</ul></section>`).join('')}
    <section><p class="note">${lv ? `Made for: ${lv.charAt(0).toLowerCase() + lv.slice(1)}.` : 'Made carefully, because the app does not know how long you have been lifting.'} <a href="#/level">Change</a></p>${whyBox('sets-level', 'Why these sets?')}</section>${X.foot('<button class="big" data-a="makeuse">Use this plan</button>')}`;
  }
  const store = () => { const p = { id: Db.uid(), name: made.name, plan: made.plan.map(d => ({ name: d.name, ex: d.ex.map(x => [...x]) })) }; Db.savePlan(p); return p; };
  function levelPage() { const v = M().level; X.show('stand', { map: {} }); X.topBar({ right: '' }); sheet.innerHTML = `<h1>${Q.level.t}</h1><div class="ask1"><div class="answers" role="group" aria-label="Experience">${LEVELS.map(([a, t]) => `<button data-v="${a}" aria-pressed="${v === a}">${t}</button>`).join('')}</div>${whyBox('sets-level', 'Why does it matter?')}</div>`; $$('[data-v]', sheet).forEach(b => b.onclick = () => { X.level(b.dataset.v); X.back('#/settings'); }); }
  const row = () => `<li><a class="item" href="#/level" style="min-height:60px"><div class="g"><h3>Experience</h3><p>${LEVELS.find(l => l[0] === M().level)?.[1] || 'Not said'}</p></div>${icon('next')}</a></li>`;
  return {
    views: { make: () => X.route()[1] === 'plan' ? result() : ask('make'), start: () => ask('start'), level: levelPage }, row,
    // the first line on the page with the plans
    first: () => `<li><a class="item" href="#/make/days"><span class="tile thumb" aria-hidden="true">${icon('plus')}</span><div class="g"><h3>Make me a plan</h3><p>${['Four', 'Five', 'Six'][unknown().length]} questions</p></div>${icon('next')}</a></li>`,
    acts: { makeuse() { if (!made) return; const was = { plan: M().plan, dayIx: M().dayIx, planT: M().planT, adj: M().adj, week: M().week, goal: M().goal ?? null, planSample: M().planSample || 0 }, p = store(); Db.setMeta({ plan: p.id, dayIx: 0, seen: 1, planSample: 0, planT: Date.now(), adj: null, week: null, goal: made.days }); X.leave('#/'); if (was.plan) toast(`${p.name} is in use`, 'Undo', () => { p.x = 1; Db.savePlan(p); Db.setMeta(was); X.render(); }); }, makeedit() { if (made) X.go(`#/edit/${store().id}/0`); }, makeagain() { pre = []; X.leave('#/make/days'); } }
  };
};
