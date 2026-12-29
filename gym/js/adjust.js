// What is different today: less time, another place, a sore place, a surprise. The plan itself never changes.
//   day(p, i)     the workout as it is today: { name, ex: [[id, sets, lo, hi, pair]], from: { new id: old id }, gone: [ids], sore, short, min, adj: { t } or null, rests }
//   head(p, i)    the line above the next workout with the button "Adjust", or "Adjusted" with Undo
//   lines()       at most one quiet line under the man: a sore place, a missed day, a backup
//   left()        the sheet "Minutes left" of an open workout
import { $, $$, esc, icon, toast } from './ui.js';
import { EX, lowName } from './catalog.js';
import * as C from './coach.js';
import * as Db from './store.js';
import * as K from './kit.js';
import * as J from './joints.js';
import * as Cl from './clock.js';
import { hurry } from './hurry.js';
import { surprise } from './surprise.js';
import { missed, WD } from './missed.js';
import { monday } from './stats.js';
import { sheet, whyBox } from './sheet.js';
const MIN = [5, 10, 15, 20, 30, 45], LEFT = [5, 10, 15, 20], BK = { workouts: 5, days: 30, later: 14 }; // the backup line: at most once a month and only after 5 new workouts, "Later" is two weeks. Choices of this app
const low = id => lowName(EX[id]), list = a => a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], sets = n => `${n} ${n === 1 ? 'set' : 'sets'}`;
const okEx = L => Array.isArray(L) ? L.filter(x => Array.isArray(x) && EX[x[0]] && x[1] > 0 && x[2] > 0).map(x => [x[0], Math.min(12, +x[1]), +x[2], +x[3] || +x[2], x[4] ? 1 : 0]) : [];
export default (X, Two) => {
  const M = X.M, S = () => X.S().sessions, today = () => C.dayKey(Date.now()), level = () => C.levelNow(S(), M().level), timing = () => ({ rest: M().rest ?? null, level: level() });
  // sore places, read with care
  const hurts = () => { const o = {}; for (const [p] of J.PLACES) { const h = M().hurts?.[p]; if (h && J.how(h.how)) o[p] = J.how(h.how); } return o; };
  // Everything that is different today is worked out anew each time, always in this order, whatever was chosen first:
  //   1 surprise (other exercises)   2 the place (what the gym has)   3 sore places   4 less time, last, because it needs the final list
  // So a sore place always has the last word on the exercises, and the minutes are true for what is really done.  adj = { d, plan, day, sur: { ex, from } or null, m: minutes or 0 }
  const adj = (p, i) => { const a = M().adj; if (!a || a.d !== today() || a.plan !== p.id || a.day !== i) return null; const ex = okEx(a.sur?.ex), m = MIN.includes(a.m) ? a.m : 0; return ex.length || m ? { sur: ex.length ? { more: a.sur.more ? 1 : 0, ex, from: a.sur.from && typeof a.sur.from === 'object' ? a.sur.from : {}, yes: Array.isArray(a.sur.yes) ? a.sur.yes.filter(id => ex.some(x => x[0] === id)) : [] } : null, m } : null; };
  // people who are new, or whose experience is not known, never get a hard exercise as a stand-in. When nothing easy is near enough, it is left out, and the line under the list says so
  const easy = () => ['middle', 'long'].includes(level()) ? undefined : b => !b.hard, fit = p => K.fit(p, Two.gym.kit(), { ok: easy() }), spare = (L, h) => J.adjust(L, h, { have: Two.gym.kit(), ok: easy() });
  function base(p, i, sur, h = hurts()) {
    const d = p.plan[i], from = {}, gone = []; let sore = !!sur && Object.keys(h).length > 0; /* the other exercises were already chosen around the sore place */ if (sur) for (const k in sur.from) if (EX[k] && EX[sur.from[k]]) from[k] = sur.from[k]; const put = (to, was) => { from[to] = from[was] || was; delete from[was]; }, out0 = id => gone.push(from[id] || id);
    const f = fit({ plan: [{ name: d.name, ex: (sur ? sur.ex : d.ex).map(x => [...x]) }] }); for (const s of f.swaps) put(s.to, s.from); for (const g of f.gone) out0(g.id); let ex = f.days[0].ex;
    if (Object.keys(h).length) { const out = []; /* added in spite of the sore place, after the question: it stays, as the last one */ const yes = ex.filter(x => sur?.yes?.includes(x[0])); ex = ex.filter(x => !yes.includes(x)); for (const a of spare(ex, h)) { if (a.act !== 'keep') sore = true; if (!a.ex) { out0(a.was); continue; } if (a.act === 'swap') put(a.ex[0], a.was); out.push(a.ex); } ex = [...out, ...yes]; if (ex.length) ex[ex.length - 1][4] = 0; }
    for (const k in from) if (!ex.some(x => x[0] === k) || from[k] === k) delete from[k]; return { name: d.name, ex, from, gone, sore, adj: null, rests: {} };
  }
  const kind = s => s.more ? 'one more exercise' : 'other exercises';
  // one more exercise for the next workout, only today. Gives { name, undo } or null when there is no next workout
  function more(id) { const p = X.planOf(M().plan); if (!p || !p.plan.length) return null; const i = (M().dayIx || 0) % p.plan.length, was = M().adj || null, a = adj(p, i), b = base(p, i, a?.sur), e = EX[id]; if (!e || !b.ex.length || b.ex.some(x => x[0] === id)) return null; use(p, i, { sur: { ex: [...b.ex, [id, e.cardio || e.quiet ? 1 : 2, e.reps[0], e.reps[1], 0]], from: b.from, more: a?.sur && !a.sur.more ? 0 : 1, yes: [...(a?.sur?.yes || []), ...(J.allowed(e, hurts()) ? [] : [id])] } }); return { name: p.plan[i].name, undo: () => Db.setMeta({ adj: was }) }; }
  const cut = (b, m) => { const r = hurry({ S: S(), list: b.ex.map(([id, n, lo, hi, ss]) => ({ id, n, done: 0, lo, hi, ss })), minutes: m, about: 1, ...timing() }); return r.fits ? { fits: 1, ex: b.ex, rests: {}, out: [], minutes: 0, list: [] } : { ...r, ex: r.list.map(q => [q.id, q.n, b.ex[q.ix][2], b.ex[q.ix][3], q.ss]), rests: Object.fromEntries(r.list.map(q => [q.id, q.rest])), out: r.out.filter(o => !r.list.some(q => q.ix === o.ix)).map(o => o.id) }; };
  const day = (p, i) => { const a = adj(p, i), b = base(p, i, a?.sur); if (!a) return b; const t = [a.sur && kind(a.sur), a.m && `${a.m} minutes`].filter(Boolean).join(', '); if (!a.m || !b.ex.length) return { ...b, adj: { t } }; const c = cut(b, a.m); return { ...b, ex: c.ex, gone: [...b.gone, ...c.out.map(id => b.from[id] || id)], rests: c.rests, short: !c.fits, min: c.minutes, adj: { t } }; };
  // the first other day of the plan that a sore place does not empty: nothing is left out there. Days that need no swap come first
  const other = (p, i, h = hurts()) => { let best = null; for (let k = 1; k < p.plan.length; k++) { const j = (i + k) % p.plan.length, A = spare(fit({ plan: [p.plan[j]] }).days[0].ex, h); if (!A.length || A.some(a => a.act === 'out')) continue; if (A.every(a => a.act !== 'swap')) return j; best ??= j; } return best; };
  const week = () => { const w = M().week, t = (new Date().getDay() + 6) % 7; if (!w || w.w !== monday(Date.now()) || w.plan !== M().plan || !Array.isArray(w.L)) return null; const d = didOf(w); return w.L.some(x => x && x.wd < t && !d.has(x.ix)) ? null : w; }, didOf = w => new Set(Object.values(S()).filter(s => !s.x && C.did(s) && s.plan === w.plan && s.t0 >= (+w.t || w.w)).map(s => s.day)); // a day of it that was missed too: this week is planned anew
  const head = (p, i, mine) => { const a = adj(p, i), w = week()?.L.find(x => x.ix === i), wd = w && mine && w.wd !== (new Date().getDay() + 6) % 7 ? `, ${WD[w.wd]}` : ''; return `<div class="adj"><p class="lab">${a ? `Adjusted: ${esc([a.sur && kind(a.sur), a.m && `${a.m} minutes`].filter(Boolean).join(', '))}` : (mine ? 'Next workout' : esc(p.name)) + wd}</p>${a ? '<button class="link" data-a="adj0">Undo</button>' : ''}<button class="btn sm" data-a="adjust" data-i="${i}">Adjust</button></div>`; };
  // under the list: what is not there today, and why
  const under = d => d.gone.length ? `<p class="note" style="padding:8px 0 4px">Left out: ${esc(list([...new Set(d.gone)].filter(id => EX[id]).map(low)))}.</p>` : '';
  const nothing = (d, p, i) => { if (d.ex.length) return ''; const h = Object.keys(hurts()).length, j = h ? other(p, i) : null; return h ? `<p class="soft" style="padding:10px 0 14px">Nothing here spares the sore place. ${j === null ? 'Rest today.' : ''}</p>${j === null ? '' : `<a class="big" data-a="swapto" href="#/home/${j}">Do ${esc(p.plan[j].name)} instead</a>`}` : '<p class="soft" style="padding:10px 0 14px">Nothing here can be done with your equipment.</p><a class="btn wide" href="#/gym">Change my gym</a>'; };
  const use = (p, i, o) => { const a = adj(p, i); Db.setMeta({ adj: { d: today(), plan: p.id, day: i, sur: a?.sur || null, m: a?.m || 0, ...o } }); };

  // ---- the sheet "Adjust"
  const row = (id, a, b, c = '') => `<li class="item">${X.thumb(id)}<div class="g"><h3>${esc(EX[id].name)}</h3>${a ? `<p>${esc(a)}</p>` : ''}${c ? `<p>${esc(c)}</p>` : ''}</div>${b ? `<span class="num"><small>${esc(b)}</small></span>` : ''}</li>`;
  function open(p, i) {
    const d = day(p, i), L = Two.gym.places(), item = (k, t, n) => `<li><button class="item" data-k="${k}"><div class="g"><h3>${t}</h3><p>${n}</p></div>${icon('next')}</button></li>`;
    const menu = () => ({ title: 'Adjust today', html: `<ul class="list">${item('time', 'Less time', 'Choose the minutes you have')}${item('hurt', 'Something hurts', 'Leave a place of the body out')}${item('new', 'Surprise me', 'Other exercises for the same muscles')}</ul>${L.length > 1 ? `<div class="splace"><h3>Place</h3><div class="seg" role="group" aria-label="Place">${L.map(g => `<button data-g="${esc(g.id)}" aria-pressed="${g.id === Two.gym.place().id}">${esc(g.name)}</button>`).join('')}</div></div>` : ''}<p class="note" style="margin-top:12px">Only for today. Your plan stays as it is.</p>`, wire: z => {
      $$('[data-k]', z).forEach(b => b.onclick = () => b.dataset.k === 'hurt' ? z.shut(() => X.go('#/hurt')) : z.fill(b.dataset.k === 'time' ? time(null) : fresh(Math.floor(Math.random() * 1e6)))); $$('[data-g]', z).forEach(b => b.onclick = () => { Two.gym.use(b.dataset.g); z.shut(() => X.render(1)); }); } });
    const about = ex => Math.max(5, Math.round(Cl.minutes(ex, { ...timing(), S: S(), warm: true }) / 5) * 5), b0 = base(p, i, adj(p, i)?.sur), b1 = base(p, i);
    const time = m => {
      const chips = `<div class="chips wrap" role="group" aria-label="Minutes">${MIN.map(k => `<button class="pick" data-m="${k}" aria-pressed="${k === m}">${k}</button>`).join('')}</div>`, wire = z => { $$('[data-m]', z).forEach(b => b.onclick = () => z.fill(time(+b.dataset.m))); const u = $('[data-use]', z); if (u) u.onclick = () => { use(p, i, { m }); z.shut(() => X.render(1)); }; };
      if (!m) return { title: 'How many minutes?', html: chips + `<p class="note" style="margin-top:12px">${esc(b0.name)} takes about ${about(b0.ex)} minutes.</p>`, wire, back: () => z0.fill(menu()) };
      const r = cut(b0, m); if (r.fits) return { title: 'How many minutes?', html: chips + '<p style="margin-top:14px">Everything fits.</p>', wire, back: () => z0.fill(menu()) };
      return { title: `${b0.name} in ${r.minutes} minutes`, html: `${chips}<p style="margin-top:14px">${esc(r.say)}</p><ul class="list" style="margin-top:4px">${r.list.map((q, k) => row(q.id, q.ss && r.list[k + 1] ? 'Paired with the next' : '', sets(q.n) + (q.n < q.was ? `, not ${q.was}` : ''))).join('')}</ul>${whyBox('rest-short')}`, foot: '<button class="big" data-use>Use for today</button>', wire, back: () => z0.fill(menu()) };
    };
    const fresh = seed => {
      const r = surprise(b1.ex, { S: S(), have: Two.gym.kit(), hurts: hurts(), seed, beginner: !['middle', 'long'].includes(level()), ...timing() }), n = r.items.filter(q => q.to).length;
      return { title: 'Surprise me', html: n ? `<ul class="list">${r.items.map((q, k) => { const id = q.to || q.from, w = q.to ? Two.weight.words(id, r.ex[k]) : ''; return row(id, q.to ? `instead of ${low(q.from)}` : 'stays', w || sets(r.ex[k][1]), q.tech || ''); }).join('')}</ul>` : '<p>Nothing new is close enough to these exercises.</p>', foot: n ? '<div class="row"><button class="btn" data-more>Others</button><button class="big" data-use>Use for today</button></div>' : '', back: () => z0.fill(menu()), wire: z => { const m = $('[data-more]', z), u = $('[data-use]', z); if (m) m.onclick = () => z.fill(fresh(seed + 1)); if (u) u.onclick = () => { const from = {}; r.items.forEach(q => { if (q.to) from[q.to] = q.from; }); for (const x of r.ex) if (b1.from[x[0]]) from[x[0]] ??= b1.from[x[0]]; for (const k in from) if (b1.from[from[k]]) from[k] = b1.from[from[k]]; use(p, i, { sur: { ex: r.ex, from } }); z.shut(() => X.render(1)); }; } };
    }; const z0 = sheet(menu());
  }

  // ---- "Minutes left" in an open workout. Sets that are done always stay
  const snap = s => ({ sid: s.id, short: s.short || 0, ex: s.ex.map(e => ({ eid: e.eid, n: e.n, ss: e.ss || 0, x: e.x || 0, rs: e.rs || 0 })) });
  function put(s, r, L) { const was = snap(s), keep = new Map(r.list.map(q => [L[q.ix].eid, q])), order = new Map(r.list.map((q, k) => [L[q.ix].eid, k])); for (const e of L) { const q = keep.get(e.eid); e.u = Db.now(); if (!q) { if (C.work(e).length) { e.n = C.work(e).length; e.ss = 0; } else e.x = 1; continue; } e.n = q.n; e.ss = q.ss; e.rs = q.rest; } s.ex.sort((a, b) => (order.get(a.eid) ?? 99) - (order.get(b.eid) ?? 99)); s.short = 1; Db.setMeta({ cut: was }); Db.touch(s); }
  function undo(s) { const w = M().cut; if (!w || w.sid !== s.id) return; const by = new Map(w.ex.map((e, k) => [e.eid, { ...e, k }])); for (const e of s.ex) { const o = by.get(e.eid); if (!o) continue; e.n = o.n; e.ss = o.ss; e.u = Db.now(); if (o.x) e.x = 1; else delete e.x; if (o.rs) e.rs = o.rs; else delete e.rs; } s.ex.sort((a, b) => (by.get(a.eid)?.k ?? 99) - (by.get(b.eid)?.k ?? 99)); if (w.short) s.short = 1; else delete s.short; Db.setMeta({ cut: null }); Db.touch(s); }
  function left() {
    const s = X.active(); if (!s) return; const page = m => {
      const L = X.live(s), cut = M().cut?.sid === s.id, chips = `<div class="chips wrap" role="group" aria-label="Minutes">${LEFT.map(k => `<button class="pick" data-m="${k}" aria-pressed="${k === m}">${k}</button>`).join('')}</div>`, off = cut ? '<div class="side1" style="margin-top:8px"><span>This workout was made shorter.</span><button class="link" data-undo>Undo</button></div>' : '', r = m ? hurry({ S: S(), list: L.map(e => ({ id: e.id, n: Math.max(e.n, C.work(e).length), done: C.work(e).length, lo: e.lo, hi: e.hi, ss: e.ss })), minutes: m, ...timing() }) : null;
      const wire = z => { $$('[data-m]', z).forEach(b => b.onclick = () => z.fill(page(+b.dataset.m))); const u = $('[data-use]', z), v = $('[data-undo]', z); if (u) u.onclick = () => { put(s, r, L); z.shut(() => X.fresh()); }; if (v) v.onclick = () => { undo(s); z.shut(() => X.fresh()); }; };
      if (!r) return { title: 'Minutes left', html: chips + off, wire }; if (r.fits) return { title: 'Minutes left', html: `${chips}<p style="margin-top:14px">Everything that is left fits.</p>${off}`, wire }; const todo = r.list.filter(q => q.n > C.work(L[q.ix]).length);
      return { title: 'Minutes left', html: `${chips}<p style="margin-top:14px">${esc(r.say)}</p><ul class="list" style="margin-top:4px">${todo.map((q, k) => { const dn = C.work(L[q.ix]).length; return row(q.id, q.ss && todo[k + 1] ? 'Paired with the next' : '', `${q.n - dn} ${dn ? 'more ' : ''}${q.n - dn === 1 ? 'set' : 'sets'}${q.n < q.was ? `, not ${q.was - dn}` : ''}`); }).join('')}</ul>${off}${whyBox('rest-short')}`, foot: '<button class="big" data-use>Do this</button>', wire };
    }; sheet(page(0));
  }

  // ---- the one line under the man
  const line = (a, text, x) => `<div class="newrep"><button class="nl" data-a="${a}">${text}</button><button class="ic" data-a="${x}" aria-label="Not now">${icon('x')}</button></div>`, plan0 = () => { const p = X.planOf(M().plan); return p && p.plan.length ? p : null; };
  const gap = () => { const p = plan0(), W = monday(Date.now()); if (!p || X.active() || M().missX === W || week() || M().planSample) return null; return missed({ S: S(), plan: p, dayIx: (M().dayIx || 0) % p.plan.length, now: Date.now(), since: M().planT || undefined }); };
  const unsaved = () => { if (!M().bk) { if (Object.values(S()).some(s => !s.x && !s.sample && s.t1)) setTimeout(() => M().bk || Db.setMeta({ bk: { later: Date.now() + BK.later * C.DAY } }), 0); return 0; } /* the first time: in two weeks */ const b = M().bk, t = +b.t || 0; if (Db.status.cloud || Date.now() < (+b.later || 0) || Date.now() - t < BK.days * C.DAY) return 0; const n = Object.values(S()).filter(s => !s.x && !s.sample && s.t1 && s.t0 > t && C.did(s)).length; return n >= BK.workouts ? n : 0; };
  // what was added in spite of it
  const but = () => { const p = plan0(), y = p && adj(p, (M().dayIx || 0) % p.plan.length)?.sur?.yes || []; return y.length ? `, but for ${esc(list(y.map(low)))}` : ''; };
  function lines() {
    const h = Object.entries(M().hurts || {}).filter(([p, v]) => v && hurts()[p]), name = p => J.PLACES.find(x => x[0] === p)[1]; if (h.length && M().hurtX !== today()) { const q = h.find(([, v]) => J.ask(v)); return q ? line('hurtgo', `${name(q[0])}: how is it now?`, 'hurtx') : line('hurtgo', `${esc(list(h.map(([p], i) => i ? name(p).toLowerCase() : name(p))))}: ${h.every(([, v]) => J.how(v.how) === 'sore') ? 'spared' : 'left out'} today${but()}`, 'hurtx'); }
    const g = gap(); if (g) { const p = plan0(); return line('missgo', `${esc(p.plan[(M().dayIx || 0) % p.plan.length].name)} was missed. Fit it in`, 'missx'); } const n = unsaved(); if (n) return line('bkgo', `${n} workouts have no backup yet`, 'bkx'); return '';
  }
  const weekNote = () => { const w = week(), p = plan0(); if (!w || !p) return ''; const t = (new Date().getDay() + 6) % 7, did = didOf(w), L = w.L.filter(x => x).filter(x => x.wd >= t && WD[x.wd] && p.plan[x.ix] && !did.has(x.ix)); if (!L.length) return ''; return `<div class="side1"><span>This week: ${esc(L.map(x => `${p.plan[x.ix].name} ${x.wd === t ? 'today' : WD[x.wd]}`).join(', '))}</span><button class="link" data-a="week0">Undo</button></div>`; };
  function fitIn() {
    const g = gap(), p = plan0(); if (!g || !p) return X.render(1); const t = (new Date().getDay() + 6) % 7; sheet({ title: 'The rest of this week', html: `${g.week.length ? `<ul class="list">${g.week.map(w => `<li class="item"><div class="g"><h3>${esc(w.name)}</h3><p>${w.wd === t ? 'Today' : WD[w.wd]}</p></div><span class="num"><small>${w.ex.length} exercises</small></span></li>`).join('')}</ul>` : '<p>No good day is left this week.</p>'}${g.later.length ? `<p class="note" style="margin-top:8px">${esc(list(g.later.map(i => p.plan[i].name)))} ${g.later.length > 1 ? 'come' : 'comes'} first next week.</p>` : ''}${whyBox('plan-rest-days')}`, foot: g.week.length ? '<button class="big" data-use>Use this week</button>' : '<button class="big" data-use>OK</button>', wire: z => { $('[data-use]', z).onclick = () => { Db.setMeta(g.week.length ? { week: { w: monday(Date.now()), t: Date.now(), plan: p.id, L: g.week.map(w => ({ wd: w.wd, ix: w.ix })) } } : { missX: monday(Date.now()) }); z.shut(() => X.render(1)); }; } });
  }
  const acts = {
    adjust(b) { const p = X.planOf(M().plan); if (p) open(p, Math.min(+b.dataset.i || 0, p.plan.length - 1)); }, adj0() { const was = M().adj; Db.setMeta({ adj: null }); X.render(1); toast('Back to your plan', 'Undo', () => { Db.setMeta({ adj: was }); X.render(1); }); }, minleft: left,
    hurtgo() { const h = Object.keys(hurts()); X.go(h.length === 1 ? '#/hurt/' + h[0] : '#/hurt'); }, hurtx() { Db.setMeta({ hurtX: today() }); X.render(1); }, missgo: fitIn, missx() { Db.setMeta({ missX: monday(Date.now()) }); X.render(1); }, week0() { Db.setMeta({ week: null, missX: null }); X.render(1); },
    bkx() { Db.setMeta({ bk: { ...(M().bk || {}), later: Date.now() + BK.later * C.DAY } }); X.render(1); }, async bkgo() { await X.backup(); X.render(1); }
  };
  return { more, easy, other, fitted: (p, i) => fit({ plan: [p.plan[i]] }).days[0].ex, day, head, under, nothing, lines, weekNote, acts, hurts, base, adj, timing, level, saved: () => Db.setMeta({ bk: { t: Date.now() } }) };
};
