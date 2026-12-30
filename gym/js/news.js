// "What is new": one line on Today after an update, and the page #/news. The newest first. N = the number of the update; `news` in the settings = the last one he has seen
import { esc, icon } from './ui.js';
import * as Db from './store.js';
import { PRACTICE } from './practice.js';
export const N = 16, LIST = [
  ['30 December 2026', [
    ['A new name: Full Range', 'Chalkline is now Full Range. Same app, same address, same workouts.', '#/'],
    ['A new look', 'Blue for what you can tap. Red only for the muscles.', '#/'],
    ['Squat, bench and deadlift', 'A new answer to "What matters most?" when you make a plan. Your total is in Strength.', '#/make'],
    ['For women too', 'Say if you are a woman or a man, and your weight and height. The first weights fit you better.', '#/about'],
    ['My gym doesn\'t have this', 'On a new plan, tap the arrows next to an exercise. The app puts in the closest one that you can do.', '#/make'],
    ['Heavy tries', 'After a heavy single the app gives a sensible weight for your normal sets.', ''],
    ['Impossible numbers', '0 or minus reps are not saved any more. The app says what is wrong.', ''],
    ['kg and lb', 'Old weights are turned exactly, so your totals stay the same.', '#/settings'],
    ['Full body, cardio and mobility', 'Three new groups in the list of exercises.', '#/exercises'],
    ['Shorter tutorial', 'Five steps. The rest is there if you want it.', '#/guide']]]
];
export default X => {
  const M = X.M;
  // somebody who opens the app for the first time does not need to hear what is new
  const start = () => { if (PRACTICE || !M().seen && !Object.keys(X.S().sessions).length && (M().news || 0) < N) Db.setMeta({ news: N }); };
  const page = () => { if ((M().news || 0) < N) Db.setMeta({ news: N }); X.show('stand', { map: {} }); X.topBar({ right: '' }); X.el.sheet.innerHTML = `<h1 style="margin-top:4px">What is new</h1>${LIST.map(([d, L]) => `<section><h2>${d}</h2><ul class="list" style="margin-top:4px">${L.map(([t, p, h]) => { const b = `<div class="g"><h3>${esc(t)}</h3><p>${esc(p)}</p></div>`; return `<li>${h ? `<a class="item" href="${h}">${b}${icon('next')}</a>` : `<div class="item">${b}</div>`}</li>`; }).join('')}</ul></section>`).join('')}<p class="note" style="margin-top:16px">Your workouts, plans and records are never touched by an update.</p>`; };
  const home = () => (M().news || 0) >= N ? '' : `<div class="side1 newl"><a class="link" href="#/news">The app was updated. See what is new</a><button class="ic" data-a="newsno" aria-label="Hide this">${icon('x')}</button></div>`;
  const row = () => `<li><a class="item" href="#/news" style="min-height:60px"><div class="g"><h3>What is new</h3><p>${LIST[0][0]}</p></div>${icon('next')}</a></li>`;
  return { start, views: { news: page }, home, row, acts: { newsno() { Db.setMeta({ news: N }); X.render(1); } } };
};
