// The opening (stage/intro.js) on every page load, wherever the visitor is (Selim, 19 December 2026). The hero plays it on its own canvas,
// into its first photo. Everywhere else it plays here, over the page: the film is the same until the camera flies down to Sousse. There it fades
// into the map of that place, seen from high up, and the film of the page brings the camera the rest of the way down (`land` in StageSection and
// ProgrammeFilm). So the flight never stops: from Tunisia to the coast, and down to the section.
import { PROGRAMMES } from '../content.js'
import { back, reduced, resumed, scroll } from '../lib.js'
import { heroLens } from '../stage/Stage.js'
import { intro, OPEN, WAIT } from '../stage/intro.js'
import { SEGS, STOPS } from '../stage/trail.js'

const clamp = (x) => Math.min(1, Math.max(0, x))
const seg = (t, a, b) => clamp((t - a) / (b - a))
const soft = (t) => t * t * t * (t * (t * 6 - 15) + 10)
const OUT = [OPEN + 0.26, OPEN + 0.48] // the red map fades here, as it does into the photo of the hero
const STANDS = 0.96 // the logo is complete. Heavy work waits for this moment, so it never disturbs the tiles

// The stop that is closest to a place on a film, for a visitor who refreshed on the way between two
export const closest = (p, all) => all.reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a))
const { hash } = location, { to } = back, hero = !!to && closest(to.p, [0, ...STOPS, SEGS.total]) === 0
const page = !!PROGRAMMES[hash.slice(1)], on = !reduced() && !resumed && (page || hash === '#opportunities' || (!hash && !!to && !hero))
if (!reduced() && !resumed && !hash && hero) back.to = null // a refresh in the hero: its own opening, from the top

// on: until the camera has landed. stands: the logo is complete. ready: set by the page when its photos and its map are, the logo waits for it.
// from: when the camera begins to come down, in seconds, 0 before. over: it has landed, the visitor can scroll
export const opening = { on, ready: false, from: 0, stood: !on }
opening.stands = new Promise((r) => { opening.stand = () => { opening.stood = true; r() } })
opening.over = new Promise((r) => { opening.done = r })
if (!on) { opening.stand(); opening.done() }

// Brings the camera of a film down, shared by both films.
// time: seconds. at(k): what to show at k, from 0 (high up, as the red map fades) to 1 (there). show(what): draws it. load: what the place needs
// first, a promise. ahead(): heavy work that should be done while the logo stands still. warm: the moments that are drawn unseen. end(): there.
// Gives a function for every frame.
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
export const breathe = () => { let t = performance.now(); return async () => { if (performance.now() - t > 8) { await pause(0); t = performance.now() } } } // work in small pieces: the logo glows meanwhile
export function descent({ time, at, show, load, ahead, warm: poses = [0, 0.15, 0.4, 0.7, 1, 0], end }) {
  let warm = null, over = false
  ;(async () => {
    await Promise.race([load, pause(3500)])
    await opening.stands
    await ahead?.(pause)
    warm = [...poses] // some moments of the way, drawn unseen: then the browser has everything ready, and nothing stops in the air
  })()
  return (now) => {
    if (over) return
    if (warm) { if (warm.length) show(at(warm.shift())); else { warm = null; opening.ready = true } }
    if (!opening.from) return
    const k = clamp((now - opening.from) / time)
    show(at(k))
    if (k === 1 || !opening.on) { over = true; end(); land() }
  }
}
export const settles = (k) => 1 - (1 - k) * (1 - k)
export const falls = (k, from = 0.6) => from + (1 - from) * (1 - Math.pow(1 - k, 3)) // it comes down fast, like the flight before it, and settles

const KEYS = [' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', 'Tab'], STOP = ['wheel', 'touchmove', 'keydown'], FAST = ['pointerdown', 'keydown', 'wheel']
let fast = false, clear = () => {}
const no = (e) => { if (e.type !== 'keydown' || KEYS.includes(e.key)) e.preventDefault() }
const quick = () => { fast = true } // any tap, key or scroll runs the film fast to the flight
export function land() {
  if (!opening.on) return
  opening.on = false
  clear()
  opening.stand()
  opening.done()
}

export function play() {
  if (!opening.on) return
  const cv = document.createElement('canvas'), g = cv.getContext('2d', { alpha: false }), s = { g, title: null, playing: false, lens: null, heroShot: () => null, drawLens: () => {}, motion: () => ({ rot: 0 }) }
  cv.setAttribute('aria-hidden', 'true')
  cv.className = 'overture'
  document.body.append(cv)
  const size = () => {
    const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2), v = Math.min(H, innerHeight), tall = W / H < 0.85, word = Math.min(41.6, Math.max(28, W * 0.027))
    if (s.W === W && Math.abs(s.H - H) < 160 && matchMedia('(pointer: coarse)').matches) return // the address bar of a phone comes and goes
    cv.width = Math.round(W * dpr)
    cv.height = Math.round(H * dpr)
    // the same place and size as in the hero. name: where the name of the place stands there, the count takes its line
    Object.assign(s, { W, H, dpr, ...heroLens(W, v, tall), name: { size: word, y: v - (tall ? 193 : 100 + word) }, ready: null })
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  size()
  const l = scroll.lenis
  l?.stop()
  scroll.busy = true // a gesture that goes on when the film ends belongs to the film
  STOP.forEach((n) => addEventListener(n, no, { passive: false }))
  FAST.forEach((n) => addEventListener(n, quick, { passive: true }))
  addEventListener('resize', size)
  let raf, t = 0, wait = 0, last = 0, first = 0
  const frame = (n) => {
    raf = requestAnimationFrame(frame)
    const now = n / 1000, dt = last ? Math.min(0.1, now - last) : 0.016
    last = now
    first ||= now
    // as in the hero: it starts on the first calm frame, and the logo stands still until the place is ready
    const gone = now - first, go = opening.ready || gone > 9, rate = !t && dt > 0.04 && gone < 0.7 ? 0 : go ? (fast && t < OPEN ? 5 : 1) : clamp((WAIT - t) / 0.35)
    t += Math.min(dt, 0.05) * rate
    wait += dt * Math.max(0, 1 - rate)
    if (t > STANDS) opening.stand()
    if (t > OPEN + 0.2) opening.from ||= now
    const left = 1 - soft(seg(t, ...OUT))
    if (left > 0) { intro(s, t, now, wait); cv.style.opacity = left < 1 ? left : '' } else if (cv.isConnected) { cv.remove(); cv.width = 0 }
    if (opening.from && now - opening.from > 6) land() // whatever happens, nobody is held here
  }
  raf = requestAnimationFrame(frame)
  clear = () => {
    cancelAnimationFrame(raf)
    cv.remove()
    STOP.forEach((n) => removeEventListener(n, no))
    FAST.forEach((n) => removeEventListener(n, quick))
    removeEventListener('resize', size)
    scroll.busy = false
    scroll.lenis?.start()
  }
}
