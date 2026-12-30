// About you: woman or man, body weight, height. Everything can stay empty, and nothing here is judged.
//   sex()            'w' | 'm' | null          kg(t)   body weight in kg at a time, or 0          cm()   height in cm, or 0
//   fields(o)        the two number fields with their units, for the short start and for the page        read(root)  saves them: true, or the words of what is wrong
//   lines(id)        what follows from the height for one exercise: how wide the hands, how high the box. '' when there is nothing to say
//   Saved in the settings: sex 'w' 'm' or 'n' (does not want to say), ht { v, u }, hu (cm or in), aby 1 = was asked for weight and height. The body weight is the log of insightview.js (bw)
import { $, $$, esc, icon, toast } from './ui.js';
import * as C from './coach.js';
import * as Db from './store.js';
import { whyBox } from './sheet.js';
import './evidence_w.js';
export const LB = 2.20462, IN = 2.54;
// shoulder width (bone to bone) and the height of the back of the knee as a share of the body height: medians of 4,082 men and 1,986 women, ANSUR II 2012
export const SHARE = { w: { sh: 36.5 / 162.6, knee: 38.7 / 162.6 }, m: { sh: 41.5 / 175.5, knee: 43 / 175.5 } };
export const LEAST = { kg: 25, lb: 55 }, MOST = { kg: 400, lb: 880 }, LOW = 100, HIGH = 250, SEX = [['w', 'Woman'], ['m', 'Man'], ['n', 'I would rather not say']];
const GRIP = new Set('bench-press paused-bench-press spoto-press pin-press board-press incline-bench-press decline-bench-press smith-bench-press smith-incline-press smith-decline-press larsen-press'.split(' ')), STEP = new Set('step-up bodyweight-step-up barbell-step-up lateral-step-down'.split(' ')), SIT = new Set('box-squat squat-to-chair single-leg-box-squat'.split(' '));
export const near = (x, st) => Math.round(x / st) * st;
// what the height says about one exercise: { t, v } in cm, or null
export function fit(id, cm, sex) { if (!(cm >= LOW && cm <= HIGH)) return null; const s = SHARE[sex] || { sh: (SHARE.w.sh + SHARE.m.sh) / 2, knee: (SHARE.w.knee + SHARE.m.knee) / 2 }; return GRIP.has(id) ? { k: 'grip', v: cm * s.sh * 1.5 } : STEP.has(id) || SIT.has(id) ? { k: STEP.has(id) ? 'step' : 'sit', v: cm * s.knee } : null; }
export default X => {
  const M = X.M, f = C.fmt, unit = () => X.unit(), hu = () => M().hu || (unit() === 'lb' ? 'in' : 'cm'), sex = () => M().sex === 'w' || M().sex === 'm' ? M().sex : null, cm = () => { const h = M().ht; return h?.v > 0 ? h.u === 'in' ? h.v * IN : h.v : 0; };
  const last = () => (Array.isArray(M().bw) ? M().bw : []).slice().sort((a, b) => b.t - a.t)[0], inU = e => !e ? 0 : e.u === unit() ? e.w : e.u === 'lb' ? e.w / LB : e.w * LB, kg = () => { const e = last(); return !e ? 0 : e.u === 'lb' ? e.w / LB : e.w; };
  const ftin = v => { const t = Math.round(v / IN); return [Math.floor(t / 12), t % 12]; }, high = () => { const v = cm(); if (!v) return ''; if (hu() === 'cm') return `${Math.round(v)} cm`; const [a, b] = ftin(v); return `${a} ft ${b} in`; }, heavy = () => { const e = last(); return e ? `${f(Math.round(inU(e) * 10) / 10)} ${unit()}` : ''; };
  const seg = (k, L, now, t) => `<div class="seg abu" role="group" aria-label="${t}">${L.map(([a, w]) => `<button type="button" data-${k}="${a}" aria-pressed="${now === a}">${w}</button>`).join('')}</div>`;
  const fields = () => { const v = cm(), [ft, i] = v ? ftin(v) : ['', '']; return `<div class="abf"><div><label class="lab" for="abw">Weight</label><div class="row"><input class="field g" id="abw" inputmode="decimal" autocomplete="off" value="${last() ? f(Math.round(inU(last()) * 10) / 10) : ''}">${seg('abu', [['kg', 'kg'], ['lb', 'lb']], unit(), 'Kilograms or pounds')}</div></div>
    <div><label class="lab" for="abh">Height</label><div class="row">${hu() === 'cm' ? `<input class="field g" id="abh" inputmode="decimal" autocomplete="off" value="${v ? Math.round(v) : ''}">` : `<input class="field g" id="abh" inputmode="numeric" autocomplete="off" value="${ft}" aria-label="Height, feet" placeholder="ft"><input class="field g" id="abi" inputmode="decimal" autocomplete="off" value="${i}" aria-label="Height, inches" placeholder="in">`}${seg('abh', [['cm', 'cm'], ['in', 'ft']], hu(), 'Centimetres or feet')}</div></div></div><p class="note" id="abe" role="alert" style="min-height:20px;margin-top:8px"></p>`; };
  const num = s => { const t = String(s ?? '').trim().replace(',', '.'); return t === '' ? null : /^\d+(\.\d+)?$/.test(t) ? +t : NaN; };
  // reads the fields. Nothing is saved while something is wrong
  function read(root) {
    const w = num($('#abw', root)?.value), a = num($('#abh', root)?.value), b = num($('#abi', root)?.value), bad = (t, q) => { const e = $('#abe', root); if (e) e.textContent = t; $(q, root)?.focus(); return false; };
    if (w !== null && !(w >= LEAST[unit()] && w <= MOST[unit()])) return bad(`Type a weight in ${unit()}, for example ${unit() === 'kg' ? '72.5' : '160'}, or leave it empty.`, '#abw');
    const h = hu() === 'cm' ? a : a === null && b === null ? null : (a || 0) * 12 + (b || 0), hcm = h === null ? 0 : hu() === 'cm' ? h : h * IN; if (h !== null && !(hcm >= LOW && hcm <= HIGH)) return bad(hu() === 'cm' ? 'Type a height in cm, for example 170, or leave it empty.' : 'Type feet and inches, for example 5 and 7, or leave them empty.', '#abh');
    const o = { aby: 1, ht: h === null ? null : { v: Math.round(h * 10) / 10, u: hu() } }, e = last(), old = e ? Math.round(inU(e) * 10) / 10 : null; if (w !== null && w !== old) { const t = Date.now(), L = (Array.isArray(M().bw) ? M().bw : []).filter(q => C.dayKey(q.t) !== C.dayKey(t)); L.push({ t, w: Math.round(w * 10) / 10, u: unit() }); o.bw = L.sort((x, y) => x.t - y.t); } Db.setMeta(o); return true;
  }
  // a change of the unit keeps what was typed
  function wire(root, again) {
    const keep = go => { const w = $('#abw', root).value, a = $('#abh', root).value, b = $('#abi', root)?.value, u0 = unit(), h0 = hu(); go(); again(); const W = $('#abw', root), wn = num(w), H = $('#abh', root), I = $('#abi', root); W.value = !wn || u0 === unit() ? w : f(Math.round(wn * (unit() === 'lb' ? LB : 1 / LB) * 10) / 10); const an = num(a), bn = num(b); if (h0 === hu()) { H.value = a; if (I) I.value = b ?? ''; } else if (h0 === 'cm') { const [x, y] = an ? ftin(an) : ['', '']; H.value = x; I.value = y; } else H.value = an || bn ? Math.round(((an || 0) * 12 + (bn || 0)) * IN) : ''; };
    $$('[data-abu]', root).forEach(b => b.onclick = () => unit() !== b.dataset.abu && keep(() => X.setUnit(b.dataset.abu))); $$('[data-abh]', root).forEach(b => b.onclick = () => hu() !== b.dataset.abh && keep(() => Db.setMeta({ hu: b.dataset.abh })));
  }
  const setSex = v => Db.setMeta({ sex: v });
  const notes = () => `${whyBox('about-you', 'What is it for?')}${whyBox('w-same', 'Do women train differently?')}`;
  // one line on Today for somebody who trained here before the app asked. Once, and never again after an answer or "No, thanks"
  const home = () => M().sex || M().aby || !Object.values(X.S().sessions).some(s => !s.x && !s.sample && s.t1) ? '' : `<section class="adv" aria-label="About you" style="margin-top:20px"><h3>New: tell the app about you</h3><p>Woman or man, weight and height. For better first weights and a grip that fits you.</p><a class="btn ink wide" style="margin-top:12px" href="#/about">Answer</a><button class="btn wide" style="margin-top:8px" data-a="abno">No, thanks</button></section>`;
  function page() {
    X.show('stand', { map: {} }); X.topBar({ right: '' }); const sh = X.el.sheet; sh.innerHTML = `<h1 style="margin-top:4px">About you</h1><p class="sub">Only for better suggestions. Everything can stay empty, and it stays on this device.</p><section style="margin-top:20px"><h2>Woman or man</h2><div class="answers" style="margin-top:10px" role="group" aria-label="Woman or man">${SEX.map(([a, t]) => `<button data-sx="${a}" aria-pressed="${M().sex === a}">${t}</button>`).join('')}</div></section><section><h2>Weight and height</h2><div id="abx" style="margin-top:10px">${fields()}</div><button class="btn wide" data-ok>Save</button></section><div id="abw2">${notes()}</div>`;
    const again = () => { $('#abx', sh).innerHTML = fields(); wire(sh, again); }; wire(sh, again); $$('[data-sx]', sh).forEach(b => b.onclick = () => { setSex(b.dataset.sx); $$('[data-sx]', sh).forEach(q => q.setAttribute('aria-pressed', q === b)); $('#abw2', sh).innerHTML = notes(); }); $('[data-ok]', sh).onclick = () => { if (read(sh)) { $('#abe', sh).textContent = ''; toast('Saved'); } }; $$('.abf input', sh).forEach(i => i.onkeydown = k => { if (k.key === 'Enter') $('[data-ok]', sh).click(); });
  }
  const row = () => { const L = [SEX.find(([k]) => k === M().sex && k !== 'n')?.[1], heavy(), high()].filter(Boolean); return `<li><a class="item" href="#/about" style="min-height:60px"><div class="g"><h3>About you</h3><p>${L.length ? esc(L.join(', ')) : 'Woman or man, weight, height'}</p></div>${icon('next')}</a></li>`; };
  function lines(id) { const r = fit(id, cm(), sex()); if (!r) return ''; const v = hu() === 'cm' ? `${near(r.v, r.k === 'grip' ? 1 : 1)} cm` : `${near(r.v / IN, 1)} inches`; return `<p class="fity"><strong>For your height.</strong> ${r.k === 'grip' ? `Hands at most about ${v} apart, 1.5 times the shoulder width.` : r.k === 'step' ? `A box of about ${v} bends the knee to a right angle. Start lower if it is hard.` : `At about ${v} your thighs are level with the floor.`}</p>${whyBox(r.k === 'grip' ? 'fit-grip' : 'fit-box')}`; }
  return { views: { about: page }, home, acts: { abno() { Db.setMeta({ aby: 1 }); X.render(1); toast('It is in the settings, under About you'); } }, row, sex, kg, cm, fields, read, wire, lines, setSex };
};
