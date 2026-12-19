// The way into a programme page from the opportunities, in the manner of the last step of the programme pages: the camera goes down into
// the photo of the lens you click, and everything around it moves past, until the photo fills the screen. Then, without a pause, it
// softens at the sides, the colour comes, the gold lens draws itself in and the words appear. Then the page takes its place underneath.
// Everything that moves is a picture made ready before the movement starts, moved and faded by the browser's compositor: nothing is
// painted on the way (only the fine gold frame), so it stays smooth on a slow graphics card and while the page is busy.
import { createElement as h, Fragment } from 'react'
import { createRoot } from 'react-dom/client'
import { flushSync } from 'react-dom'
import { PROGRAMMES } from '../content.js'
import { slots } from '../openings.js'
import { PHOTOS, src } from '../photos.js'
import { gsap, leap, reduced, scroll } from '../lib.js'
import { behind } from '../stage/backdrop.js'
import { bare, coverLook, coverWidth } from '../stage/journey.js'
import { Lens, early, unpack } from '../stage/lens.js'
import Choices, { LIST, SECTION } from './Choices.jsx'
import { Free, hold, Say, Tint } from './CoverWords.jsx'

// on: while a way in runs. gift: its lens and photo, for the page. The page calls arrive() when its cover is on the screen; shown: the overlay is gone.
// back: the programme somebody leaves, while the way back runs
export const pass = { on: false, back: null, gift: null, arrive: () => {}, shown: Promise.resolve() }

const mix = (a, b, t) => a + (b - a) * t
const css = (el, s) => Object.assign(el.style, s)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const frame = () => new Promise((r) => requestAnimationFrame(r))
const idle = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(r, { timeout: 1200 }) : setTimeout(r, 120)))
const TAU = Math.PI * 2
const clamp = (x) => Math.min(1, Math.max(0, x))
const ease = (t) => t * t * (3 - 2 * t)
const shotOf = (p) => [p.photo, ...p.f, 1.1]
const width = () => document.documentElement.clientWidth
const dprNow = () => Math.min(devicePixelRatio || 1, 2)

// Made ready while the opportunities are on the screen, so a click starts at once: the lens (its shader takes a moment to prepare) and
// the photo of each programme, opened and on the graphics card. The lens stays for the whole visit: the programme pages borrow it.
const kit = { lens: null, photos: {}, sets: {}, scene: null, busy: false }
function lensNow() {
  if (!kit.lens || kit.lens.lost) { kit.lens = new Lens(true); kit.lens.kept = true }
  return kit.lens
}
// The photo of a programme, opened. The opportunities use the same one for what is behind the lenses.
export async function photoOf(id) {
  const p = PROGRAMMES[id], k = p.photo
  if (kit.photos[k]) return kit.photos[k]
  const im = new Image()
  im.decoding = 'async'
  await new Promise((yes, no) => { im.onload = yes; im.onerror = no; im.src = src(k, coverWidth(width(), innerHeight, shotOf(p), dprNow())) })
  im.bits = await unpack(im) // opened in the background: drawing from the <img> would open it again, and everything stops meanwhile
  return (kit.photos[k] = im)
}
export const open = (im) => im.bits || im
// quiet: waits for a moment when nothing moves on the screen. Every step here takes the graphics card for a moment.
export async function warm(quiet = idle) {
  if (kit.busy || reduced()) return
  kit.busy = true
  try {
    await quiet()
    const lens = lensNow()
    while (!lens.lost && !lens.ready) await wait(40)
    for (const [id, p] of Object.entries(PROGRAMMES)) {
      const im = await photoOf(id)
      await quiet()
      if (!lens.lost) lens.photo(p.photo, open(im))
      await quiet()
      if (!lens.lost) make(id, im, lens, true)
    }
  } catch { /* no graphics card, or a photo did not come: the click does without */ }
  kit.busy = false
}

