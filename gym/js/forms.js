// "Right way" and "Common mistakes" on the exercise page. The words come from mistakes.js, the wrong movement from wrong.js through the 3D view.
import { $, $$, esc } from './ui.js';
import { mistakes } from './mistakes.js';
import { EX } from './catalog.js';
import { LIBRARY } from './library.js';
import { ANIM } from './animated.js';
const BLUE = '#1458d4';
const css = `html[data-theme=dark]{--bad-line:#86b4ff}.fm{margin-top:16px}.fm .seg{display:flex}.fm .seg button{flex:1;padding:0 6px}.fm .ms{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.fm .ms button{min-height:44px;padding:6px 14px;border-radius:22px;border:1.5px solid var(--line);font-weight:620;font-size:15px}.fm .ms button[aria-pressed=true]{border-color:var(--bad-line,${BLUE});color:var(--bad-line,${BLUE});box-shadow:inset 0 0 0 1px var(--bad-line,${BLUE})}.fm dl{margin:12px 0 0;padding:12px 14px;border-radius:8px;background:var(--mat2)}.fm dt{font-weight:700;font-size:14px}.fm dt.w{color:var(--bad-line,${BLUE})}.fm dd{margin:2px 0 10px}.fm dd:last-child{margin-bottom:0}.badtag{position:absolute;left:0;top:0;background:${BLUE};color:#fff;font-weight:750;font-size:15px;line-height:1;padding:8px 11px;border-radius:6px;pointer-events:none;opacity:0;transition:opacity .2s;white-space:nowrap;will-change:transform}.badtag.on{opacity:1}`;
function tag(G) { if (!document.getElementById('fmcss')) { const s = document.createElement('style'); s.id = 'fmcss'; s.textContent = css; document.head.append(s); } if (G && !G.markEl) { const d = document.createElement('div'); d.className = 'badtag'; d.textContent = 'Mistake'; d.setAttribute('aria-hidden', 'true'); ($('#over') || G.host).append(d); G.markEl = d; } }
// one line under the name: what makes a close variation different, and why some muscles show only a little red
const DEEP = { cuff: 'The main muscles are small and lie deep around the shoulder blade, so only a little red shows.', hipflex: 'The main muscle lies deep at the front of the hip, so only a little red shows.' };
export function about(e) {
  if (!e.anim) return ''; const L = []; if (e.note) { const b = EX[LIBRARY.find(x => x.id === e.id)?.like] || EX[ANIM[e.id]?.base]; if (b && b.id !== e.id) L.push(`A variation of the <a href="#/exercise/${b.id}" style="text-decoration:underline">${esc(b.name.charAt(0).toLowerCase() + b.name.slice(1))}</a>. ${esc(e.note)}`); }
  const m = Object.entries(e.work || {}).sort((a, b) => b[1] - a[1])[0]?.[0]; if (e.id === 'cable-internal-rotation') L.push('The main muscle lies deep, on the front of the shoulder blade. The picture can only show the muscles around it.'); else if (DEEP[m]) L.push(DEEP[m]); return L.map(t => `<p class="small soft" style="margin-top:10px">${t}</p>`).join('');
}
export function forms(box, e, G) {
  if (!box) return; const L = mistakes(e.id) || (e.like && !e.anim ? mistakes(e.like) : null); const more = about(e); if (!L) { box.innerHTML = more; box.hidden = !more; return; } tag(G); box.className = 'fm'; let on = -1;
  const draw = () => { const m = L[on]; box.innerHTML = `<div class="seg" role="group" aria-label="How to do it"><button data-fm="-1" aria-pressed="${on < 0}">Right way</button><button data-fm="0" aria-pressed="${on >= 0}">Common mistakes</button></div>${m ? `<div class="ms" role="group" aria-label="Mistakes">${L.length > 1 ? L.map((x, i) => `<button data-fm="${i}" aria-pressed="${i === on}">${esc(x[1])}</button>`).join('') : ''}</div><dl aria-live="polite"><dt class="w">Mistake: ${esc(m[1].charAt(0).toLowerCase() + m[1].slice(1))}</dt><dd>${esc(m[2])}</dd><dt>Better</dt><dd>${esc(m[3])}</dd></dl>` : more}`; };
  const set = i => { on = i; draw(); if (G) { G.setWrong(i < 0 ? null : L[i][0]); G.playing = !G.still; if (G.still) G.draw(); } };
  box.onclick = ev => { const b = ev.target.closest('[data-fm]'); if (!b) return; const i = +b.dataset.fm, second = b.parentElement.classList.contains('seg'); if (second && i === 0 && on >= 0) return; set(i); $(`${second ? '.seg' : '.ms'} [data-fm="${i}"]`, box)?.focus({ preventScroll: true }); };
  draw(); $$('[data-cue]').forEach(b => b.addEventListener('click', () => { if (on >= 0) set(-1); }, true)); // a step of the right way is shown on the right form
}
