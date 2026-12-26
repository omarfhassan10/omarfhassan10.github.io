// The playful parts: what the total weight compares to, levels from his own start, and the picture of a workout.
import { EX, NAMES } from './catalog.js';
import * as C from './coach.js';
// ordinary weights of real things in kg, rounded. They are typical values, not records.
const THINGS = [[4, 'a house cat', 'house cats'], [15, 'a car tyre', 'car tyres'], [25, 'a big suitcase', 'big suitcases'], [75, 'a washing machine', 'washing machines'], [190, 'a motorbike', 'motorbikes'], [500, 'a grand piano', 'grand pianos'], [900, 'a big bull', 'big bulls'], [1400, 'a car', 'cars'], [5500, 'an elephant', 'elephants'], [12000, 'a city bus', 'city buses'], [40000, 'a loaded truck', 'loaded trucks'], [78000, 'a passenger jet, loaded', 'passenger jets, loaded'], [130000, 'a blue whale', 'blue whales'], [400000, 'a train of eight cars', 'trains of eight cars'], [10000000, 'the Eiffel Tower', 'Eiffel Towers']];
export function like(kg) { // the biggest thing that fits at least once
  if (!(kg >= 4)) return ''; let t = THINGS[0]; for (const x of THINGS) if (kg >= x[0] * .95) t = x; const n = kg / t[0], k = Math.round(n * 2) / 2;
  return n < 1.25 ? `about as heavy as ${t[1]}` : `about as heavy as ${k >= 10 ? Math.round(n) : Number.isInteger(k) ? k : String(k).replace('.5', ' and a half').replace(/^0 and /, '')} ${t[2]}`;
}
export const inKg = (v, unit) => unit === 'lb' ? v / 2.20462 : v;
export const allTime = sessions => Object.values(sessions).filter(s => !s.x).reduce((a, s) => a + C.volume(s), 0);
// workouts since Monday
export function monday(t = Date.now()) { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }
export const thisWeek = sessions => new Set(Object.values(sessions).filter(s => !s.x && s.t0 >= monday() && s.ex.some(e => !e.x && C.work(e).length)).map(s => C.dayKey(s.t0))).size;
export const total = sessions => Object.values(sessions).filter(s => !s.x && s.t1 && s.ex.some(e => !e.x && C.work(e).length)).length;
// big muscles that had at least two days without main work, the longest wait first. Only for someone who has trained in the last three weeks.
export function rested(sessions, now = Date.now()) {
  const last = {}; let any = 0; for (const s of Object.values(sessions)) if (!s.x) for (const e of s.ex) if (!e.x && EX[e.id] && C.trains(EX[e.id]) && C.work(e).length) { any = Math.max(any, s.t0); for (const [g, w] of Object.entries(EX[e.id].work)) if (w >= .75) last[g] = Math.max(last[g] || 0, s.t0); }
  if (now - any > 21 * C.DAY) return []; return ['chest', 'lats', 'sdelt', 'biceps', 'triceps', 'quads', 'hams', 'glutes'].filter(g => last[g] && now - last[g] > 2 * C.DAY).sort((a, b) => last[a] - last[b]);
}
// level of one lift: every 5% above the first day is one level. Only ever compared with his own start.
export function level(sessions, id) {
  const e = EX[id]; if (!e || e.cardio || e.quiet || e.assist || e.dist) return null; const H = C.history(sessions, id); if (H.length < 2) return null;
  const val = h => e.time ? Math.max(...h.sets.map(s => s.r)) : C.best(h.sets) || (C.topWeight(h.sets) ? 0 : Math.max(...h.sets.map(s => s.r))); const kind = h => e.time ? 't' : C.best(h.sets) ? 'w' : C.topWeight(h.sets) ? '' : 'r', L = H.slice().reverse(), a = L.find(h => val(h) > 0); if (!a) return null;
  const k = kind(a), v0 = val(a), v = Math.max(...L.filter(h => kind(h) === k).map(val)), up = Math.max(0, v / v0 - 1), n = 1 + Math.floor(up / .05 + 1e-6), next = v0 * (1 + n * .05); return { n, up: Math.round(up * 100), into: (up - (n - 1) * .05) / .05, next, k };
}
export const levelLine = (l, unit) => !l ? '' : `${l.up ? `${l.up}% stronger than your first time.` : 'This is your start.'} Next level at ${l.k === 'r' ? Math.ceil(l.next) + ' reps' : l.k === 't' ? Math.ceil(l.next) + ' seconds' : C.fmt(Math.ceil(l.next * 2) / 2) + ' ' + unit + ' estimated max'}.`;
// a picture of the workout, made on this device
export async function card({ name, date, lines, body, foot }) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); try { await document.fonts.load('800 60px Archivo'); } catch { }
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); if (body) { const k = Math.min(620 / body.width * 1, 1010 / body.height), w = body.width * k, h = body.height * k; g.drawImage(body, W - w - 10, 250 + (1010 - h) / 2, w, h); }
  const T = (s, x, y, f, col = '#15171a') => { g.font = f + ' Archivo, sans-serif'; g.fillStyle = col; g.fillText(s, x, y); }; let fs = 84; g.font = `800 ${fs}px Archivo`; while (g.measureText(name).width > W - 140 && fs > 40) g.font = `800 ${fs -= 4}px Archivo`;
  T(name, 70, 150, `800 ${fs}px`); T(date, 72, 208, '500 34px', '#565b63'); let y = 380; for (const [big, small] of lines) { T(big, 70, y, '800 92px', y === 380 ? '#d9271c' : '#15171a'); T(small, 72, y + 48, '500 34px', '#565b63'); y += 190; }
  if (foot) { g.font = '600 34px Archivo'; const words = foot.split(' '); let l = '', yy = H - 100, L = []; for (const w of words) { if (g.measureText(l + w).width > W - 150) { L.push(l); l = ''; } l += w + ' '; } L.push(l); yy -= (L.length - 1) * 44; for (const q of L) { T(q.trim(), 70, yy, '600 34px'); yy += 44; } }
  T('Chalkline', 70, H - 40, '700 26px', '#8a9099'); return new Promise(ok => c.toBlob(ok, 'image/png'));
}