// A photo never ends inside its circle: it grows and moves just enough to cover the part on the screen. deep: how many times its height the picture reaches down
function fill([l, t, w, h], x, y, r, W, V, deep) {
  h *= deep
  const x0 = Math.max(0, x - r), x1 = Math.min(W, x + r), y0 = Math.max(0, y - r), y1 = Math.min(V, y + r), z = Math.max(1, (x1 - x0) / w, (y1 - y0) / h)
  l -= (w * (z - 1)) / 2; t -= (h * (z - 1)) / 2; w *= z; h *= z
  return [Math.min(x0, Math.max(x1 - w, l)), Math.min(y0, Math.max(y1 - h, t)), w, h]
}

// The turn of a gold arc of the lens, as the mouse left it, in radians
const turn = (el) => { const t = getComputedStyle(el).transform, m = new DOMMatrix(t === 'none' ? undefined : t); return Math.atan2(m.b, m.a) }

// The opportunities as they stand on the screen, in two pictures. own, with its corner at `at`: what lies over the photo of the lens that was
// clicked (its veil, mark, ring). rest: the title, the other lenses and all words.
function picture(W, V, dpr, opps, title, a) {
  const box = a.querySelector('.lens').getBoundingClientRect(), at = [Math.floor(box.left) - 8, Math.floor(box.top) - 8], rest = sheet(W, V, dpr), own = sheet(Math.ceil(box.width) + 17, Math.ceil(box.height) + 17, dpr)
  own.translate(-at[0], -at[1])
  const seen = (b) => b.bottom > 0 && b.top < V && b.width > 0
  const image = (g, el) => { const b = el.getBoundingClientRect(); if (seen(b) && el.complete && el.naturalWidth) { const st = getComputedStyle(el); g.save(); g.globalAlpha = +st.opacity; if ('filter' in g) g.filter = st.filter.replace(/[\d.]+(?=px)/, (v) => v * dpr); g.drawImage(el, b.left, b.top, b.width, b.height); g.restore() } } // a logo may still be coming in
  // every word where the page has it
  const words = (g, el) => {
    if (!el || !seen(el.getBoundingClientRect())) return
    const css = getComputedStyle(el), node = el.firstChild, range = document.createRange()
    Object.assign(g, { font: `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`, fillStyle: css.color, globalAlpha: +css.opacity, textBaseline: 'alphabetic' })
    if ('letterSpacing' in g) g.letterSpacing = css.letterSpacing === 'normal' ? '0px' : css.letterSpacing
    for (const m of node.data.matchAll(/\S+/g)) {
      range.setStart(node, m.index)
      range.setEnd(node, m.index + m[0].length)
      const b = range.getBoundingClientRect(), f = g.measureText(m[0])
      g.fillText(m[0], b.left, b.top + (b.height - f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2 + f.fontBoundingBoxAscent)
    }
    g.globalAlpha = 1
  }
  words(rest, title)
  for (const el of opps) {
    const g = el === a ? own : rest, o = el.querySelector('.glass').getBoundingClientRect(), im = el.querySelector('.glass img'), x = o.left + o.width / 2, y = o.top + o.height / 2, r = o.width / 2
    if (o.bottom > -60 && o.top < V + 60) {
      g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip()
      if (el !== a && im.naturalWidth) {
        const b = im.getBoundingClientRect(), q = im.naturalWidth / im.naturalHeight, S = b.width, w = q >= 1 ? S * q : S, h = q >= 1 ? S : S / q, f = getComputedStyle(im).objectPosition.split(' ').map((v) => parseFloat(v) / 100)
        g.drawImage(im, b.left + (S - w) * f[0], b.top + (S - h) * f[1], w, h)
      }
      g.globalAlpha = 0.8 * +getComputedStyle(el.querySelector('.veil')).opacity
      g.fillStyle = '#07182b'
      g.fillRect(x - r, y - r, r * 2, r * 2)
      g.restore()
      // its gold ring, as in Ring.jsx
      const L = r / 0.856, u = L / 250, arcs = turn(el.querySelector('.arcs')), ticks = turn(el.querySelector('.ticks')), gold = g.createLinearGradient(x - L, y - L, x + L, y + L)
      ;[[0, '#fff3cf'], [0.3, '#e9c46f'], [0.55, '#a8752a'], [0.8, '#e9c46f'], [1, '#fff3cf']].forEach(([n, c]) => gold.addColorStop(n, c))
      g.strokeStyle = gold
      g.lineWidth = 1.5 * u; g.beginPath(); g.arc(x, y, 214 * u, 0, TAU); g.stroke()
      g.lineWidth = 5 * u; g.beginPath(); g.arc(x, y, 222 * u, -0.98 + arcs, 0.98 + arcs); g.stroke(); g.beginPath(); g.arc(x, y, 222 * u, 2.16 + arcs, 4.12 + arcs); g.stroke()
      g.globalAlpha = 0.75; g.lineWidth = u; g.beginPath()
      for (let i = 0; i < 120; i++) { const t = (i / 120) * TAU + ticks, l = i % 10 ? 4.5 : 9, cs = Math.cos(t), sn = Math.sin(t); g.moveTo(x + cs * 236 * u, y + sn * 236 * u); g.lineTo(x + cs * (236 + l) * u, y + sn * (236 + l) * u) }
      g.stroke()
      g.globalAlpha = 1
      image(g, el.querySelector('.mark'))
    }
    image(rest, el.querySelector('.name'))
  }
  return { own: own.canvas, at, rest: rest.canvas }
}

const sheet = (W, H, dpr) => { const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); g.scale(dpr, dpr); g.imageSmoothingQuality = 'high'; css(cv, { position: 'absolute', left: '0', top: '0', width: `${W}px`, height: `${H}px`, transformOrigin: '0 0' }); return g }
const THERE = 0.004 // too faint to see, but not zero: the browser prepares nothing that is invisible, and would stop for it on the way
const move = (x, y, z) => `translate3d(${x.toFixed(3)}px,${y.toFixed(3)}px,0) scale(${z.toFixed(6)})`

