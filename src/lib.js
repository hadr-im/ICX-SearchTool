import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true })
export { gsap, ScrollTrigger }
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const scroll = { lenis: null, guard: null }
// Browsers drop a tab in the background to save memory, and load the page again when the visitor returns. Then it goes on
// where they were, without the intro. back.to is that place, or null on a fresh visit: App goes there once and clears it.
// spot: the place on the trail and the photo of the hero, kept by StageSection. On a phone scrollY alone is not exact, as the address bar comes and goes.
const KEY = 'icx-place', RETURN = 8000
const old = (() => { try { return JSON.parse(sessionStorage.getItem(KEY)) } catch { return null } })()
export const spot = { p: 0, place: 0 }
export const back = { to: old && old.hash === location.hash && (old.y > 4 || old.away || document.wasDiscarded || Date.now() - old.seen < RETURN) ? old : null }
let away = false, seen = 0, leaving = false
const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ hash: location.hash, y: scrollY, ...spot, away, seen })) } catch { /* private window: nothing to remember */ } }
addEventListener('pagehide', () => { leaving = true; keep() })
addEventListener('pageshow', () => { leaving = false })
document.addEventListener('visibilitychange', () => { if (leaving) return; away = document.hidden; if (!away) seen = Date.now(); keep() })
// Smooth scrolling. Inside the trail, `guard` limits how far one flick can jump ahead, so no transition is ever skipped.
export function startScroll() {
  if (reduced()) return () => {}
  const l = (scroll.lenis = new Lenis({ lerp: 0.09, syncTouch: true, syncTouchLerp: 0.08, touchInertiaExponent: 1.35, virtualScroll: (e) => { if (e.event.ctrlKey) return true; const room = scroll.guard?.(); if (room) { const ahead = l.targetScroll - l.animatedScroll, d = Math.max(-140, Math.min(140, e.deltaY)); e.deltaY = Math.sign(d) === Math.sign(ahead) && Math.abs(ahead) > room ? 0 : d } return true } }))
  l.on('scroll', ScrollTrigger.update); const f = (t) => l.raf(t * 1000); gsap.ticker.add(f); gsap.ticker.lagSmoothing(0)
  return () => { gsap.ticker.remove(f); l.destroy(); scroll.lenis = null }
}
export const toY = (y, o = {}) => { const l = scroll.lenis; if (!l) return window.scrollTo(0, y); l.resize(); l.scrollTo(y, { duration: 1.2, force: true, ...o }) }
export const go = (id) => { const el = document.getElementById(id); if (el) toY(el.getBoundingClientRect().top + scrollY, { immediate: true }) }
