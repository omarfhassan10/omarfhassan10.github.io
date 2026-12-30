// how long a workout really was. More than 90 minutes after the last set: nobody pressed the button at the end, so they count as 3 minutes. One that stayed open for more than 4 hours: every gap of more than 90 minutes counts as 3
// (Before the last set such a gap in a shorter workout is left as it is: some people type all sets in at the end.)
export const LONG = 54e5, SHORT = 18e4;
export const lasted = s => {
  const z = s.t1 || Date.now(), T = [s.t0, ...s.ex.flatMap(e => e.sets.filter(q => !q.x).map(q => q.t)).filter(t => t > s.t0 && t < z).sort((a, b) => a - b), z], open = z - s.t0 > 4 * 36e5; let n = 0;
  for (let i = 1; i < T.length; i++) { const g = T[i] - T[i - 1], end = i === T.length - 1 && i > 1 && s.t1; n += g > LONG && (open || end) ? SHORT : g; } return Math.max(0, n);
};