// The two large pictures of a programme, the photo and the cover as its page shows it (without its gold frame), and where the cover has
// things. Made once for a size of the screen. ahead: before the click, so the graphics card has them when it comes.
function make(id, photo, lens, ahead) {
  const p = PROGRAMMES[id], shot = shotOf(p), dpr = dprNow(), V = innerHeight, W = width(), tall = W / V < 0.85, key = [W, tall || V, dpr, photo.src].join() // on a phone V changes with the address bar, and nothing here with it
  if (kit.sets[id]?.key === key) return kit.sets[id]
  const probe = document.createElement('div'), root = createRoot(probe)
  probe.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100lvh;visibility:hidden;pointer-events:none'
  flushSync(() => root.render(h('div', { style: { position: 'absolute', inset: '0 0 auto', height: '100svh' } }, h(Say, { id, p }))))
  document.body.append(probe)
  const H = probe.offsetHeight, at = coverLook(W, H, probe.querySelector('.say').offsetTop, shot, p.color)
  root.unmount()
  probe.remove()
  // whole: where the photo ends, so the way in is one steady movement. On a phone the cover shows it in the upper part, with the dark floor
  // under it. There the picture goes on as its own mirror, like in the lens (deep: how often)
  const whole = at.rect, deep = tall ? Math.max(2, Math.ceil((Math.max(V, H) - whole[1]) / whole[3])) : 1
  const flat = sheet(whole[2], whole[3] * deep, Math.min(dpr, (photo.naturalWidth * 1.1) / whole[2])), soft = sheet(W, H, dpr)
  for (let i = 0; i < deep; i++) { flat.save(); flat.translate(0, whole[3] * (i + (i % 2))); flat.scale(1, i % 2 ? -1 : 1); flat.drawImage(open(photo), 0, 0, whole[2], whole[3]); flat.restore() }
  lens.size(W, H, dpr)
  lens.draw(soft, { a: { key: p.photo, image: open(photo), rect: at.rect }, ...bare(at) })
  if (ahead) early(flat.canvas, soft.canvas)
  return (kit.sets[id] = { key, at, whole, deep, H, flat, soft })
}

