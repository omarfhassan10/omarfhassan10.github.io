// How the app works: a walkthrough on the real screens with a practice log (practice.js), and one page with everything the app can do
import { icon, esc, reduced } from './ui.js';
import { PRACTICE, enter, leave, due } from './practice.js';
import { COUNT } from './catalog.js';
const N = () => COUNT().animated;
// h = the screen, q = what is lit, tap = the person taps it to go on, ok = and then this is true, free = it can be tried out
// the short way first: one workout from start to finish. `more` = only for who asks for the rest at the end
const STEPS = (X, still = document.documentElement.classList.contains('flat')) => [
  { h: '#/', t: 'How the app works', p: 'A practice workout, about 1 minute. Your own log is not touched.', go: 'Start' },
  { h: '#/', q: '#sheet .foot .big', t: 'Your next workout', p: 'Your plan gives the exercises, the app gives the weights. Tap Start workout. This is practice, so nothing is saved.', tap: 1, ok: () => X.active() && X.route()[0] === 'go' },
  { h: '#/go', q: '#sheet .cur .steps', t: 'Did it go differently?', p: 'Change the weight or the reps here. A set that is logged can be tapped and changed too.', free: 1 },
  { h: '#/go', q: '#bar .big', t: 'Log the set', p: 'Do your set, then tap here.', tap: 1, ok: () => X.active()?.ex.some(e => e.sets.length) },
  { h: '#/go', q: '#bar .rest', t: 'Rest', p: 'The timer starts by itself. Make it longer or shorter, or skip it.', free: 1 },
  { h: '#/go', q: '#top [data-a="finish"]', t: 'Finish', p: 'Tap Finish at the end. Each set is saved when you log it, so nothing is lost if you close the app.' },
  { more: 1, h: '#/go', q: '#sheet .coach', t: 'What to lift today', p: 'The app looks at your last workouts. Tap this line to see why.', free: 1 },
  { more: 1, h: '#/go', q: '#sheet .feel', t: 'How hard was it?', p: 'Tap how many reps you had left. The app uses it for the next weight.', free: 1 },
  { more: 1, h: '#/go', q: '#sheet [aria-label="Swap this exercise"]', t: 'Machine taken?', p: 'The arrows show other exercises for the same muscles.' },
  { more: 1, h: '#/exercises', q: '#sheet', head: 180, t: `${N()} exercises`, p: 'Search by name or muscle, or find a machine by its picture.' },
  { more: 1, h: '#/exercise/bench-press', q: '#stage', t: 'See how it is done', p: (still ? '' : 'Drag him to turn him. ') + 'Below are the right way and the common mistakes.', free: 1 },
  { more: 1, h: '#/progress', q: still ? '#sheet' : '#stage', head: still ? 220 : undefined, t: 'Progress', p: (still ? 'How many sets each muscle got in the last 7 days.' : 'The redder a muscle, the more sets it got in the last 7 days.') + ' Your records, goals and numbers are below.' },
  { more: 1, h: '#/plans', q: '#sheet [href^="#/make"]', t: 'Plans', p: 'Use a ready plan, or answer a few questions and get your own.' },
  { more: 1, h: '#/settings', q: '#sheet [data-a="json"]', t: 'Keep a backup', p: 'Your log is only on this device. Download it now and then.' }
];
// everything the app can do: name, where and what, address when it has a page of its own
const ALL = [
  ['Before a workout', [
    ['Less time', 'Today, Adjust. Choose the minutes you have and the workout gets shorter.', '#/'],
    ['Something hurts', 'Tap the place on the man. Exercises that load it are changed or left out.', '#/hurt'],
    ['Surprise me', 'Today, Adjust. Other exercises for the same muscles, only for today.', '#/'],
    ['About you', 'Woman or man, weight and height. Used for your first weights and for how wide to hold the bar.', '#/about'],
    ['Not in your gym', 'On a new plan, tap the arrows next to an exercise. The app puts in the closest one that you can do.', '#/make'],
    ['My gym', 'Choose the equipment you have. Plans and swaps use only that.', '#/gym'],
    ['Make me a plan', 'A few questions, then a plan for your days and your gym.', '#/make'],
    ['Plan check', 'On the page of a plan. What it lacks, and one tap to add it.', '#/plans'],
    ['Questions about your plan', 'On Today, at most one a week: too few sets, no progress, or an exercise you always leave out. Nothing changes without your yes.'],
    ['Plans from before', 'At the end of the list of plans. Deleted plans, and how a plan was before you changed it.', '#/oldplans']]],
  ['In a workout', [
    ['Warm-up', 'Five minutes for the muscles of today. First in the list of the workout.'],
    ['Swap', 'The arrows beside the name. Other exercises for the same muscles.'],
    ['Plates', 'Show the plates, under the set. Which plates go on each side.'],
    ['Change a set', 'Tap a set you logged. Change it, mark it as to failure, or add a drop.'],
    ['Pair two exercises', 'Note, pair, remove. No rest between the two.'],
    ['Running out of time', 'Tap the minutes at the top.']]],
  ['Learn an exercise', [
    ['Find a machine by its picture', 'For a machine whose name you do not know.', '#/machines'],
    ['Common mistakes', 'On the page of an exercise. The man shows the mistake.', '#/exercise/bench-press'],
    ['Compare with my video', 'On the page of an exercise. Your video beside the man, at the same moment.', '#/exercise/bench-press'],
    ['I feel it somewhere else', 'On the page of an exercise. Why, and what to change.', '#/exercise/bench-press'],
    ['Your own exercise', 'For something that is not in the list.', '#/new']]],
  ['Get stronger', [
    ['Test it', 'On the page of an exercise. Warm-up sets, then up to three heavy tries.', '#/exercise/bench-press'],
    ['Not getting stronger?', 'On the page of an exercise. What your log says about it.', '#/exercise/bench-press'],
    ['Goals', 'A weight or a number of reps, with a date.', '#/goal/new'],
    ['Circuits', 'Exercises on a clock, with sounds.', '#/circuits']]],
  ['Your progress', [
    ['Sets per muscle', 'What got enough this week and what did not.', '#/progress'],
    ['Stronger', 'Progress, Stronger. The man shows which muscles got stronger.', '#/progress'],
    ['Your week in words', 'Progress, further down. What was special in the last 7 days.', '#/progress'],
    ['Strength', 'All lifts in one line, each lift, and how you came back after a break.', '#/stats/strength'],
    ['When will I reach it?', 'On the page of a lift in Strength. Choose a weight and see your chance.', '#/stats/strength'],
    ['Your strength type', 'Better at heavy sets or at many reps. At the end of Strength.', '#/stats/strength'],
    ['More sets or fewer?', 'What went with faster gains in your log. At the end of Muscles.', '#/stats/muscles'],
    ['Records', 'All of them, with their day. Progress shows what is in reach next workout.', '#/stats/records'],
    ['Body weight', 'Then pull-ups and dips count your body, and you see your strength for your weight.', '#/stats/body'],
    ['Measurements', 'Arm, chest, waist and more, with a tape.', '#/sizes'],
    ['Rose fastest', 'Which exercises got stronger the fastest. In Strength.', '#/stats/strength'],
    ['Badges', 'Real things from your log, and everything you ever lifted.', '#/badges'],
    ['Weekly challenge', 'One small goal on Today. You can change it or turn it off in the settings.'],
    ['Totals and best conditions', 'When you lift best: time of day, days of rest.', '#/stats/totals'],
    ['Months and years', 'Progress, further down. A look back at each one.', '#/progress'],
    ['Photos', 'They stay on this device.', '#/photos']]],
  ['Your log', [['Backup', 'Download log, and load it on a new phone.', '#/settings'],
    ['Bring back what was erased', 'For 30 days, in the settings.', '#/settings']]]
];
export default X => {
  let ALL1 = [], rest1 = true, at = -1, box = null, hole = null, card = null, L = [], step = null, target = null, timer = 0, since = 0, wait = 0, over = false, off = 0;
  const inside = e => card?.contains(e.target), lit = e => target && (step?.tap || step?.free) && target.contains(e.target);
  const guard = e => { if (!box || inside(e) || lit(e)) return; e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); };
  const go = h => { if ((location.hash || '#/') !== h) X.swapTo(h); };
  function place() { // follows the lit part wherever the page puts it
    if (!box) return; const W = innerWidth, H = innerHeight, ch = card.offsetHeight, cw = card.offsetWidth; let r = null;
    if (step?.q) { const q = document.querySelector(step.q), b = q?.getBoundingClientRect(); if (b && b.width && b.height) { if (target !== q) { target = q; show(q, b); } const z = target.getBoundingClientRect(); r = { l: Math.max(6, z.left - 6), t: Math.max(6, z.top - 6), r: Math.min(W - 6, z.right + 6), b: Math.min(H - 6, (step.head ? Math.min(z.bottom, z.top + step.head) : z.bottom) + 6) }; } else if (Date.now() - since > 4000) return void next(); /* not on this screen: never get stuck */ }
    if (step?.q && !r) { hole.style.opacity = 0; card.style.visibility = 'hidden'; return; } /* the page is still on its way */ hole.style.opacity = 1; const h = r || { l: W / 2, t: H / 2, r: W / 2, b: H / 2 }; hole.style.transform = `translate(${h.l}px,${h.t}px)`; hole.style.width = Math.max(0, h.r - h.l) + 'px'; hole.style.height = Math.max(0, h.b - h.t) + 'px';
    let y = (H - ch) / 2, x = (W - cw) / 2; if (r) { const lo = H - r.b, up = r.t; y = lo >= ch + 24 ? r.b + 12 : up >= ch + 24 ? r.t - ch - 12 : lo > up ? H - ch - 12 : 12; x = Math.max(12, Math.min(W - cw - 12, (r.l + r.r) / 2 - cw / 2)); } if (r && H - r.b < ch + 24 && r.t < ch + 24) { const rt = W - r.r >= cw + 24, lt = r.l >= cw + 24; if (rt || lt) { x = rt ? r.r + 12 : r.l - cw - 12; y = Math.max(12, Math.min(H - ch - 12, (r.t + r.b - ch) / 2)); } } /* a phone held sideways: beside it */ card.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; card.style.visibility = '';
  }
  const show = (q, b) => { if (step.q === '#stage' || step.head) return void scrollTo(0, 0); const H = innerHeight; if (b.top < 70 || b.bottom > H - 90 && !q.closest('#bar, .foot')) q.scrollIntoView({ block: b.height > H * .5 ? 'start' : 'center', behavior: 'instant' }); };
  function paint() {
    const last = at >= L.length; step = last ? null : L[at]; target = null; since = Date.now(); if (step) go(step.h);
    card.innerHTML = last ? `<h2>${rest1 ? 'That is all you need' : 'That is how it works'}</h2><p>${rest1 ? 'You can start now. Or see the other parts: exercises, progress, plans.' : 'Your own log is as you left it.'}</p><div class="tcol"><button class="big" data-t="end">Done</button>${rest1 ? '<button class="btn wide" data-t="rest">Show me the rest</button>' : '<button class="btn wide" data-t="all">Everything it can do</button>'}</div>`
      : `<h2>${esc(step.t)}</h2><p>${esc(step.p)}</p><div class="trow"><span class="note">${off ? `${at + 1} of ${L.length}` : at ? `${at} of ${L.length - 1}` : ''}</span>${step.tap ? '' : `<button class="btn dark" data-t="next">${step.go || 'Next'}</button>`}</div><button class="btn wide" data-t="end">Skip tutorial</button>`;
    place(); setTimeout(() => { if (!box) return; place(); card.focus({ preventScroll: true }); }, 60);
  }
  function next() { clearInterval(wait); wait = 0; at++; paint(); }
  const quit = h => { if (over) return; over = true; leave(h); };
  // the tap went to the app itself. Go on as soon as the app has done it
  const tapped = () => { const s = step; if (!s?.tap || wait) return; const t0 = Date.now(); wait = setInterval(() => { if (step !== s || Date.now() - t0 > 3000) { clearInterval(wait); wait = 0; } else if (s.ok()) next(); }, 60); };
  function run() {
    if (!PRACTICE) return; ALL1 = STEPS(X); L = ALL1.filter(s => !s.more); box = document.createElement('div'); box.id = 'tour'; box.innerHTML = '<div class="thole"></div><div class="tcard" tabindex="-1" role="dialog" aria-label="How the app works" aria-live="polite"></div>'; [hole, card] = box.children; document.body.append(box); if (reduced()) box.classList.add('calm');
    for (const k of ['pointerdown', 'mousedown', 'touchstart', 'touchmove', 'wheel', 'click', 'dblclick', 'contextmenu']) addEventListener(k, guard, { capture: true, passive: false });
    addEventListener('keydown', e => { if (e.key === 'Escape') return void quit('#/'); if (e.key !== 'Tab') return; const F = [...card.querySelectorAll('button'), ...(target && (step?.tap || step?.free) ? [target, ...target.querySelectorAll('button, a, input, summary')].filter(q => q.matches('button, a, input, summary')) : [])], i = F.indexOf(document.activeElement); e.preventDefault(); F[(i + (e.shiftKey ? F.length - 1 : 1)) % F.length]?.focus(); }, true);
    card.onclick = e => { const k = e.target.closest('[data-t]')?.dataset.t; if (k === 'next') next(); else if (k === 'end') quit('#/'); else if (k === 'rest') { rest1 = false; L = ALL1.filter(s => s.more); at = -1; off = 1; next(); } else if (k === 'all') quit('#/guide'); };
    document.addEventListener('click', e => { if (lit(e)) tapped(); }); addEventListener('hashchange', () => { if (step && !step.tap && (location.hash || '#/') !== step.h) X.swapTo(step.h); }); // back, or a link: stay with the walkthrough
    timer = setInterval(place, 80); addEventListener('resize', place); next();
  }
  function guide() {
    X.topBar(); X.el.sheet.innerHTML = `<h1 style="margin-top:4px">How the app works</h1><p class="note" style="margin-top:6px">A walkthrough with a practice workout, about 1 minute, or 2 with everything. Your own log is not touched.</p>${ALL.map(([t, l]) => `<section><h2>${t}</h2><ul class="list" style="margin-top:4px">${l.map(([n, p, h]) => { const b = `<div class="g"><h3>${esc(n)}</h3><p>${esc(p)}</p></div>`; return `<li>${h ? `<a class="item" href="${h}">${b}${icon('next')}</a>` : `<div class="item">${b}</div>`}</li>`; }).join('')}</ul></section>`).join('')}${X.foot('<button class="big" data-a="tour">Show me around</button>')}`;
  }
  return {
    run, views: { guide }, acts: { tour() { enter(); } },
    // the first opening goes to the walkthrough by itself, but not out of a workout and not from a link to another screen
    auto() { const a = X.active(); return !PRACTICE && ['', '#', '#/'].includes(location.hash) && !(a && Date.now() - (a.u || a.t0 || 0) < 3 * 36e5) && due(); }, enter,
    row: () => `<li><a class="item" href="#/guide"><div class="g"><h3>How the app works</h3><p>Walkthrough, and everything it can do</p></div>${icon('next')}</a></li>`
  };
};
