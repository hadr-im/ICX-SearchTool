import { OPENINGS } from './content.js'

// What a visitor can still apply for (Selim, 19 December 2026): slots are left, and it has not started yet. The sheet keeps the other rows,
// because what the committee typed into them would be lost, and a place can become free again.
const today = () => new Date().toLocaleDateString('sv') // 2026-12-19, as in the sheet
export const openNow = (id) => { const day = today(); return OPENINGS[id].filter((o) => o.available > 0 && o.start > day) }

// How many slots are free, for the cover
export const slots = (id) => openNow(id).reduce((n, o) => n + o.available, 0)

// The salary filter goes from the lowest to the highest salary there is. Null when there is nothing to choose
export function wages(rows) {
  const all = rows.map((o) => o.salary).filter((v) => v > 0), min = Math.min(...all), max = Math.max(...all)
  return min < max ? { min, max, step: [50, 10, 5].find((s) => (max - min) % s === 0) || 1 } : null
}
