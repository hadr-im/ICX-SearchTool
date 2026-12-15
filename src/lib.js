import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true })
export { gsap, ScrollTrigger }
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const scroll = { lenis: null, guard: null }
// Smooth scrolling. Inside the trail, `guard` limits how far one flick can jump ahead, so no transition is ever skipped.
export function startScroll() {
  if (reduced()) return () => {}
  const l = (scroll.lenis = new Lenis({ lerp: 0.09, syncTouch: true, syncTouchLerp: 0.08, touchInertiaExponent: 1.35, virtualScroll: (e) => { if (e.event.ctrlKey) return true; const room = scroll.guard?.(); if (room) { const ahead = l.targetScroll - l.animatedScroll, d = Math.max(-140, Math.min(140, e.deltaY)); e.deltaY = Math.sign(d) === Math.sign(ahead) && Math.abs(ahead) > room ? 0 : d } return true } }))
  l.on('scroll', ScrollTrigger.update); const f = (t) => l.raf(t * 1000); gsap.ticker.add(f); gsap.ticker.lagSmoothing(0)
  return () => { gsap.ticker.remove(f); l.destroy(); scroll.lenis = null }
}
export const toY = (y, o = {}) => { const l = scroll.lenis; if (!l) return window.scrollTo(0, y); l.resize(); l.scrollTo(y, { duration: 1.2, force: true, ...o }) }
export const go = (id) => { const el = document.getElementById(id); if (el) toY(el.getBoundingClientRect().top + scrollY, { immediate: true }) }
