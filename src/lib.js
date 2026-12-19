import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true })
export { gsap, ScrollTrigger }
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
// leap: set by the film on the page, so it shows the place of a jump at once instead of running through every stop on the way
// door: where a small scroll up is held, or null: { at: the top of a section that lies over the end of a film } or, on the cover of a programme,
// { at: 0, out: what a scroll up does there }. tug(k): pulls at that section, k from 0 to 1
// busy: the way back to the programmes runs (cover.js). Nothing scrolls, and a gesture that still goes on when it ends belongs to it
// next: shows the programmes over the end of the film, as far as the film is (see Opportunities)
export const scroll = { lenis: null, guard: null, leap: null, next: null, door: null, tug: null, busy: false }
// Browsers drop a tab in the background to save memory, and load the page again when the visitor returns. Then it goes on
// where they were, without the intro (`resumed`). A refresh goes there too, but with the intro, which then lands in that place (opening.js).
// back.to is the place, or null on a fresh visit: the film or App goes there once and clears it.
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
// A tab the browser had dropped goes on where it was. Safari and Firefox do not say that they dropped a tab: there a page that loads right after a return counts as one.
const kind = performance.getEntriesByType?.('navigation')[0]?.type, dropped = 'wasDiscarded' in document ? document.wasDiscarded : old && Date.now() - old.seen < RETURN
// The address of the home page stays without #top or #opportunities once the page is there. With one of them left in it, a refresh at the top would
// go to the programmes.
export const clean = () => { if (/^#(top|opportunities)$/.test(location.hash)) history.replaceState(history.state, '', location.pathname + location.search) }
if (location.hash === '#top' || (kind === 'reload' && old?.hash === location.hash && old.y <= 4)) clean()
export const resumed = kind === 'back_forward' || (!!old && old.hash === location.hash && !!(old.away || dropped))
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
const OUT = { wheel: 90, touch: 0.1 } // on the cover one scroll is enough, as everywhere else in a film
let pull = 0, beat = 0, came = false, calm // came: this gesture began further down
const loose = () => { clearTimeout(calm); pull = 0; scroll.tug?.(0) }
const hold = (e, l) => {
  if (e.event.target.closest?.('[data-lenis-prevent-touch]') && e.event.type.startsWith('touch')) return // a slider
  const kind = e.event.type, touch = kind.startsWith('touch'), door = scroll.door?.(), edge = door?.at, at = l.targetScroll, now = performance.now(), gap = now - beat
  if (scroll.busy) { came = true; pull = 0; beat = now; e.deltaY = 0; if (e.event.cancelable) e.event.preventDefault(); return }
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
  if (edge == null || e.deltaY >= 0 || at < edge - 2) { if (pull) loose(); if (edge == null && e.deltaY < 0) came = true; return } // came: also while a film still runs up to its cover
  if (at > edge + 1) { came = true; e.deltaY = Math.max(e.deltaY, edge - at); return }
  clearTimeout(calm)
  if (!came) pull += Math.min(140, -e.deltaY)
  const much = door.out ? OUT : PULL, need = touch ? much.touch * innerHeight : much.wheel
  if (pull >= need) { loose(); if (door.out) { e.deltaY = 0; came = true; door.out() } return } // came: what is left of this gesture does not leave the programmes too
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
// From a programme back to the section of the programmes: Back if the visitor came from there (`up`, set by App), so the history stays short
export const rise = () => { if (history.state?.up) history.back(); else location.hash = 'opportunities' }
export const toY = (y, o = {}) => { const l = scroll.lenis; if (!l) return window.scrollTo(0, y); l.resize(); l.scrollTo(y, { duration: 1.2, force: true, ...o }) }
// A window of a new size, a phone that was turned: the films get another length, so the same place lies at another height, y. go: the film jumps there.
// Not while somebody types, as some phones count the keyboard as a new size, and not on the way back to the programmes.
export const stayAt = (y, go) => { if (scroll.busy || Math.abs(y - scrollY) < 1 || /INPUT|TEXTAREA/.test(document.activeElement?.tagName)) return; go(); toY(y, { immediate: true }) }
// Straight to y, and the film shows that place at once
export const leap = (y) => { scroll.leap?.(); toY(y, { immediate: true }) }
export const go = (id) => { const el = document.getElementById(id); if (el) leap(el.getBoundingClientRect().top + scrollY) }
