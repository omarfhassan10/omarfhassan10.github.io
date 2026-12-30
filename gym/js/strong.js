// What the log says about getting stronger, in four small places: the man on Progress, one line about balance, "Not getting stronger?" on an exercise, and the best conditions on the page Totals.
// The numbers come from stronger.js, balance.js, stuck.js and conditions.js. Nothing here speaks unless there is something to say, or somebody asks.
import { $, $$, esc, icon, toast } from './ui.js';
import { EX, NAMES, lowName } from './catalog.js';
import * as C from './coach.js';
import * as Db from './store.js';
import * as St from './stronger.js';
import { check as balance } from './balance.js';
import * as Sk from './stuck.js';
import * as Co from './conditions.js';
import { whyBox } from './sheet.js';
const TONE = [0, .3, .45, .62, .8, 1], low = id => lowName(EX[id]);
export default (X, Two) => {
  const M = X.M, S = () => X.S().sessions, level = () => C.levelNow(S(), M().level), opts = () => ({ now: Date.now(), unit: X.unit(), level: level(), have: Two.gym.kit(), hurts: Two.adjust.hurts() }), rec = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  // ---- the man: trained in the last 7 days, or stronger since the start
  let mode = 0, G = null; const grown = () => G = St.grown(S(), opts()), back = () => { const y = scrollY; X.render(1); scrollTo(0, y); };
  const swt = () => `<div class="seg" role="group" aria-label="What the figure shows" style="margin-top:16px"><button data-a="strong0" aria-pressed="${!mode}">Trained</button><button data-a="strong1" aria-pressed="${!!mode}">Stronger</button></div>`;
  const map = m => { if (!mode) return m; const g = grown(), o = {}; for (const k in g) if (g[k].tone > 0) o[k] = TONE[g[k].tone]; return o; };
  const side = h => { if (!mode) return h; const n = Object.values(G || grown()).filter(q => q.clear).length; return `<p class="lab">Since your start</p><strong>${n}</strong><p>${n === 1 ? 'muscle' : 'muscles'} stronger</p><p class="note">The first 3 workouts after you found your weight against the last&nbsp;3</p>`; };
  const tag = n => mode ? St.words(n, (G || grown())[n], X.unit()).replace(`${NAMES[n]}: `, '') : null;
  function list(h) {
    if (!mode) return h; const g = G || grown(), L = C.BIG.slice().sort((a, b) => (g[b]?.clear ? g[b].pct ?? 0 : g[b] ? -1 : -2) - (g[a]?.clear ? g[a].pct ?? 0 : g[a] ? -1 : -2)), say = n => { const t = St.words(n, g[n], X.unit()).replace(`${NAMES[n]}: `, ''); return t.charAt(0).toUpperCase() + t.slice(1); };
    return `<h2>Stronger</h2><ul class="list" style="margin-top:4px">${L.map(n => g[n] ? `<li><details class="gr"><summary><span class="g"><h3>${NAMES[n]}</h3><p>${esc(say(n))}</p></span></summary><ul class="lfs">${g[n].lifts.map(l => { const t = St.liftLine(l, X.unit()), nm = `${EX[l.id].name}: `, r = t.replace(nm, ''); return `<li><a class="item" href="#/stats/lift/${esc(l.id)}">${X.thumb(l.id)}<div class="g"><h3>${esc(EX[l.id].name)}</h3><p>${esc(r.charAt(0).toUpperCase() + r.slice(1))}</p></div>${icon('next')}</a></li>`; }).join('')}</ul></details></li>` : `<li class="item" style="min-height:56px"><div class="g"><h3>${NAMES[n]}</h3><p>Not enough yet</p></div></li>`).join('')}</ul>
    <p class="note" style="margin-top:10px">White is not enough yet, or about the same. The red gets deeper from 10, 20, 40 and 60% on. At least the first 6 weeks with a lift do not count, because then the weight rises mostly while you find the right one. After that it takes ${St.LIMITS.workouts.v} workouts over 3 weeks. Compared only with yourself.</p>${whyBox('real-change')}`;
  }
  // ---- one side of the body gets far less than the other
  function bal() {
    if (mode || Object.values(rec(M().balq)).some(t => Date.now() - t < 7 * C.DAY)) return ''; /* one answer is enough for a week */ const p = X.planOf(M().plan), b = balance(S(), { ...opts(), range: M().range ? { lo: M().range[0], hi: M().range[1] } : undefined, plan: p, quiet: rec(M().balq) }); if (!b) return '';
    return `<details class="coach balc"><summary>${esc(b.say)}</summary><div class="in"><div class="two"><button class="btn" data-a="baladd" data-id="${esc(b.add)}">${X.active() || p ? `Add ${esc(low(b.add))}` : `Start a workout with ${esc(low(b.add))}`}</button><button class="btn" data-a="balno" data-k="${esc(b.k)}">I want it like this</button></div>${whyBox('f-ratio')}</div></details>`;
  }
  // ---- "Not getting stronger?"
  let asked = ''; const tries = () => rec(M().stuck), of = id => { const r = tries()[id]; return r && typeof r === 'object' && r.id === id && typeof r.t0 === 'number' && r.t0 > 0 && r.t0 < Date.now() + C.DAY ? r : null; };
  const goal = () => rec(M().make).goal, look = (id, a) => Sk.check(S(), id, { ...opts(), goal: goal(), asked: a });
  function stuck(e, n) {
    if (!n || !Sk.line(S(), e.id).kind) return ''; const r = of(e.id), wrap = h => `<div class="stk">${h}</div>`;
    if (r) { const f = Sk.follow(S(), r, opts()), since = X.date(r.t0).replace(/^(Today|Yesterday)$/, z => z.toLowerCase()); return wrap(f ? `<p>${esc(f.say)}</p><button class="btn" data-a="stkend" data-id="${esc(e.id)}">OK</button>` : `<div class="side1"><span>Since ${esc(since)}: ${esc(String(r.say || '').slice(0, 200))}</span><button class="link" data-a="stkend" data-id="${esc(e.id)}">Stop</button></div>`); }
    const a = asked === e.id, c = look(e.id, a); if (c.state !== 'stuck' && !a) return wrap(`<button class="link" data-a="stkask" data-id="${esc(e.id)}">Not getting stronger?</button>`);
    return wrap(`<h3>${esc(c.say)}</h3>${c.change ? `<p style="margin-top:4px">${esc(c.change.say)}</p>${c.light ? '<p class="note">Other lifts went down too, so a lighter week is also an option.</p>' : ''}<button class="btn" style="margin-top:10px" data-a="stkdo" data-id="${esc(e.id)}">Do this</button>${whyBox(c.change.src)}` : ''}`);
  }
  // in the opened line of a workout. Looked up once for each exercise and workout, because it reads the whole log
  const seen = new Map(); function coach(e) { const s = X.active(); if (!s) return ''; const k = s.id + e.id; if (!seen.has(k)) { if (seen.size > 40) seen.clear(); const c = of(e.id) ? null : look(e.id, false); seen.set(k, c?.state === 'stuck' && c.change ? `<p>${esc(c.say)} ${esc(c.change.say)}</p>` : ''); } return seen.get(k); }
  // ---- time of day, rest days, place in the workout
  function conditions() {
    const now = Date.now(), prev = M().cond && typeof M().cond === 'object' && Array.isArray(M().cond.Q) && M().cond.t > 0 ? M().cond : null, fresh = Co.look(S(), { now, prev }), due = Co.due(prev, now, S()); if (due && fresh.Q.some(q => q.state !== 'few')) setTimeout(() => Db.setMeta({ cond: { t: fresh.t, Q: fresh.Q.map(q => ({ k: q.k, state: q.state, d: q.d ?? null, say: q.say })) } }), 0);
    const T = { time: 'Time of day', rest: 'Rest days before', place: 'Place in the workout' }, Q = fresh.Q.map(q => { const o = !due && q.state !== 'few' && prev.Q.find(z => z?.k === q.k && ['clear', 'soon', 'none'].includes(z.state)); return o ? { ...q, say: String(o.say) } : q; });
    return `<h3 style="margin-top:24px">Best conditions</h3><ul class="list">${Q.map(q => `<li style="padding:10px 0"><p class="lab">${T[q.k]}${q.lift && EX[q.lift] ? `, ${esc(low(q.lift))}` : ''}</p><p>${esc(q.say)}</p></li>`).join('')}</ul>${whyBox('conditions')}`;
  }
  const acts = {
    strong0() { mode = 0; back(); $('[data-a=strong0]')?.focus({ preventScroll: true }); }, strong1() { mode = 1; back(); $('[data-a=strong1]')?.focus({ preventScroll: true }); },
    baladd(b) { const id = b.dataset.id; if (!EX[id]) return; if (X.active()) return X.acts('addnow', b); const u = Two.adjust.more(id); if (!u) return X.acts('addnow', b); toast(`${EX[id].name} added to ${u.name}`, 'Undo', () => { u.undo(); back(); }); }, balno(b) { const was = rec(M().balq); Db.setMeta({ balq: { ...was, [b.dataset.k]: Date.now() } }); back(); toast('Quiet for 3 months', 'Undo', () => { Db.setMeta({ balq: was }); back(); }); },
    stkask(b) { asked = b.dataset.id; back(); }, stkdo(b) { const id = b.dataset.id, c = look(id, true); if (!c.change) return back(); const was = tries(); Db.setMeta({ stuck: { ...was, [id]: { ...Sk.start(S(), id, c.change, opts()), say: c.change.say } } }); asked = ''; back(); toast('Saved. The app looks again in a few weeks', 'Undo', () => { Db.setMeta({ stuck: was }); back(); }); },
    stkend(b) { const was = tries(), o = { ...was }; delete o[b.dataset.id]; Db.setMeta({ stuck: o }); asked = ''; back(); toast('Ended', 'Undo', () => { Db.setMeta({ stuck: was }); back(); }); }
  };
  return { swt, map, side, tag, list, bal, stuck, coach, conditions, acts, views: {}, on: () => mode, leave: r => { if (r !== 'exercise') asked = ''; } };
};
