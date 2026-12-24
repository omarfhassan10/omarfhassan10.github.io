import {PEOPLE, GROUPS} from './names.js';
import {makeWall} from './wall.js';
const $ = id => document.getElementById(id);
const T = {
 en:{dir:'ltr', me:'Omar Farouk', other:'العربية', h1:'Pick a name from 138 companions of the Prophet ﷺ',
  say:'صحابة is an Arabic app about their lives. Read each story, see where it came from, and test what you remember.',
  open:'Open the app', kids:'Stories for children', wall:'The names', back:'Back to the site', wait:'Opening the app…',
  all:n => `Show all ${n} names`, less:'Show fewer names', every:'Everyone',
  groups:['Ten promised Paradise','Earliest Muslims','Conquest leaders','Ansar leaders','Known by few','The Prophet’s wives and family','Scholars'],
  in:'What you can do inside',
  pick:[['Tap a hard word to see its meaning','Dotted words open a short explanation without leaving the page. 2,548 of them are explained.'],
   ['Check where a report came from','Tap the small number after a sentence to see the book it is from and how strong the report is.'],
   ['Answer questions on each life','What you get right comes back after 1, 3, 7, 14 and 30 days. What you miss comes back the same day.'],
   ['Guess who it is','You get one fact and four names.'],
   ['Read the children’s stories','The same companions, told in short stories, with stars to collect.']],
  note:'This is a trial version. A specialist has not reviewed the texts yet, so check anything important in a trusted source.', by:'Made by Omar Farouk, with Claude.'},
 ar:{dir:'rtl', me:'عمر فاروق', other:'English', h1:'اختر اسمًا من ١٣٨ من صحابة رسول الله ﷺ',
  say:'«صحابة» تطبيق عن حياتهم. اقرأ السيرة، واعرف مصدر كل خبر، واختبر ما تذكره.',
  open:'افتح التطبيق', kids:'حكايات للأطفال', wall:'الأسماء', back:'ارجع إلى الموقع', wait:'يُفتح التطبيق…',
  all:n => `اعرض الأسماء كلها (${ar(n)})`, less:'اعرض أسماء أقل', every:'الكل', groups:GROUPS, in:'ماذا تجد في التطبيق',
  pick:[['اضغط على الكلمة الصعبة لتعرف معناها','الكلمات المنقّطة تفتح شرحًا قصيرًا وأنت في مكانك. في التطبيق شرح ٢٥٤٨ كلمة.'],
   ['اعرف من أين جاء الخبر','اضغط على الرقم الصغير بعد الجملة لترى الكتاب الذي وردت فيه ودرجة الخبر.'],
   ['اختبر نفسك في كل سيرة','السؤال الذي تصيبه يعود بعد يوم، ثم ٣، ثم ٧، ثم ١٤، ثم ٣٠. والذي تخطئه يعود في اليوم نفسه.'],
   ['خمّن من هو','معلومة واحدة وأربعة أسماء.'],
   ['اقرأ حكايات الأطفال','الصحابة أنفسهم في قصص قصيرة، ومعها نجوم تجمعها.']],
  note:'هذه نسخة تجريبية، ولم يراجع مختصٌّ نصوصها بعد، فارجع في المهم إلى مصدر موثوق.', by:'صنعه عمر فاروق بمساعدة Claude.'}
};
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const SHOTS = [['word','r-bilal'],['source','r-bilal'],['quiz','q-bilal'],['who','who'],['kids','kids']];
let store = null; try{ store = localStorage; store.getItem('x'); }catch(e){ store = null; }
let L = (store && store.getItem('site-lang')) || (/^ar/.test(navigator.language) ? 'ar' : 'en'), sel = 0, group = -1, full = false;
const dark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; };

/* ---- words ---- */
function text(){
  const t = T[L], h = document.documentElement; h.lang = L; h.dir = t.dir; document.title = t.me;
  document.querySelectorAll('[data-t]').forEach(e => e.textContent = t[e.dataset.t]);
  $('lang').textContent = t.other; $('lang').lang = L === 'en' ? 'ar' : 'en'; $('back').textContent = t.back; bar(); picks(); moreBtn();
}
function bar(){
  const t = T[L]; $('bar').setAttribute('aria-label', t.wall);
  $('bar').innerHTML = [-1, ...GROUPS.keys()].map(g => `<button data-g="${g}" aria-pressed="${g === group}">${g < 0 ? t.every : t.groups[g]}</button>`).join('');
}
function picks(){
  $('pick').innerHTML = T[L].pick.map((p, i) => `<button data-i="${i}" aria-pressed="${i === sel}"><b>${p[0]}</b><span><i>${p[1]}</i></span></button>`).join(''); shot();
}
function shot(){
  const th = dark() ? 'dark' : 'light', p = $('phone');
  if (p.dataset.th !== th){ p.dataset.th = th; p.innerHTML = SHOTS.map(s => `<img src="img/${s[0]}-${th}.webp" alt="" width="390" height="780" loading="lazy">`).join(''); }
  [...p.children].forEach((e, i) => e.classList.toggle('on', i === sel)); p.href = '#app/' + SHOTS[sel][1]; p.setAttribute('aria-label', T[L].open + ': ' + T[L].pick[sel][0]);
  document.querySelectorAll('#pick button').forEach((b, i) => b.setAttribute('aria-pressed', i === sel));
}

