// "Right way" and "Common mistakes" on the exercise page. The words come from mistakes.js, the wrong movement from wrong.js through the 3D view.
import { $, $$, esc, reduced } from './ui.js';
import { mistakes } from './mistakes.js';
import { EX, lowName } from './catalog.js';
import { LIBRARY } from './library.js';
import { ANIM } from './animated.js';
function tag(G) { if (G && !G.markEl) { const d = document.createElement('div'); d.className = 'badtag'; d.textContent = 'Mistake'; d.setAttribute('aria-hidden', 'true'); ($('#over') || G.host).append(d); G.markEl = d; } }
// one line under the name: what makes a close variation different, and why some muscles show only a little red
const DEEP = { cuff: 'The main muscles are small and lie deep around the shoulder blade, so only a little red shows.', hipflex: 'The main muscle lies deep at the front of the hip, so only a little red shows.' };
export function about(e) {
  if (!e.anim) return ''; const L = []; if (e.note) { const b = EX[LIBRARY.find(x => x.id === e.id)?.like] || EX[ANIM[e.id]?.base]; if (b && b.id !== e.id) L.push(`A variation of the <a href="#/exercise/${b.id}">${esc(lowName(b))}</a>. ${esc(e.note)}`); }
  const m = Object.entries(e.work || {}).sort((a, b) => b[1] - a[1])[0]?.[0]; if (e.id === 'cable-internal-rotation') L.push('The main muscle lies deep, on the front of the shoulder blade. The picture can only show the muscles around it.'); else if (DEEP[m]) L.push(DEEP[m]); return L.map(t => `<p class="note">${t}</p>`).join('');
}
// they moved like a similar exercise before they had their own movement: the mistakes are still shown on that one
const AS = { 'board-press': 'bench-press', 'band-push-up': 'push-up', 'assisted-dip': 'dip', 'band-assisted-dip': 'dip', 'assisted-pull-up': 'pull-up', 'band-assisted-pull-up': 'pull-up', 'neutral-grip-pulldown': 'lat-pulldown', 'machine-pulldown': 'lat-pulldown', 'kroc-row': 'one-arm-row', 'kettlebell-row': 'one-arm-row', 'machine-shrug': 'barbell-shrug', 'band-assisted-chin-up': 'chin-up', 'chest-to-bar-pull-up': 'pull-up', 'twenty-ones-curl': 'barbell-curl', 'lying-cable-triceps-extension': 'skull-crusher', 'safety-bar-squat': 'back-squat', 'deficit-deadlift': 'deadlift', 'paused-deadlift': 'deadlift', 'landmine-squat': 'goblet-squat', 'suspension-squat': 'bodyweight-squat', 'machine-hip-thrust': 'hip-thrust', 'machine-standing-calf-raise': 'standing-calf-raise', 'band-hip-thrust': 'hip-thrust', 'rkc-plank': 'plank', 'dumbbell-swing': 'kettlebell-swing' };
// right = the words for the right way. They step aside while a mistake is shown
export function forms(box, e, G, right) {
  if (!box) return; const as = e.anim && AS[e.id], L = mistakes(e.id) || (as ? mistakes(as) : e.like && !e.anim ? mistakes(e.like) : null); const more = about(e); if (!L) { box.innerHTML = more; box.hidden = !more; return; } tag(G); box.className = 'fm'; let on = -1;
  const draw = () => { const m = L[on]; if (right) right.hidden = !!m; box.innerHTML = `<div class="seg" role="group" aria-label="How to do it"><button data-fm="-1" aria-pressed="${on < 0}">Right way</button><button data-fm="0" aria-pressed="${on >= 0}">Common mistakes</button></div>${m ? `<div class="ms" role="group" aria-label="Mistakes">${L.length > 1 ? L.map((x, i) => `<button data-fm="${i}" aria-pressed="${i === on}">${esc(x[1])}</button>`).join('') : ''}</div><dl aria-live="polite"><dt class="w">Mistake: ${esc(m[1].charAt(0).toLowerCase() + m[1].slice(1))}</dt><dd>${esc(m[2])}</dd><dt>Better</dt><dd>${esc(m[3])}</dd></dl>` : more}`; };
  const set = i => { on = i; draw(); if (G) { G.setWrong(i < 0 ? null : L[i][0], { as }); G.playing = !G.still && !reduced(); if (!G.playing && !G.still) G.phase = .4; if (G.still) G.draw(); } };
  box.onclick = ev => { const b = ev.target.closest('[data-fm]'); if (!b) return; const i = +b.dataset.fm, second = b.parentElement.classList.contains('seg'); if (second && i === 0 && on >= 0) return; set(i); $(`${second ? '.seg' : '.ms'} [data-fm="${i}"]`, box)?.focus({ preventScroll: true }); };
  draw(); $$('[data-cue]').forEach(b => b.addEventListener('click', () => { if (on >= 0) set(-1); }, true)); // a step of the right way is shown on the right form
}
