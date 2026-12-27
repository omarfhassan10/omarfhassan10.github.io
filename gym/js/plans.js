// Ready plans. Each day is a list of [exercise, sets, low reps, high reps, 1 if it is paired with the next one].
// The five plans with "old" were changed in update 2 (every big muscle at least 4 counted sets a week, training.json plan-sets). Whoever uses one keeps it; the list offers the new ones: offered(PLANS, plan in use).
export const offered = (L, using) => { const u = L.find(p => p.id === using && p.old); return L.filter(p => !p.old || p === u).map(p => u && p !== u && p.name === u.name ? { ...p, name: p.name + ' (new)' } : p); };
// new, under 6 months or not known: the main lifts with 8 to 12 reps (training.json plan-reps), and an easier exercise for the same muscles in place of the ones marked hard (catalog.js).
// Gives a copy to save as an own plan, or null when nothing changes. swaps = how many exercises were changed
export const SOFT = { 'back-squat': ['goblet-squat', 'leg-press'], 'front-squat': ['goblet-squat', 'leg-press'], deadlift: ['dumbbell-romanian-deadlift', 'hip-thrust'], 'barbell-row': ['seated-cable-row', 'one-arm-row'], 'overhead-press': ['seated-dumbbell-press', 'machine-shoulder-press'], 'bulgarian-split-squat': ['split-squat', 'reverse-lunge'], 'pike-push-up': ['incline-push-up', 'knee-push-up'] };
export function gentle(p, level, EX) {
  if (level === 'middle' || level === 'long') return null; let k = 0, swaps = 0; /* nobody has said it: the careful one */
  const plan = p.plan.map(d => { const here = new Set(d.ex.map(x => x[0])); return { name: d.name, ex: d.ex.map(([id, n, lo, hi, ss]) => {
    const to = EX[id]?.hard && (SOFT[id] || []).find(i => EX[i] && !here.has(i)); if (to) { swaps++; here.add(to); const r = EX[to].kind === 'body' ? EX[to].reps : [8, 12]; return [to, n, r[0], r[1], ss || 0]; }
    const e = EX[id], low = lo < 8 && e && !e.time && e.kind !== 'body'; if (low) k++; return [id, n, low ? 8 : lo, low ? 12 : hi, ss || 0]; }) }; });
  return k || swaps ? { name: p.name, plan, swaps } : null;
}
export const PLANS = [
  { id: 'p2b', name: 'Two days, full gym', where: 'Gym', days: 2, note: 'The whole body twice a week.', plan: [
    { name: 'Day A', ex: [['back-squat', 3, 5, 8], ['bench-press', 3, 5, 8], ['seated-cable-row', 3, 8, 12], ['romanian-deadlift', 2, 6, 10], ['lateral-raise', 2, 10, 15, 1], ['standing-calf-raise', 2, 10, 15], ['cable-crunch', 2, 10, 15]] },
    { name: 'Day B', ex: [['deadlift', 2, 3, 6], ['overhead-press', 3, 5, 8], ['lat-pulldown', 3, 8, 12], ['split-squat', 2, 8, 12], ['cable-fly', 2, 10, 15, 1], ['standing-calf-raise', 2, 10, 15], ['face-pull', 2, 12, 20, 1], ['cable-crunch', 2, 10, 15], ['dumbbell-curl', 2, 8, 12, 1], ['triceps-pushdown', 2, 10, 15]] }] },
  { id: 'p3b', name: 'Three days, full body', where: 'Gym', days: 3, note: 'Three different days with a rest day between them.', plan: [
    { name: 'Squat day', ex: [['back-squat', 3, 5, 8], ['bench-press', 3, 5, 8], ['barbell-row', 3, 6, 10], ['seated-leg-curl', 2, 10, 15, 1], ['standing-calf-raise', 2, 10, 15], ['plank', 3, 20, 60]] },
    { name: 'Hinge day', ex: [['deadlift', 3, 3, 6], ['overhead-press', 3, 5, 8], ['lat-pulldown', 3, 8, 12], ['bulgarian-split-squat', 2, 8, 12], ['face-pull', 2, 12, 20, 1], ['dumbbell-curl', 2, 8, 12]] },
    { name: 'Press day', ex: [['front-squat', 3, 5, 8], ['dumbbell-bench-press', 3, 8, 12], ['seated-cable-row', 3, 8, 12], ['lateral-raise', 2, 10, 15, 1], ['triceps-pushdown', 2, 10, 15], ['standing-calf-raise', 2, 10, 15, 1], ['cable-crunch', 2, 10, 15]] }] },
  { id: 'h3b', name: 'Home, two dumbbells', where: 'Home', days: 3, note: 'All you need is a pair of dumbbells and some floor.', plan: [
    { name: 'Home A', ex: [['goblet-squat', 3, 8, 12], ['push-up', 3, 8, 20], ['two-arm-dumbbell-row', 3, 8, 12], ['hammer-curl', 2, 8, 12, 1], ['lateral-raise', 2, 10, 15], ['dead-bug', 2, 6, 12]] },
    { name: 'Home B', ex: [['reverse-lunge', 3, 8, 12], ['two-arm-dumbbell-row', 3, 8, 12], ['standing-dumbbell-press', 2, 8, 12], ['overhead-triceps-extension', 2, 10, 15, 1], ['bodyweight-calf-raise', 2, 10, 20], ['plank', 2, 20, 60]] },
    { name: 'Home C', ex: [['dumbbell-romanian-deadlift', 3, 8, 12], ['push-up', 3, 8, 20], ['rear-delt-fly', 3, 10, 15], ['lateral-raise', 2, 10, 15, 1], ['bodyweight-calf-raise', 2, 10, 20], ['side-plank', 2, 15, 45]] }] },
  { id: 'n2b', name: 'Home, no equipment', where: 'Home', days: 2, note: 'Only your body as weight. Lats, biceps and side shoulders need a bar, bands or dumbbells.', plan: [
    { name: 'Floor A', ex: [['bodyweight-squat', 3, 10, 20], ['push-up', 3, 8, 20], ['sliding-leg-curl', 2, 8, 15], ['ytw-raise', 2, 8, 15, 1], ['bodyweight-calf-raise', 2, 10, 20], ['plank', 2, 20, 60]] },
    { name: 'Floor B', ex: [['bodyweight-lunge', 3, 8, 15], ['push-up', 3, 8, 20], ['sliding-leg-curl', 2, 8, 15], ['pike-push-up', 2, 5, 12], ['ytw-raise', 2, 8, 15, 1], ['bodyweight-calf-raise', 2, 10, 20], ['crunch', 3, 10, 20]] }] },
  { id: 'p2', old: 1, name: 'Two days, full gym', where: 'Gym', days: 2, note: 'The whole body twice a week.', plan: [
    { name: 'Day A', ex: [['back-squat', 3, 5, 8], ['bench-press', 3, 5, 8], ['seated-cable-row', 3, 8, 12], ['romanian-deadlift', 2, 6, 10], ['lateral-raise', 2, 10, 15, 1], ['plank', 2, 20, 60]] },
    { name: 'Day B', ex: [['deadlift', 3, 3, 6], ['overhead-press', 3, 5, 8], ['lat-pulldown', 3, 8, 12], ['split-squat', 2, 8, 12], ['dumbbell-curl', 2, 8, 12, 1], ['triceps-pushdown', 2, 10, 15]] }] },
  { id: 'p3', old: 1, name: 'Three days, full body', where: 'Gym', days: 3, note: 'Three different days with a rest day between them.', plan: [
    { name: 'Squat day', ex: [['back-squat', 3, 5, 8], ['bench-press', 3, 5, 8], ['barbell-row', 3, 6, 10], ['seated-leg-curl', 2, 10, 15], ['plank', 3, 20, 60]] },
    { name: 'Hinge day', ex: [['deadlift', 3, 3, 6], ['overhead-press', 3, 5, 8], ['lat-pulldown', 3, 8, 12], ['bulgarian-split-squat', 2, 8, 12], ['face-pull', 2, 12, 20, 1], ['dumbbell-curl', 2, 8, 12]] },
    { name: 'Press day', ex: [['front-squat', 3, 5, 8], ['dumbbell-bench-press', 3, 8, 12], ['seated-cable-row', 3, 8, 12], ['hip-thrust', 3, 6, 12], ['lateral-raise', 2, 10, 15, 1], ['triceps-pushdown', 2, 10, 15]] }] },
  { id: 'p4', name: 'Four days, upper and lower', where: 'Gym', days: 4, note: 'Upper body and lower body take turns.', plan: [
    { name: 'Upper 1', ex: [['bench-press', 4, 5, 8], ['barbell-row', 4, 6, 10], ['overhead-press', 3, 6, 10], ['lat-pulldown', 3, 8, 12], ['dumbbell-curl', 2, 8, 12, 1], ['triceps-pushdown', 2, 10, 15]] },
    { name: 'Lower 1', ex: [['back-squat', 4, 5, 8], ['romanian-deadlift', 3, 6, 10], ['leg-press', 2, 8, 12], ['standing-calf-raise', 3, 10, 15], ['cable-crunch', 3, 10, 15]] },
    { name: 'Upper 2', ex: [['pull-up', 4, 4, 10], ['incline-dumbbell-press', 3, 8, 12], ['one-arm-row', 3, 8, 12], ['lateral-raise', 3, 10, 15, 1], ['face-pull', 3, 12, 20], ['hammer-curl', 2, 8, 12]] },
    { name: 'Lower 2', ex: [['deadlift', 3, 3, 6], ['bulgarian-split-squat', 3, 8, 12], ['seated-leg-curl', 3, 10, 15], ['leg-extension', 2, 10, 15], ['hanging-knee-raise', 3, 8, 15]] }] },
  { id: 'h3', old: 1, name: 'Home, two dumbbells', where: 'Home', days: 3, note: 'All you need is a pair of dumbbells and some floor.', plan: [
    { name: 'Home A', ex: [['goblet-squat', 3, 8, 12], ['push-up', 3, 8, 20], ['dumbbell-romanian-deadlift', 3, 8, 12], ['hammer-curl', 2, 8, 12, 1], ['lateral-raise', 2, 10, 15], ['dead-bug', 2, 6, 12]] },
    { name: 'Home B', ex: [['reverse-lunge', 3, 8, 12], ['rear-delt-fly', 3, 10, 15], ['glute-bridge', 3, 10, 20], ['overhead-triceps-extension', 2, 10, 15, 1], ['dumbbell-curl', 2, 8, 12], ['plank', 3, 20, 60]] },
    { name: 'Home C', ex: [['split-squat', 3, 8, 12], ['push-up', 3, 8, 20], ['dumbbell-romanian-deadlift', 3, 8, 12], ['front-raise', 2, 10, 15, 1], ['rear-delt-fly', 2, 10, 15], ['side-plank', 2, 15, 45]] }] },
  { id: 'n2', old: 1, name: 'Home, no equipment', where: 'Home', days: 2, note: 'Only your body as weight.', plan: [
    { name: 'Floor A', ex: [['bodyweight-squat', 3, 10, 20], ['push-up', 3, 8, 20], ['glute-bridge', 3, 10, 20], ['bird-dog', 2, 6, 12], ['plank', 3, 20, 60]] },
    { name: 'Floor B', ex: [['bodyweight-squat', 3, 10, 20], ['push-up', 3, 8, 20], ['crunch', 3, 10, 20], ['dead-bug', 3, 6, 12], ['side-plank', 2, 15, 45]] }] },
];
// Ready circuits: seconds of work, seconds of rest, rounds, seconds between rounds, exercises. Each exercise has its own moving picture.
export const CIRCUITS = [
  { id: 'c-first', name: 'First circuit', note: 'No equipment, short, with as much rest as work.', work: 30, rest: 30, rounds: 2, gap: 60, ex: ['bodyweight-squat', 'knee-push-up', 'glute-bridge', 'dead-bug'] },
  { id: 'c-body', name: 'Whole body, no equipment', note: 'Only some floor. Legs, push and core take turns.', work: 40, rest: 20, rounds: 3, gap: 60, ex: ['bodyweight-squat', 'push-up', 'glute-bridge', 'mountain-climber', 'bodyweight-reverse-lunge', 'plank'] },
  { id: 'c-dumbbell', name: 'Whole body, two dumbbells', note: 'Take a pair you can lift about 15 times.', work: 40, rest: 20, rounds: 3, gap: 90, ex: ['goblet-squat', 'two-arm-dumbbell-row', 'standing-dumbbell-press', 'dumbbell-romanian-deadlift', 'dumbbell-curl', 'reverse-lunge'] },
  { id: 'c-core', name: 'Core', note: 'Front, sides and deep holds. Good at the end of a workout.', work: 30, rest: 15, rounds: 3, gap: 45, ex: ['plank', 'bicycle-crunch', 'side-plank', 'reverse-crunch', 'hollow-hold'] },
  { id: 'c-legs', name: 'Legs, no equipment', note: 'Slow and deep is harder than fast.', work: 40, rest: 20, rounds: 3, gap: 60, ex: ['bodyweight-squat', 'single-leg-glute-bridge', 'bodyweight-lunge', 'bodyweight-calf-raise', 'wall-sit'] },
];
