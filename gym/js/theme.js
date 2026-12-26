// Light, dark or like the phone. Kept on this device only. The first lines of index.html already set it before anything is drawn.
const KEY = 'chalkline.theme', q = matchMedia('(prefers-color-scheme: dark)'), subs = [];
export const want = () => { try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : 'auto'; } catch { return 'auto'; } };
export const dark = () => { const w = want(); return w === 'dark' || (w === 'auto' && q.matches); };
export function apply() { const d = dark(), h = document.documentElement; h.dataset.theme = d ? 'dark' : 'light'; document.querySelector('meta[name=theme-color]')?.setAttribute('content', d ? '#16191d' : '#ffffff'); subs.forEach(f => f(d)); }
export const set = v => { try { v === 'auto' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, v); } catch { } apply(); };
export const on = f => subs.push(f);
q.addEventListener?.('change', () => { if (want() === 'auto') apply(); });