const RATE = 1.3 // the way back runs a little faster

// What both ways share: the pictures in their layers and the whole movement as keyframes, ready to play. scene: the opportunities as two
// pictures, with the lens `o` [x, y, r] and the box of its photo `b` [left, top, width]. wall: what stands behind the lenses, if the page
// does not show it. back: the same movement backwards.
function build({ id, photo, scene, o: [x0, y0, r0], b: [bl, bt, S], wall, W, V, dpr, back }) {
  const p = PROGRAMMES[id], f = PHOTOS[p.photo], tall = innerWidth / innerHeight < 0.85, free = slots(id), lens = lensNow(), box = document.createElement('div'), over = document.createElement('div')
  // over the pictures, the shade, the words and the number of the page itself. On the way back the navbar stays above it all
  css(box, { position: 'fixed', left: '0', top: '0', width: `${W}px`, height: '100lvh', zIndex: back ? '39' : '60', overflow: 'hidden', pointerEvents: 'none', color: '#fff', visibility: 'hidden', contain: 'strict' })
  box.style.setProperty('--c', p.color)
  box.setAttribute('aria-hidden', 'true')
  css(over, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100svh' })
  const root = createRoot(over)
  flushSync(() => root.render(h(Fragment, null, h(Tint), h(Say, { id, p }), h(Free, { free }))))
  box.append(over)
  document.body.append(box)
  const { at, whole, deep, H, flat, soft } = make(id, photo, lens), home = at.at, R = home.r
  const part = (q) => over.querySelector(q), tint = part('.tint'), name = part('.name'), text = part('p'), sign = part('.mark'), num = part('.free'), count = part('.count')
  hold(num, R)

  // ---------- where it starts and ends ----------
  const w0 = f.r >= 1 ? S * f.r : S, h0 = f.r >= 1 ? S : S / f.r
  const from = [(bl + (S - w0) * f.fx - x0) / r0, (bt + (S - h0) * f.fy - y0) / r0, w0 / r0, h0 / r0] // the photo around the middle of its lens, in radii of the lens
  const far = Math.hypot(W, V) * (tall ? 0.58 : 0.515) // where the camera stops: the lens just past the corners of the screen
  // In between the photo grows with its lens as long as it has to fill it, and then eases into its last size: one smooth curve, so it never stops on the way
  const P = 6, bump = tall ? 0 : 0.05, top = (whole[2] ** -P - (from[2] * far) ** -P) ** (-1 / P), wide = (r) => ((from[2] * r) ** -P + top ** -P) ** (-1 / P), late = (from[2] * far) / whole[2] - 1
  const mid = [-from[0] / from[2], -from[1] / from[3]], end = [(W / 2 - whole[0]) / whole[2], (V / 2 - whole[1]) / whole[3]] // the point of the photo in the middle of the lens
  const lies = (x, y, r, e) => { const w = wide(r) * (1 + bump * Math.sin(Math.PI * e)), h = w / f.r, b = clamp(((from[2] * r) / wide(r) - 1) / late); return [x - mix(mid[0], end[0], b) * w, y - mix(mid[1], end[1], b) * h, w, h] }

  // ---------- the pictures ----------
  const dim = document.createElement('div'), disc = document.createElement('div'), half = Math.ceil(R * 1.42), gold = sheet(half * 2, half * 2, dpr) // half: the gold frame needs only the room around the lens
  css(dim, { position: 'absolute', inset: '0', background: '#07182b', opacity: '0' })
  css(disc, { position: 'absolute', left: '0', top: '0', width: `${far * 2}px`, height: `${far * 2}px`, borderRadius: '50%', overflow: 'hidden', transformOrigin: '0 0', willChange: 'transform' })
  disc.append(flat.canvas)
  css(gold.canvas, { left: `${Math.round(home.x) - half}px`, top: `${Math.round(home.y) - half}px` })
  gold.translate(half - Math.round(home.x), half - Math.round(home.y))
  for (const el of [scene.rest, scene.own, flat.canvas, soft.canvas]) el.style.willChange = 'transform, opacity'
  // On a phone the dark floor of the cover comes already on the way, as it does in the shader of the lens. It stays where it is on the screen
  const floor = document.createElement('div'), [f0, f1] = [at.floor - R * 0.85, at.floor], night = at.mood.night.map((c) => Math.round(c * 255)).join()
  css(floor, { position: 'absolute', inset: '0', background: `linear-gradient(to bottom,${[0, 0.2, 0.4, 0.6, 0.8, 1].map((q) => `rgb(${night},${(ease(q) * 0.9 * at.mood.foot).toFixed(3)}) ${(f0 + (f1 - f0) * q).toFixed(1)}px`).join()})`, willChange: 'opacity' })
  box.prepend(...(wall ? [wall] : []), dim, scene.rest, disc, ...(tall ? [floor] : []), scene.own, soft.canvas, gold.canvas)

  // ---------- the way, as keyframes ----------
  // D: the dive. brisk: how fast the rest follows. The larger screen goes quicker: off at once, then a long soft landing.
  // Backwards the landing is at the lens, so there it is the slow end
  const D = tall ? 900 : back ? 800 : 720, brisk = (tall ? 0.78 : 0.64) * (back ? 0.72 : 1), lean = back ? 1.12 : tall ? 1 : 0.8, N = 120, rest = [], own = [], circle = [], inner = []
  for (let i = 0; i <= N; i++) {
    const e = ease((i / N) ** lean), r = Math.exp(mix(Math.log(r0), Math.log(far), e)), z = r / r0
    // the lens moves to the middle of the screen in step with its size, like a camera that goes straight down into it
    const c = mix((r - r0) / (far - r0), e, 0.6), x = mix(x0, W / 2, c), y = mix(y0, V / 2, c), q = r / far
    const [l, t, w] = fill(lies(x, y, r, e), x, y, r, W, V, deep)
    rest.push(move(x - x0 * z, y - y0 * z, z))
    own.push(move(x - (x0 - scene.at[0]) * z, y - (y0 - scene.at[1]) * z, z))
    circle.push(move(x - r, y - r, q))
    inner.push(move((l - x + r) / q, (t - y + r) / q, w / whole[2] / q)) // inside the circle, which is scaled itself
  }
  const F = D * (back ? 0.93 : tall ? 0.86 : 0.78), T = F + 1050 * brisk, gentle = 'cubic-bezier(0.37,0,0.63,1)', calm = 'cubic-bezier(0.16,1,0.3,1)' // F: the photo is almost there and the rest begins (backwards a little later, or the photo moves while its soft picture still shows), T: the end
  const runs = [], run = (el, frames, delay, duration, easing = 'linear') => {
    // backwards: written out the other way round, not played with a negative speed, so the compositor of every browser takes it
    if (back) { frames = Object.fromEntries(Object.entries(frames).map(([k, l]) => [k, [...l].reverse()])); delay = (T - delay - duration) / RATE; duration /= RATE; if (easing !== 'linear' && easing !== gentle) easing = 'ease' } // the words answer the scroll at once
    const r = el.animate(frames, { delay, duration, easing, fill: 'both' })
    r.pause()
    runs.push(r)
  }
  run(scene.rest, { transform: rest }, 0, D)
  run(scene.own, { transform: own }, 0, D)
  run(disc, { transform: circle }, 0, D)
  run(flat.canvas, { transform: inner }, 0, D)
  run(scene.rest, { opacity: [1, 0] }, D * 0.25, D * 0.45)
  run(scene.own, { opacity: [1, 0] }, D * 0.04, D * 0.36, gentle) // its veil, its mark and its ring let go
  run(dim, { opacity: [0, 0.6] }, 0, D * 0.5)
  if (tall) run(floor, { opacity: [THERE, 1] }, D * 0.2, F - D * 0.2, gentle)
  run(soft.canvas, { opacity: [THERE, 1] }, F, 700 * brisk, gentle) // the sides lose focus, the floor gets dark
  run(tint, { opacity: [THERE, 1] }, F, 700 * brisk, gentle)
  run(sign, { opacity: [THERE, 1], transform: ['scale(0.86)', 'scale(1)'] }, F + 200 * brisk, 700 * brisk, calm)
  run(name, { transform: ['translateY(105%)', 'translateY(0)'] }, F + 300 * brisk, 700 * brisk, calm)
  run(text, { opacity: [THERE, 1] }, F + 400 * brisk, 550 * brisk, 'ease-out')
  run(num, { opacity: [THERE, 1] }, F + 250 * brisk, 500 * brisk, 'ease-out')
  css(num, { visibility: 'visible', transform: `translate3d(${home.x}px,${home.y}px,0)` })

  // the gold lens draws itself in, and the number counts up
  const look = { span: 0.25, alpha: 0, glint: 1.2, n: 0 }, way = { x: home.x, y: home.y, r: R, r0: R }
  const draw = () => {
    gold.clearRect(home.x - half - 1, home.y - half - 1, half * 2 + 2, half * 2 + 2)
    lens.size(W, H, dpr)
    lens.draw(gold, { ...way, rot: (performance.now() / 1000) * 0.022, span: look.span, glint: look.glint, frame: look.alpha })
    count.textContent = free == null ? '' : Math.round(look.n)
  }
  const line = gsap.timeline({ paused: true, onUpdate: draw })
    .to(look, { alpha: 1, duration: 0.3 * brisk, ease: 'none' }, 0.1 * brisk)
    .to(look, { span: 1, duration: 0.8 * brisk, ease: 'power2.out' }, 0.1 * brisk)
    .to(look, { glint: -1.2, duration: 0.9 * brisk, ease: 'sine.inOut' }, 0.15 * brisk)
    .to(look, { n: free || 0, duration: 0.7 * brisk, ease: 'power2.out' }, 0.25 * brisk)
  if (!back) { lens.size(W, H, dpr); lens.draw(gold, { ...way, frame: 0.004, span: 0.25 }); count.textContent = 0 } // the first drawing of the frame, for the same reason
  return { box, runs, line, look, draw, F, kill: () => { line.kill(); root.unmount(); box.remove() } }
}
// the graphics card takes the new pictures in. Three frames on time, and it is done: the movement would lose its beginning otherwise
const taken = async (most) => { for (let i = 0, good = 0, last = await frame(); i < most && good < 3; i++) { const t = await frame(); good = t - last < 25 ? good + 1 : 0; last = t } }

// a: the link of the programme in the opportunities. go: changes the page.
export async function enter(a, id, go) {
  let s, show = () => {}
  try {
    const k = PROGRAMMES[id].photo, W = width(), V = innerHeight, dpr = dprNow(), lens = lensNow(), glass = a.querySelector('.glass img'), large = !!kit.photos[k]
    if (!lens.done) lens.finish()
    // without the large photo the lens of the opportunities lends its own, and the page loads the large one itself
    const photo = large ? kit.photos[k] : glass
    if (!photo.complete || !photo.naturalWidth) { go(); return }
    const o = a.querySelector('.glass').getBoundingClientRect(), b = glass.getBoundingClientRect(), section = a.closest('section'), opps = [...section.querySelectorAll('.opp')]
    s = build({ id, photo, scene: picture(W, V, dpr, opps, section.querySelector('h2'), a), o: [o.left + o.width / 2, o.top + o.height / 2, o.width / 2], b: [b.left, b.top, b.width], W, V, dpr })

    // It goes on the screen exactly over the opportunities. The photos behind the lenses stop where they are (their fade would go on under it).
    for (const n of section.querySelectorAll('.backdrop')) { const st = getComputedStyle(n); css(n, { transition: 'none', opacity: st.opacity, transform: st.transform }) }
    s.box.style.visibility = 'visible'
    for (const n of [section.querySelector('h2'), ...opps]) n.style.visibility = 'hidden'
    await taken(24)

    let arrive
    const arrived = new Promise((r) => (arrive = r))
    pass.on = true
    pass.arrive = arrive
    pass.shown = new Promise((r) => (show = r))
    s.runs.forEach((r) => r.play())
    await wait(s.F)
    await s.line.play()
    s.look.glint = -9
    s.draw()
    // the page takes its place underneath, with the lens and the photo, and says when its cover is drawn
    pass.gift = { lens, photo: large ? photo : null }
    go()
    await Promise.race([arrived, wait(2500)])
    await frame()
    await frame()
    pass.on = false
    pass.gift = null
    show()
    await s.box.animate({ opacity: [1, 0] }, { duration: 200, fill: 'both' }).finished
  } catch (e) { // whatever happens, the click leads to the page
    if (import.meta.env.DEV) console.error(e)
    const there = pass.on && pass.gift
    pass.on = false
    pass.gift = null
    show()
    if (!there) go()
  }
  s?.kill()
}

// ---------- and back: a scroll up on the cover ----------
// The home page is not there while somebody reads a programme, and it needs a moment to come (over a second on a slow phone). So the way
// back does not wait for it: it runs over a picture of the section, made in advance while nothing moves, and the real one takes its place at the end.
async function scenery(id, photo) {
  const W = width(), V = innerHeight, dpr = dprNow(), key = [id, W, V, dpr].join()
  if (kit.scene?.key === key) return kit.scene
  const { H } = make(id, photo, lensNow(), true), probe = document.createElement('div'), root = createRoot(probe), n = LIST.findIndex(([k]) => k === id)
  probe.style.cssText = `position:fixed;left:0;top:0;width:${W}px;visibility:hidden;pointer-events:none`
  probe.setAttribute('aria-hidden', 'true')
  probe.dataset.there = '1'
  flushSync(() => root.render(h('section', { className: `relative ${SECTION}` }, h('div', { className: 'relative' }, h(Choices, { cur: id, hover: matchMedia('(hover: hover) and (pointer: fine)').matches })))))
  document.body.append(probe)
  try {
    const opps = [...probe.querySelectorAll('.opp')], a = opps[n], box = a.getBoundingClientRect()
    // in one column the lens of the programme comes to the middle of the screen. dy: how far the section has scrolled for that
    const dy = innerWidth < 768 ? Math.round(Math.max(0, Math.min(probe.offsetHeight - V, box.top + box.height / 2 - V / 2))) : 0
    probe.style.top = `${-dy}px`
    const seen = [...probe.querySelectorAll('img')].filter((im) => { const r = im.getBoundingClientRect(); return r.bottom > 0 && r.top < V })
    await Promise.race([Promise.all(seen.map((im) => { im.loading = 'eager'; return im.decode().catch(() => {}) })), wait(2500)])
    const o = a.querySelector('.glass').getBoundingClientRect(), b = a.querySelector('.glass img').getBoundingClientRect(), scene = picture(W, V, dpr, opps, probe.querySelector('h2'), a), wall = sheet(W, H, Math.min(dpr, innerWidth < 768 ? 2 : 1.5))
    wall.drawImage(behind(id, PROGRAMMES[id].photo, open(photo), W, H), 0, 0, W, H)
    early(scene.own, scene.rest, wall.canvas)
    return (kit.scene = { key, n, dy, scene, wall: wall.canvas, o: [o.left + o.width / 2, o.top + o.height / 2, o.width / 2], b: [b.left, b.top, b.width] })
  } finally {
    root.unmount()
    probe.remove()
  }
}
// Made ready while the visitor reads the page
export async function warmBack(id, quiet = idle) {
  if (reduced()) return
  const photo = await photoOf(id), lens = lensNow()
  while (!lens.lost && !lens.ready) await wait(40)
  await quiet()
  if (!lens.lost) lens.photo(PROGRAMMES[id].photo, open(photo))
  make(id, photo, lens, true)
  await quiet()
  await scenery(id, photo)
}
// Waits until the section of the home page has come and stands where the picture of it stands. Gives the link of the programme
async function landed({ n, dy, o }) {
  for (let i = 0, tries = 0, end = performance.now() + 5000; performance.now() < end;) {
    await frame()
    const section = document.querySelector('section[aria-labelledby="stay"]')
    if (!section || i++ < 2) continue
    if (i === 3) { leap(document.getElementById('opportunities').getBoundingClientRect().top + scrollY + dy); continue }
    if (+section.querySelector('.ui').style.opacity < 1 || +section.querySelector('.scene').style.opacity < 1) continue
    const opps = [...section.querySelectorAll('.opp')], g = opps[n].querySelector('.glass').getBoundingClientRect(), off = g.top + g.height / 2 - o[1]
    if (Math.abs(off) > 0.75 && tries++ < 6) { leap(scrollY + off); continue }
    const seen = opps.filter((a) => { const r = a.querySelector('.lens').getBoundingClientRect(); return r.bottom > innerHeight * 0.35 && r.top < innerHeight * 0.65 })
    if (seen.some((a) => !a.dataset.seen)) continue
    await Promise.race([Promise.all(seen.flatMap((a) => [...a.querySelectorAll('img')]).map((im) => im.decode().catch(() => {}))), wait(1200)])
    return opps[n]
  }
}
// go: changes the page. covered: the programme page is out of sight and can stop. keys: from the keyboard, so the focus goes back to the lens
export async function exit(id, go, covered, keys) {
  if (pass.on || pass.back) return
  if (reduced()) { go(); return }
  pass.back = id
  scroll.busy = true
  let s, gone = false
  const change = () => { if (!gone) { gone = true; go() } }
  try {
    const photo = await photoOf(id), lens = lensNow()
    if (!lens.done) lens.finish()
    const it = await scenery(id, photo)
    kit.scene = null // its pictures move now, the next time needs new ones
    s = build({ id, photo, scene: it.scene, o: it.o, b: it.b, wall: it.wall, W: width(), V: innerHeight, dpr: dprNow(), back: true })
    s.line.progress(1)
    s.look.glint = -9
    s.draw()
    css(s.box, { opacity: THERE, visibility: 'visible' })
    await taken(8)
    css(s.box, { opacity: '' })
    s.box.animate({ opacity: [0, 1] }, { duration: 140, easing: 'ease-out' }).finished.then(covered, () => {})
    s.runs.forEach((r) => r.play())
    gsap.to(s.line, { progress: 0, duration: s.line.duration() / RATE, ease: 'none' })
    await Promise.all(s.runs.map((r) => r.finished))
    change()
    const a = await landed(it)
    if (keys) a?.focus({ preventScroll: true })
    await frame()
    await s.box.animate({ opacity: [1, 0] }, { duration: 160, fill: 'both' }).finished
  } catch (e) { // whatever happens, the scroll leads back
    if (import.meta.env.DEV) console.error(e)
    change()
  }
  pass.back = null
  s?.kill()
  document.querySelectorAll('[data-there]').forEach((n) => delete n.dataset.there)
  scroll.busy = false
}
