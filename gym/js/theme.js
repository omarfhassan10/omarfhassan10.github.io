// Light, dark or like the phone. Kept on this device only. The first lines of index.html already set it before anything is drawn.
const KEY = 'chalkline.theme', q = matchMedia('(prefers-color-scheme: dark)'), subs = [];
export const want = () => { try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'auto'; } catch { return 'auto'; } };
export const dark = () => { const w = want(); return w === 'dark' || (w === 'auto' && q.matches); };
// the bar of the browser or phone has the colour of the top of the screen: the page, or the grey panel on an exercise
let panel = false; export const top = v => { if (panel === v) return; panel = v; tint(); };
const tint = () => document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark() ? (panel ? '#16191d' : '#101215') : panel ? '#f4f5f7' : '#ffffff');
export function apply() { const d = dark(), h = document.documentElement; h.dataset.theme = d ? 'dark' : 'light'; tint(); subs.forEach(f => f(d)); }
export const set = v => { try { v === 'auto' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, v); } catch { } apply(); };
export const on = f => subs.push(f);
q.addEventListener?.('change', () => { if (want() === 'auto') apply(); });
