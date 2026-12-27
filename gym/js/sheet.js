// A sheet from the bottom of the screen, and the small "Why?" at the end of an explanation. Shared by the screens of update 2.
//   const d = sheet({ title, html, foot, wire })   d.fill({ title, html, foot, wire }) shows something else in the same sheet. d.shut(then) closes it, then runs `then`
//   It closes with a tap outside, a swipe down on its head, Escape and with back. The page behind keeps its place
//   whyBox(id)    one or two sentences, how sure, the studies. id = entry in evidence.js, or { text, by, src }
import { $, esc, icon } from './ui.js';
import { EVIDENCE } from './evidence.js';
let now = null, ver = 0, tap = { t: -1e4 }; export const open = () => !!now;
// a double tap is one tap: when the first one opened, changed or closed a sheet, a second one at the same place does nothing
addEventListener('click', e => { if (!e.detail) return; const t = e.timeStamp; if (tap.v !== ver && t - tap.t < 400 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 40) { e.preventDefault(); e.stopImmediatePropagation(); return; } tap = { t, x: e.clientX, y: e.clientY, v: ver }; }, true);
export function sheet(o) {
  now?.kill(); $('#toast')?.classList.remove('on'); const d = document.createElement('dialog'); d.className = 'sheet'; d.setAttribute('aria-labelledby', 'sht'); let y0 = null, dy = 0, then = null, dead = false;
  const kill = () => { if (dead) return; dead = true; ver++; removeEventListener('popstate', pop); if (d.open) d.close(); d.remove(); if (now === d) now = null; const f = then; then = null; f?.(); }, pop = () => kill();
  d.kill = () => { then = null; kill(); }; d.shut = f => { if (dead) return void f?.(); then = f || null; if (history.state?.sheet) history.back(); else kill(); };
  d.fill = ({ title, html, foot = '', wire, back }) => { ver++; d.innerHTML = `<div class="shead"><i aria-hidden="true"></i>${back ? `<button class="ic" data-sback aria-label="Back">${icon('back')}</button>` : ''}<h2 id="sht">${esc(title)}</h2><button class="ic" data-sx aria-label="Close">${icon('x')}</button></div><div class="sbody">${html}</div>${foot ? `<div class="sfoot">${foot}</div>` : ''}`; if (back) $('[data-sback]', d).onclick = back; $('[data-sx]', d).onclick = () => d.shut(); wire?.(d); const h = $('.shead', d);
    h.onpointerdown = e => { if (e.target.closest('button')) return; y0 = e.clientY; dy = 0; try { h.setPointerCapture(e.pointerId); } catch { } }; h.onpointermove = e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); d.style.transform = `translateY(${dy}px)`; }; h.onpointerup = h.onpointercancel = () => { if (y0 === null) return; y0 = null; if (dy > 60) d.shut(); else d.style.transform = ''; }; return d; };
  d.addEventListener('cancel', e => { e.preventDefault(); d.shut(); }); d.addEventListener('click', e => { if (e.target === d && e.detail) d.shut(); }); d.fill(o); document.body.append(d); if (history.state?.sheet) history.replaceState({ ...history.state }, ''); else history.pushState({ ...history.state, sheet: 1 }, ''); addEventListener('popstate', pop); d.tabIndex = -1; d.showModal(); d.focus({ preventScroll: true }); /* no ring around the X when a sheet opens */ now = d; return d;
}
const SURE = { strong: 'Well supported by studies.', moderate: 'Fairly well supported by studies.', weak: 'Little research on this yet.', none: 'No study has tested this.' };
export function whyBox(id, words = 'Why?') {
  const e = typeof id === 'string' ? EVIDENCE[id] : id; if (!e) return ''; const text = e.why || e.text; return `<details class="why"><summary>${esc(words)}</summary><p>${esc(text)}${/rule of thumb/i.test(text) || !e.thumb ? '' : ' The exact number is a rule of thumb.'}${SURE[e.sure] ? ' ' + SURE[e.sure] : ''}</p>${e.src?.length ? `<p class="note">${e.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`).join('; ')}${e.more ? `; ${+e.more} more` : ''}. The links need the internet.</p>` : e.by ? `<p class="note">${esc(e.by)}</p>` : ''}</details>`;
}
