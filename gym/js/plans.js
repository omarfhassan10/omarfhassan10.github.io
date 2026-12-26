// Ready plans. Each day is a list of [exercise, sets, low reps, high reps, 1 if it is paired with the next one].
export const PLANS = [
  { id: 'p2', name: 'Two days, full gym', where: 'Gym', days: 2, note: 'The whole body twice a week. Good when school is busy.', plan: [
    { name: 'Day A', ex: [['back-squat', 3, 5, 8], ['bench-press', 3, 5, 8], ['seated-cable-row', 3, 8, 12], ['romanian-deadlift', 2, 6, 10], ['lateral-raise', 2, 10, 15, 1], ['plank', 2, 20, 60]] },
    { name: 'Day B', ex: [['deadlift', 3, 3, 6], ['overhead-press', 3, 5, 8], ['lat-pulldown', 3, 8, 12], ['split-squat', 2, 8, 12], ['dumbbell-curl', 2, 8, 12, 1], ['triceps-pushdown', 2, 10, 15]] }] },
  { id: 'p3', name: 'Three days, full body', where: 'Gym', days: 3, note: 'Three different days with one rest day between them. A good first plan.', plan: [
    { name: 'Squat day', ex: [['back-squat', 3, 5, 8], ['bench-press', 3, 5, 8], ['barbell-row', 3, 6, 10], ['seated-leg-curl', 2, 10, 15], ['plank', 3, 20, 60]] },
    { name: 'Hinge day', ex: [['deadlift', 3, 3, 6], ['overhead-press', 3, 5, 8], ['lat-pulldown', 3, 8, 12], ['bulgarian-split-squat', 2, 8, 12], ['face-pull', 2, 12, 20, 1], ['dumbbell-curl', 2, 8, 12]] },
    { name: 'Press day', ex: [['front-squat', 3, 5, 8], ['dumbbell-bench-press', 3, 8, 12], ['seated-cable-row', 3, 8, 12], ['hip-thrust', 3, 6, 12], ['lateral-raise', 2, 10, 15, 1], ['triceps-pushdown', 2, 10, 15]] }] },
  { id: 'p4', name: 'Four days, upper and lower', where: 'Gym', days: 4, note: 'Upper body and lower body take turns. For when three days feel easy to recover from.', plan: [
    { name: 'Upper 1', ex: [['bench-press', 4, 5, 8], ['barbell-row', 4, 6, 10], ['overhead-press', 3, 6, 10], ['lat-pulldown', 3, 8, 12], ['dumbbell-curl', 2, 8, 12, 1], ['triceps-pushdown', 2, 10, 15]] },
    { name: 'Lower 1', ex: [['back-squat', 4, 5, 8], ['romanian-deadlift', 3, 6, 10], ['leg-press', 2, 8, 12], ['standing-calf-raise', 3, 10, 15], ['cable-crunch', 3, 10, 15]] },
    { name: 'Upper 2', ex: [['pull-up', 4, 4, 10], ['incline-dumbbell-press', 3, 8, 12], ['one-arm-row', 3, 8, 12], ['lateral-raise', 3, 10, 15, 1], ['face-pull', 3, 12, 20], ['hammer-curl', 2, 8, 12]] },
    { name: 'Lower 2', ex: [['deadlift', 3, 3, 6], ['bulgarian-split-squat', 3, 8, 12], ['seated-leg-curl', 3, 10, 15], ['leg-extension', 2, 10, 15], ['hanging-knee-raise', 3, 8, 15]] }] },
  { id: 'h3', name: 'Home, two dumbbells', where: 'Home', days: 3, note: 'All you need is a pair of dumbbells and some floor.', plan: [
    { name: 'Home A', ex: [['goblet-squat', 3, 8, 12], ['push-up', 3, 8, 20], ['dumbbell-romanian-deadlift', 3, 8, 12], ['hammer-curl', 2, 8, 12, 1], ['lateral-raise', 2, 10, 15], ['dead-bug', 2, 6, 12]] },
    { name: 'Home B', ex: [['reverse-lunge', 3, 8, 12], ['rear-delt-fly', 3, 10, 15], ['glute-bridge', 3, 10, 20], ['overhead-triceps-extension', 2, 10, 15, 1], ['dumbbell-curl', 2, 8, 12], ['plank', 3, 20, 60]] },
    { name: 'Home C', ex: [['split-squat', 3, 8, 12], ['push-up', 3, 8, 20], ['dumbbell-romanian-deadlift', 3, 8, 12], ['front-raise', 2, 10, 15, 1], ['rear-delt-fly', 2, 10, 15], ['side-plank', 2, 15, 45]] }] },
  { id: 'n2', name: 'Home, no equipment', where: 'Home', days: 2, note: 'Only your body. Go slower to make it harder.', plan: [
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
