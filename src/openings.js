// The open opportunities. They come from the sheets of the committee through a read-only link (scripts/sheets/web.gs, `SHEETS` in content.js):
// asked for once when the site opens, and kept in the browser, so the next visit has them at once and a slow or broken link is not noticed.
// Without a link the site shows the sample rows of content.js.
import { useSyncExternalStore } from 'react'
import { CURRENCY, OPENINGS, SHEETS } from './content.js'

const ID = { GV: 'global-volunteer', GTa: 'global-talent', GTe: 'global-teacher' }, KEY = 'icx-openings', OLD = 6e5 // after ten minutes they are asked for again
const stored = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch { return {} } }

// A row of the sheet, as the cards need it. A fee is a number or a text like "102€"
const number = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return n > 0 ? n : null }
const row = (r) => {
  const salary = number(r.salary), title = String(r.title)
  return {
    ...r, project: title.charAt(0).toUpperCase() + title.slice(1), link: `https://aiesec.org/opportunity/${ID[r.product]}/${r.id}`, available: number(r.available) || 0,
    fee: r.product === 'GV' ? number(r.fee) : null, discount: number(r.discount), salary, unit: salary ? r.unit : '',
  }
}

const kept = SHEETS.length ? stored() : {} // the last answer of every link
let state = SHEETS.length ? null : { by: OPENINGS }, asked = 0, busy = false
const listeners = new Set()
function tell(failed) {
  const by = {}
  for (const url of SHEETS) if (kept[url]) {
    for (const p of kept[url].products) by[ID[p]] ??= []
    for (const r of kept[url].rows) by[ID[r.product]]?.push(row(r))
  }
  state = { by, failed }
  listeners.forEach((f) => f())
}
async function ask(url, tries = 2) {
  const gives = new AbortController(), t = setTimeout(() => gives.abort(), 25000)
  try {
    const answer = await (await fetch(url, { signal: gives.signal, priority: 'low' })).json()
    if (!Array.isArray(answer.rows) || !Array.isArray(answer.products)) throw new Error(answer.error || 'not the opportunities')
    kept[url] = { products: answer.products, rows: answer.rows }
  } catch (e) {
    if (tries > 1) { await new Promise((r) => setTimeout(r, 1500)); return ask(url, tries - 1) }
    console.warn('The opportunities did not come:', e.message)
    return false
  } finally { clearTimeout(t) }
  return true
}
export async function load() {
  if (!SHEETS.length || busy) return
  busy = true
  if (state?.failed) tell(false)
  const came = await Promise.all(SHEETS.map((url) => ask(url)))
  busy = false
  if (came.some(Boolean)) { asked = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(SHEETS.filter((u) => kept[u]).map((u) => [u, kept[u]])))) } catch { /* private window: kept for this visit only */ } }
  tell(came.includes(false))
}
if (SHEETS.length) {
  tell(false)
  load()
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - asked > OLD) load() })
}

// What a visitor can still apply for (Selim, 19 December 2026): slots are left, and it has not started yet. The sheet keeps the other rows,
// because what the committee typed into them would be lost, and a place can become free again. Null: not there yet.
const today = () => new Date().toLocaleDateString('sv') // 2026-12-19, as in the sheet
export const openNow = (id) => { const day = today(); return state.by[id]?.filter((o) => o.available > 0 && o.start > day) ?? null }

// For a component: the rows of a programme, again when new ones come. failed: they did not come
const listen = (f) => { listeners.add(f); return () => listeners.delete(f) }
export function useOpenings() { return useSyncExternalStore(listen, () => state) }

// How many slots are free, for the cover. Null while nobody knows
export const slots = (id) => openNow(id)?.reduce((n, o) => n + o.available, 0) ?? null

// The salary filter goes from the lowest to the highest salary there is. Null when there is nothing to choose
export const inRange = (o) => o.salary > 0 && (!o.unit || o.unit.startsWith(CURRENCY)) // it compares dinars with dinars
export function wages(rows) {
  const all = rows.filter(inRange).map((o) => o.salary), min = Math.min(...all), max = Math.max(...all)
  return min < max ? { min, max, step: [50, 10, 5].find((s) => (max - min) % s === 0) || 1 } : null
}
