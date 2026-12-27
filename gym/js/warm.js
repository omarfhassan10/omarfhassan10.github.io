// "Move first": five easy minutes made from today's exercises. An ordinary first line in the workout; nobody has to do it. The movements are chosen in movefirst.js.
import { $, esc, icon, clock, sfx, buzz } from './ui.js';
import { EX } from './catalog.js';
import * as C from './coach.js';
import { moves } from './movefirst.js';
import { whyBox } from './sheet.js';
const RING = 2 * Math.PI * 116;
export default (X, Two) => {
  let R = null, iv = null, lock = null, was = null; const gone = new Set(); // workouts in which it was done or passed
  const plan = s => moves(X.live(s).map(e => [e.id, e.n, e.lo, e.hi]), { hurts: Two.adjust.hurts(), have: Two.gym.kit() }), wanted = s => !gone.has(s.id) && !X.live(s).some(e => C.work(e).length) && X.live(s).some(e => { const E = EX[e.id]; return !E.quiet && !E.cardio; });
  const wake = async () => { try { if (!document.hidden) lock = await navigator.wakeLock?.request('screen'); } catch { } }, stop = () => { clearInterval(iv); iv = null; try { lock?.release(); } catch { } lock = null; };
  // the first line of "This workout", as long as nothing is logged
  function row(s) { if (!wanted(s)) return ''; const m = plan(s); if (!m.list.length) return ''; return `<li><a class="item" href="#/warm">${X.thumb(m.list[0].id)}<div class="g"><h3>Warm-up</h3><p>${Math.round(m.sec / 60)} min, ${m.list.length} movements</p></div><span class="btn sm">Start</span></a></li>`; }
  const tick = () => { if (!R || R.left) return; const l = (R.end - Date.now()) / 1000; if (l <= 0) return step(1); const n = Math.ceil(l), p = R.L[R.i]; if (n === was) return; was = n; const e = $('#big'); if (e) { e.textContent = n; $('#runb')?.setAttribute('stroke-dashoffset', RING * (1 - l / p.sec)); const sd = $('#sd'); if (sd) sd.textContent = n > p.sec / 2 ? 'First side' : 'Other side'; } if (p.sides && n === Math.floor(p.sec / 2)) { sfx.half(); buzz([80, 60, 80]); } else if (n <= 3) sfx.count(); };
  function step(d) { if (!R) return; const i = R.i + d; if (i >= R.L.length) return end(); if (i < 0) return; R.i = i; const s = R.L[i].sec; if (R.left) R.left = s; else R.end = Date.now() + s * 1000; was = null; sfx.go(); buzz(60); paint(); }
  const end = () => { const s = X.active(); if (s) gone.add(s.id); stop(); R = null; sfx.ease(); buzz([60, 60, 160]); X.backTo('#/go'); };
  function view() { const s = X.active(); if (!s) return void X.swapTo('#/'); if (!R || R.sid !== s.id) { const m = plan(s); if (!m.list.length) return void X.swapTo('#/go'); R = { sid: s.id, L: m.list, i: 0, end: 0, left: m.list[0].sec }; go(); } else if (!iv && !R.left) go(); paint(); }
  const go = () => { if (R.left) { R.end = Date.now() + R.left * 1000; R.left = 0; } sfx.wake(); was = null; wake(); clearInterval(iv); iv = setInterval(tick, 120); }, hold = () => { R.left = Math.max(.2, (R.end - Date.now()) / 1000); stop(); };
  function paint() {
    if (!R || X.route()[0] !== 'warm') return; const p = R.L[R.i], E = EX[p.id], nx = R.L[R.i + 1], l = R.left || (R.end - Date.now()) / 1000; X.show(E.id, { look: 1 }); if (X.G) { X.G.playing = !R.left && !X.G.still; X.G.dirty = true; } X.topBar({ t: 'Warm-up', s: `${R.i + 1} of ${R.L.length}`, right: '<button class="txt" data-a="warmend">Skip</button>' });
    X.el.sheet.innerHTML = `<div id="run"><div class="ring"><svg viewBox="0 0 252 252" aria-hidden="true"><circle cx="126" cy="126" r="116"/><circle class="r1" id="runb" cx="126" cy="126" r="116" stroke-dasharray="${RING}" stroke-dashoffset="${RING * (1 - l / p.sec)}" transform="rotate(-90 126 126)"/></svg><div><p>${R.left ? 'Paused' : 'Easy'}</p><p id="big" role="timer" style="--n:2">${Math.ceil(l)}</p><h2>${esc(E.name)}</h2>${p.sides ? `<p id="sd">${l > p.sec / 2 ? 'First side' : 'Other side'}</p>` : ''}</div></div><div class="up">${nx ? `${X.thumb(nx.id)}<div class="g"><p>Next</p><h3>${esc(EX[nx.id].name)}</h3></div><p>${clock(nx.sec)}</p>` : '<div class="g" style="min-height:52px"><p>Next</p><h3>Your workout</h3></div>'}</div><div class="ctr"><button class="ic f" data-a="warmback" aria-label="Back one movement" ${R.i ? '' : 'disabled'}>${icon('back')}</button><button class="pb" data-a="warmhold" aria-label="${R.left ? 'Continue' : 'Pause'}">${icon(R.left ? 'play' : 'pause')}</button><button class="ic f" data-a="warmnext" aria-label="Next movement">${icon('skip')}</button></div>${whyBox('c-general')}</div>`; X.layout();
  }
  addEventListener('visibilitychange', () => { if (document.hidden && R && !R.left && iv) { hold(); paint(); } });
  return { views: { warm: view }, row, leave: r => { if (r !== 'warm' && R && !R.left) hold(); }, acts: { warmend: () => end(), warmnext: () => step(1), warmback: () => step(-1), warmhold() { if (!R) return; R.left ? go() : hold(); paint(); } } };
};