/* ---- the wall ---- */
const wall = $('wall'), ul = $('stars'), tip = $('tip');
let G = null, list = [], P = 160, links = new Map();
function layout(again){
  const w = wall.clientWidth, want = w < 600 ? 122 : w < 1000 ? 146 : 168, all = PEOPLE.map((p, i) => i).filter(i => group < 0 || PEOPLE[i][3] === group);
  let n = Math.max(3, Math.floor((w - 12) / want)); if (n % 2 === 0 && w > 600) n--;
  P = w < 600 ? (w - 8) / n : Math.min(want * 1.12, (w - 12) / n);
  const rows = w < 600 ? 6 : 4, cut = group < 0 && !full && all.length > n * (rows + 1); list = cut ? all.slice(0, n * rows) : all;
  const R = Math.ceil(list.length / n), H = Math.round(R * P + P * .5); wall.style.height = H + 'px'; $('more').hidden = group >= 0 || (!cut && !full);
  const x0 = w / 2 - (n - 1) / 2 * P, y0 = P * .75, seen = new Set();
  list.forEach((id, k) => {
    let a = links.get(id); if (!a){ const li = document.createElement('li'); a = document.createElement('a'); a.href = '#app/p-' + PEOPLE[id][0]; a.lang = 'ar'; a.textContent = PEOPLE[id][1]; a.dataset.k = id; li.append(a); links.set(id, a); }
    const s = P * .96, x = x0 + (n - 1 - k % n) * P, y = y0 + Math.floor(k / n) * P; a._x = x; a._y = y;
    Object.assign(a.style, {left:x - s / 2 + 'px', top:y - s / 2 + 'px', width:s + 'px', height:s + 'px', fontSize:P * .118 + 'px'}); seen.add(id); });
  ul.replaceChildren(...list.map(i => links.get(i).parentNode));
  if (G) G.layout({list, n, P, x0, y0, H, again}); moreBtn();
}
function moreBtn(){ $('all').textContent = full ? T[L].less : T[L].all(PEOPLE.length); }
const hover = a => { const id = a ? +a.dataset.k : -1; if (G) G.hover(id); if (a && PEOPLE[id][2]){ tip.textContent = PEOPLE[id][2]; const w = wall.clientWidth, half = tip.offsetWidth / 2 + 8; tip.style.left = Math.max(half, Math.min(w - half, a._x)) + 'px'; tip.style.top = a._y + P * .47 + 'px'; tip.classList.add('on'); } else tip.classList.remove('on'); };
ul.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') hover(e.target.closest('a')); });
ul.addEventListener('pointerleave', () => hover(null));
ul.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) hover(e.target); }); ul.addEventListener('focusout', () => hover(null));

/* ---- the app inside the site ---- */
let at = null, from = null;
function route(){
  const m = /^#app\/([\w-]+)/.exec(location.hash); if (!m) return shut();
  const f = $('hold').querySelector('iframe'); if (f && !$('app').hidden){ return; }
  const box = $('app'); from = document.activeElement; box.style.setProperty('--x', (at ? at.x : innerWidth / 2) + 'px'); box.style.setProperty('--y', (at ? at.y : innerHeight / 2) + 'px');
  $('hold').innerHTML = '<p></p>'; $('hold').firstChild.textContent = T[L].wait;
  const i = document.createElement('iframe'); i.title = 'صحابة'; i.src = 'companions/index.html#' + m[1]; i.allow = 'clipboard-write'; i.onload = () => { theme(i); const p = $('hold').querySelector('p'); if (p) p.remove(); }; $('hold').append(i);
  box.hidden = false; box.classList.add('in'); document.body.classList.add('locked'); $('site').inert = true; $('back').focus({preventScroll:true}); if (G) G.pause(true);
}
function theme(i){ try{ const t = document.documentElement.dataset.theme, r = i.contentDocument.documentElement; if (t) r.dataset.theme = t; else delete r.dataset.theme; }catch(e){} }
function shut(){ const b = $('app'); if (b.hidden) return; b.hidden = true; b.classList.remove('in'); $('hold').replaceChildren(); document.body.classList.remove('locked'); $('site').inert = false; if (from && from.isConnected) from.focus({preventScroll:true}); if (G) G.pause(false); at = null; }
$('back').onclick = () => { try{ history.pushState(null, '', location.pathname + location.search); }catch(e){} shut(); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('app').hidden) $('back').click(); });
addEventListener('hashchange', route); addEventListener('popstate', route);
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#app/"]'); if (a){ at = e.clientX || e.clientY ? {x:e.clientX, y:e.clientY} : null; if (location.hash === a.getAttribute('href')){ e.preventDefault(); route(); } return; }
  if (e.target.closest('.me')){ e.preventDefault(); scrollTo(0, 0); return; }
  const g = e.target.closest('[data-g]'); if (g){ group = +g.dataset.g; bar(); $('bar').querySelector(`[data-g="${group}"]`).focus({preventScroll:true}); layout(true); return; }
  const p = e.target.closest('[data-i]'); if (p){ sel = +p.dataset.i; shot(); }
});
$('all').onclick = () => { full = !full; layout(false); if (!full) $('bar').scrollIntoView({block:'start'}); };
$('lang').onclick = () => { L = L === 'en' ? 'ar' : 'en'; if (store) try{ store.setItem('site-lang', L); }catch(e){} text(); };

text(); layout(false); route();
const look = () => { shot(); if (G) G.theme(dark()); const i = $('hold').querySelector('iframe'); if (i) theme(i); };
new MutationObserver(look).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', look);
let rw = wall.clientWidth; new ResizeObserver(() => { if (wall.clientWidth !== rw){ rw = wall.clientWidth; layout(false); } }).observe(wall);
try{ await Promise.all([document.fonts.load('700 40px Amiri', 'ابن'), document.fonts.ready]); }catch(e){}
G = makeWall($('gl'), wall, PEOPLE.map(p => p[1]), dark());
if (G){ layout(true); if (!$('app').hidden) G.pause(true); window.__wall = G; } else document.body.classList.add('nogl');
