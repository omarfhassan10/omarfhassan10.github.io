// Plate sizes and the plate calculator. No 3D here, so the log works without it. [weight, radius, thickness, stripe colour]
export const PLATES = { kg: [[25, .225, .054, '#b3261a'], [20, .225, .046, '#2357a6'], [15, .225, .038, '#d8a713'], [10, .225, .030, '#2f7d43'], [5, .115, .0265, '#c9c7c0'], [2.5, .097, .019, '#b3261a'], [1.25, .08, .015, '#c9c7c0'], [.5, .067, .012, '#c9c7c0']], lb: [[45, .225, .048, '#2357a6'], [35, .225, .040, '#d8a713'], [25, .225, .032, '#2f7d43'], [10, .115, .0265, '#c9c7c0'], [5, .097, .019, '#b3261a'], [2.5, .08, .015, '#c9c7c0'], [1.25, .067, .012, '#c9c7c0']] };
// the smallest ones are rare: they only count when somebody chose them in the settings
export const SMALL = { kg: .5, lb: 1.25 }, USUAL = u => PLATES[u].map(p => p[0]).filter(k => k !== SMALL[u]);
// plates for one side, biggest first
export function split(total, bar, unit = 'kg', have) { let r = (total - bar) / 2, list = []; if (r < 0) return { list, rest: 0 }; for (const [kg] of PLATES[unit]) { if (have ? !have.includes(kg) : kg === SMALL[unit]) continue; while (r >= kg - 1e-6 && list.length < 12) { list.push(kg); r -= kg; } } return { list, rest: Math.round(r * 1000) / 1000 }; }

// [25, 25, 10] becomes [[25, 2], [10, 1]]
export const plateGroups = list => list.reduce((a, k) => { const l = a[a.length - 1]; if (l && l[0] === k) l[1]++; else a.push([k, 1]); return a; }, []);
