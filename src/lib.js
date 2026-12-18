import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true })
export { gsap, ScrollTrigger }
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
// leap: set by the film on the page, so it shows the place of a jump at once instead of running through every stop on the way
// door: where the page stands at the top of a section that lies over the end of a film. tug(k): pulls at that section, k from 0 to 1
// next: shows the programmes over the end of the film, as far as the film is (see Opportunities)
export const scroll = { lenis: null, guard: null, leap: null, next: null, door: null, tug: null }
// Browsers drop a tab in the background to save memory, and load the page again when the visitor returns. Then it goes on
// where they were, without the intro. back.to is that place, or null on a fresh visit: App goes there once and clears it.
// spot: the place on the trail and the photo of the hero, kept by StageSection. On a phone scrollY alone is not exact, as the address bar comes and goes.
const KEY = 'icx-place', PLACES = 'icx-places', RETURN = 8000
const stored = (k) => { try { return JSON.parse(sessionStorage.getItem(k)) } catch { return null } }
const old = stored(KEY)
export const spot = { p: 0, place: 0 }
// Back and Forward. The home page and the programme pages are one document, told apart by their hash, so the browser does not know
// where a visitor was on each of them. Every entry of the history gets a name in history.state, and the place a visitor leaves on it
// is kept under that name: by App when the hash changes, while the old page is still on the screen (`turn`), and when the tab is
// hidden or left. Coming back to an entry, back.to is its place. A browser that loads the page again for Back finds it there too.
const places = stored(PLACES) || {}
const name = () => { let n = history.state?.icx; if (!n) { n = `e${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`; history.replaceState({ ...history.state, icx: n }, '') } return n }
let entry = name()
const note = (y = scrollY) => {
  delete places[entry]
  places[entry] = { y, ...spot }
  const all = Object.keys(places)
  all.slice(0, -40).forEach((k) => delete places[k])
  try { sessionStorage.setItem(PLACES, JSON.stringify(places)) } catch { /* private window: kept for this visit only */ }
}
const returning = performance.getEntriesByType?.('navigation')[0]?.type === 'back_forward' && places[entry]
// A tab the browser had dropped goes on where it was, and so does a refresh further down. Somebody who refreshes at the top or enters the address
// again gets the intro. Safari and Firefox do not say that they dropped a tab: there a page that loads right after a return counts as one.
const kind = performance.getEntriesByType?.('navigation')[0]?.type, dropped = 'wasDiscarded' in document ? document.wasDiscarded : old && Date.now() - old.seen < RETURN
export const back = { to: returning || (old && old.hash === location.hash && (old.away || dropped || (kind === 'reload' && old.y > 4)) ? old : null) }
// The browser itself scrolls to the top for #top, before it reports the new hash: so the logo calls `before` first.
let left = null
export const before = () => { left = scrollY }
export function turn() { note(left ?? scrollY); left = null; entry = name(); back.to = places[entry] || null }
let away = false, seen = 0, leaving = false
const keep = () => { note(); try { sessionStorage.setItem(KEY, JSON.stringify({ hash: location.hash, y: scrollY, ...spot, away, seen })) } catch { /* private window: nothing to remember */ } }
addEventListener('pagehide', () => { leaving = true; keep() })
addEventListener('pageshow', () => { leaving = false })
document.addEventListener('visibilitychange', () => { if (leaving) return; away = document.hidden; if (!away) seen = Date.now(); keep() })
// A section that lies over the end of a film (the programmes, the open opportunities) is not left by accident (Selim, 18 December 2026): a scroll up
// from further down ends at its top, and there one has to pull on. Less than that only tugs at it, and it springs back.
const PULL = { wheel: 250, touch: 0.2, rest: 900 } // px of the wheel (three notches of a mouse), part of the screen for a finger, ms until a new try
let pull = 0, beat = 0, came = false, calm // came: this gesture began further down
const loose = () => { clearTimeout(calm); pull = 0; scroll.tug?.(0) }
const hold = (e, l) => {
  if (e.event.target.closest?.('[data-lenis-prevent-touch]') && e.event.type.startsWith('touch')) return // a slider
  const kind = e.event.type, touch = kind.startsWith('touch'), edge = scroll.door?.(), at = l.targetScroll, now = performance.now(), gap = now - beat
  if (kind === 'touchstart') { came = false; pull = 0; return }
  if (kind === 'touchend') {
    loose()
    if (edge == null || e.deltaY >= 0 || at < edge - 2 || at - Math.abs(l.velocity) ** l.options.touchInertiaExponent > edge) return
    e.deltaY = 0 // a flick that would carry on into the film rolls out at the top
    if (at > edge + 1) l.scrollTo(edge, { lerp: l.options.syncTouchLerp })
    return
  }
  beat = now
  if (!touch && gap > 160) came = false
  if (!touch && gap > PULL.rest) pull = 0
  if (edge == null || e.deltaY >= 0 || at < edge - 2) { if (pull) loose(); return }
  if (at > edge + 1) { came = true; e.deltaY = Math.max(e.deltaY, edge - at); return }
  clearTimeout(calm)
  if (!came) pull += Math.min(140, -e.deltaY)
  const need = touch ? PULL.touch * innerHeight : PULL.wheel
  if (pull >= need) { loose(); return }
  scroll.tug?.(pull / need)
  if (!touch) calm = setTimeout(() => scroll.tug?.(0), 260)
  if (e.event.cancelable) e.event.preventDefault()
  e.deltaY = 0
}
// Smooth scrolling. Inside the trail, `guard` limits how far one flick can jump ahead, so no transition is ever skipped.
export function startScroll() {
  if (reduced()) return () => {}
  const l = (scroll.lenis = new Lenis({ lerp: 0.09, syncTouch: true, syncTouchLerp: 0.08, touchInertiaExponent: 1.35, virtualScroll: (e) => { if (e.event.ctrlKey) return true; hold(e, l); const room = e.deltaY && scroll.guard?.(); if (room) { const ahead = l.targetScroll - l.animatedScroll, d = Math.max(-140, Math.min(140, e.deltaY)); e.deltaY = Math.sign(d) === Math.sign(ahead) && Math.abs(ahead) > room ? 0 : d } return true } }))
  l.on('scroll', ScrollTrigger.update); const f = (t) => l.raf(t * 1000); gsap.ticker.add(f); gsap.ticker.lagSmoothing(0)
  return () => { gsap.ticker.remove(f); l.destroy(); scroll.lenis = null }
}
export const toY = (y, o = {}) => { const l = scroll.lenis; if (!l) return window.scrollTo(0, y); l.resize(); l.scrollTo(y, { duration: 1.2, force: true, ...o }) }
// Straight to y, and the film shows that place at once
export const leap = (y) => { scroll.leap?.(); toY(y, { immediate: true }) }
export const go = (id) => { const el = document.getElementById(id); if (el) leap(el.getBoundingClientRect().top + scrollY) }
