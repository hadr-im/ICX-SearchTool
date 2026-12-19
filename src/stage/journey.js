// The film of a programme page, on one canvas. Its photo stands in a gold lens beside the words, like the committee at the end
// of the home page. As you scroll, the surroundings of the photo draw into the lens and it becomes the first step on the map
// of the way in (airport.js). A louage drives from step to step, a ring fills at each one while its words appear, and at the
// last step the camera goes down into its photo, which stays behind the open opportunities.
import { PHOTOS, src } from '../photos.js'
import { STEPS } from '../content.js'
import { Lens } from './lens.js'
import { Stage } from './Stage.js'
import { PLAIN, dust, fit, lift, ring, round, seat } from './trail.js'
import { along } from './map.js'
import { aloft, drawSky, drawWay, flight, plan, prepare } from './airport.js'
import { louage } from './sprites.js'

const N = STEPS.length
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const seg = (t, a, b) => clamp((t - a) / (b - a))
const mix = (a, b, t) => a + (b - a) * t
const ease = (t) => t * t * (3 - 2 * t)
const out = (t) => 1 - Math.pow(1 - t, 3)

// Scroll distance, in screens. cover: before anything moves, rise: the cover becomes the first step, leg: to the next step,
// fill: its ring fills and its words appear, hold: they are there, dive: down into the photo of the last step
const LONG = { cover: 0.06, rise: 1, leg: 0.7, fill: 0.45, hold: 0.12, dive: 1.1 }
const SOON = 0.1 // the ring starts a little before the camera has stopped
export const SEGS = []
{
  let at = 0
  const add = (k, i) => { SEGS.push({ k, i, a: at, b: at + LONG[k] }); at += LONG[k] }
  add('cover', 0)
  for (let i = 0; i < N; i++) { add(i ? 'leg' : 'rise', i); add('fill', i); add('hold', i) }
  add('dive', N - 1)
  SEGS.total = at
}
export const STOPS = SEGS.filter((s) => s.k === 'hold').map((s) => (s.a + s.b) / 2)
export const where = (p) => { const s = SEGS.find((x) => p <= x.b) || SEGS[SEGS.length - 1]; return { ...s, u: clamp((p - s.a) / (s.b - s.a)) } }
const FILLS = SEGS.filter((s) => s.k === 'fill'), LAST = SEGS.find((s) => s.k === 'leg' && s.i === N - 1)
// How far the words of step n are, 0 to 1. The ring of its lens fills with them.
export const told = (p, n) => seg(p, FILLS[n].a - SOON, FILLS[n].b)
// How far the flight has come: it flies through the clouds while the camera drives to the last step, and lands while the ring fills
const flown = (p) => seg(p, LAST.a, FILLS[N - 1].b)

// Where a photo lies when it fills the screen with its focus point in a lens at `at`. H: how far down it reaches
const spread = (W, shot, at, H, mx = 0, my = 0) => {
  const r = PHOTOS[shot[0]].r, w = Math.max(W, H * r) * shot[3], q = w / r
  return [clamp(at.x - shot[1] * w - mx * 14, W - w, 0), clamp(at.y - shot[2] * q - my * 10, H - q, 0), w, q]
}
// The cover of a page W × H (H: the height of the stage): its lens beside the words, or above them on a phone (top: where the
// words begin there), and where its photo lies. The way in from the opportunities uses it too, before the page exists.
export function cover(W, H, top, shot, mx = 0, my = 0) {
  const v = Math.min(H, innerHeight), tall = W / H < 0.85, t = top || v * 0.56, r = tall ? clamp((t - 76) / 2 - 10, 40, W * 0.42) : Math.min(v * 0.38, W * 0.23)
  const home = { x: tall ? W / 2 : W * 0.74, y: tall ? (76 + t) / 2 : v * 0.52, r, floor: tall ? (76 + t) / 2 + r * 1.3 : v + r * 0.1 }
  return { home, rect: spread(W, shot, home, tall ? home.y + home.r * 1.4 : H, mx, my) }
}
// Everything `lift` needs to draw the cover, the same for the page and for the way in from the opportunities
export function coverLook(W, H, top, shot, color, mx = 0, my = 0) {
  const { home: h, rect } = cover(W, H, top, shot, mx, my), c = color.match(/\w\w/g).map((x) => parseInt(x, 16) / 255), night = [0.034, 0.024, 0.018].map((b, n) => b + c[n] * 0.06)
  return { key: shot[0], f: [shot[1], shot[2]], rect, at: h, floor: h.floor, mood: { glass: 0.38, foot: W / H < 0.85 ? 0.9 : 0.5, night } }
}
// How the lens draws it, without its gold frame
export const bare = ({ at: o, floor, mood }) => ({ x: o.x, y: o.y, r: o.r, r0: o.r, edge: 1e5, open: 1, foot: mood.foot, floor, night: mood.night, shade: 0, glass: mood.glass, frame: 0 })
// The width of the cover photo a page asks for, so the way in can fetch the same file first
export const coverWidth = (W, H, shot, dpr) => { const need = Math.max(W, H * PHOTOS[shot[0]].r) * dpr * 1.15; return W / H < 0.85 || need < 2500 ? 1920 : Math.min(3840, need) } // (the largest file takes four times the memory, and nobody sees the difference on a normal screen)

// Opens a photo away from the animation (as in Stage.js)
const unpack = (im, size) => fetch(im.src, { cache: 'force-cache' }).then((r) => r.blob()).then((file) => createImageBitmap(file, size)).catch(() => createImageBitmap(im, size))

export class Journey {
  // shots: [photo, focus x, focus y, zoom] for every step. The first is the photo of the programme, the last fills the screen at the end.
  // given: { lens, photo } from the way in (cover.js): its lens, ready, and the photo of the cover, open and on the graphics card.
  // { hush } while the opening plays: the page loads what it needs first, and calls `rest` when the camera has landed
  constructor(cv, shots, color, given) {
    this.cv = cv
    this.g = cv.getContext('2d', { alpha: false })
    this.low = {}
    this.hi = {}
    if (given?.photo) this.hi[shots[0][0]] = Object.assign(given.photo, { ok: true, done: Promise.resolve() })
    this.soft = {}
    this.closed = {}
    this.dpr = Math.min(devicePixelRatio || 1, 2)
    this.slow = 0
    this.mx = this.my = this.tx = this.ty = 0
    this.shots = shots
    this.color = color
    this.dirty = true
    try { this.lens = given?.lens && !given.lens.lost ? given.lens : new Lens(given?.hush) } catch { this.lens = null }
    this.resize()
    if (!given?.hush) this.rest()
  }

  // The photo of the cover first, then the others one at a time, and the pictures of the map
  async rest() {
    const pause = (ms = 60) => new Promise((r) => setTimeout(r, ms)), [first, ...others] = this.shots.map((s) => s[0])
    await Promise.race([this.load(first, true), pause(2500)])
    await this.calm // coming from the opportunities: the rest waits until their lens has faded into the cover
    for (const k of others) { await this.load(k); await pause() }
    await prepare(this.map, this.dpr, () => pause(12))
    for (const k of others) { await this.load(k, true); await pause() }
  }

  load(k, big) {
    const set = big ? this.hi : this.low
    if (set[k]) return set[k].done
    const im = (set[k] = new Image()), full = Math.max(this.W, this.H * PHOTOS[k].r) * this.dpr
    im.decoding = 'async'
    // the first and the last fill the screen, the others a circle
    const first = k === this.shots[0][0], need = first || k === this.shots[N - 1][0] ? full * 1.15 : Math.min(1920, this.map.r * 2.3 * this.dpr * Math.max(1, PHOTOS[k].r))
    im.src = src(k, big ? (first ? coverWidth(this.W, this.H, this.shots[0], this.dpr) : Math.min(this.tall ? 1920 : 3840, need)) : 960)
    const most = Math.min(2560, Math.round(full * 1.1))
    return (im.done = (this.lens ? new Promise((yes, no) => { im.onload = yes; im.onerror = no }) : im.decode()).then(async () => {
      im.bits = this.lens ? await unpack(im, im.naturalWidth > most ? { resizeWidth: most, resizeHeight: Math.round(most / (im.naturalWidth / im.naturalHeight)), resizeQuality: 'high' } : {}) : null
      im.ok = true
      if (im.bits && (big || !this.hi[k]?.ok)) this.lens.photo(k, im.bits)
      if (!big) this.soft[k] = true
      this.dirty = true
    }).catch(() => { setTimeout(() => delete set[k], 4000) }))
  }

  resize() {
    const w = this.cv.clientWidth, h = this.cv.clientHeight
    if (!w || !h) return
    this.W = w
    this.H = h
    this.cv.width = Math.round(w * this.dpr)
    this.cv.height = Math.round(h * this.dpr)
    this.tall = w / h < 0.85
    this.vh = Math.min(h, innerHeight)
    this.dirty = true
    const size = [w, h, this.vh].join() // a lower resolution keeps the map
    if (this.size !== size) { this.map = plan(w, this.vh, this.tall); this.kept = null }
    this.size = size
    const o = this.home
    Object.assign(this, { hx: o.x, hy: o.y, hr: o.r })
  }

  // ---------- where things are ----------
  // The lens of the cover stands beside the words, or above them on a phone (top: where the words begin there, measured by the page)
  get home() { return cover(this.W, this.H, this.top, this.shots[0]).home }
  spread(shot, at, H) { return spread(this.W, shot, at, H, this.mx, this.my) }
  // The cover is softer than the home page: a lighter blur, and it darkens to a warm black with a little of the programme colour, not to the night blue
  get coverAt() { return coverLook(this.W, this.H, this.top, this.shots[0], this.color, this.mx, this.my) }
  get deep() { return Math.hypot(this.W, this.H) * 0.56 } // the lens of the last photo at the end of the dive: its edge just past the corners

  // The point (fx, fy) of the map lies at (cx, cy) on the screen. done: how far the minibus has come.
  // The steps stand in a row, so the camera travels sideways, as if the page scrolled to the right.
  // fall: 1, or less while the camera still comes down at the end of the opening (opening.js)
  camera(p) { const c = this.view(p); c.s *= this.fall ?? 1; return c }
  view(p) {
    const m = this.map, { k, i, u } = where(p), stand = (j) => m.nodes[j].x - m.L + m.W / 2, still = { cx: m.W / 2, cy: m.v / 2, fy: m.v / 2, s: 1, rot: 0 }
    if (k === 'cover' || k === 'rise') { // the cover lens settles into its place on the map, and the camera breathes out a little on the way
      const o = m.nodes[0], h = this.home, t = k === 'cover' ? 0 : u, e = ease(seg(t, 0.12, 1))
      return { cx: mix(h.x, m.W / 2, e), cy: mix(h.y, m.v / 2, e), fx: mix(o.x, stand(0), e), fy: mix(o.y, m.v / 2, e), rot: 0, s: Math.exp(mix(Math.log(h.r / o.r), 0, e)) * (1 - 0.16 * Math.sin(Math.PI * e)), done: m.stops[0] }
    }
    if (k === 'leg') { // it follows the minibus, and rises a little on the way, more under the flight to the last step
      const e = ease(u), done = mix(m.stops[i - 1], m.stops[i], e), far = Math.sin(Math.PI * e), up = i === N - 1 ? (m.tall ? 0.14 : 0.2) : m.tall ? 0.08 : 0.12
      return { ...still, fx: mix(stand(i - 1), stand(i), e), s: 1 - up * far, rot: 0.012 * far * (i % 2 ? 1 : -1), done }
    }
    if (k === 'dive') { // down into the last photo until it fills the screen
      const o = m.nodes[N - 1], e = ease(u)
      return { cx: mix(m.L, m.W / 2, e), cy: mix(m.mid, m.v / 2, e), fx: o.x, fy: o.y, rot: 0, s: Math.exp(Math.log(this.deep / o.r) * ease(seg(u, 0.05, 1))), done: m.stops[N - 1] }
    }
    return { ...still, fx: stand(i), done: m.stops[i] }
  }
  // How far step i is from its place on the screen, so its words travel with the map: [x, y]
  drift(p, i) {
    const c = this.camera(p), o = this.map.nodes[i], dx = o.x - c.fx, dy = o.y - c.fy, cos = Math.cos(c.rot) * c.s, sin = Math.sin(c.rot) * c.s
    return [c.cx + dx * cos - dy * sin - this.map.L, c.cy + dx * sin + dy * cos - o.y]
  }

  // ---------- frame ----------
  render(now, p) {
    this.mx += (this.tx - this.mx) * 0.07
    this.my += (this.ty - this.my) * 0.07
    const { g, W, H, map: m, dpr } = this, { k, i, u } = where(p), c = this.camera(p), rim = m.rim * c.s, cos = Math.cos(c.rot) * c.s, sin = Math.sin(c.rot) * c.s
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.globalAlpha = 1
    const point = (x, y) => [c.cx + (x - c.fx) * cos - (y - c.fy) * sin, c.cy + (x - c.fx) * sin + (y - c.fy) * cos]
    const onMap = (draw) => { g.save(); g.translate(c.cx, c.cy); g.rotate(c.rot); g.scale(c.s, c.s); g.translate(-c.fx, -c.fy); draw(); g.restore() }
    const rise = k === 'cover' ? 0 : k === 'rise' ? u : 1, dive = k === 'dive' ? u : 0, life = this.still ? 0 : now
    this.at = null
    for (const n of [i, i + 1]) if (this.shots[n]) this.load(this.shots[n][0], true)

    // the map, unless a photo covers the whole screen
    if (rise > 0.04 && dive < 0.86) {
      const lean = Math.abs(Math.sin(c.rot)), y0 = c.fy - (c.cy + lean * W) / c.s - 4, y1 = c.fy + (H - c.cy + lean * W) / c.s + 4, x0 = c.fx - (c.cx + lean * H) / c.s - 4, x1 = c.fx + (W - c.cx + lean * H) / c.s + 4
      onMap(() => drawWay(m, g, { x0, x1, y0, y1, now: life, done: c.done, dpr }))
    }
    // the plane: on the runway it lies under the photos, in the air over everything
    const fly = flown(p), up = aloft(fly) > 0
    if (fly > 0 && !up && dive < 0.86) flight(m, g, c, point, fly, this.color, dpr)
    // how fast the minibus drives, for the dust behind it
    const dt = Math.max(0.001, Math.min(0.1, now - (this.last ?? now)))
    this.speed = mix(this.speed || 0, clamp(Math.abs(c.done - (this.done ?? c.done)) / dt / (420 * m.u)), 1 - Math.exp(-dt * 7))
    this.last = now
    this.done = c.done
    const bus = () => {
      const q = along(m, c.done), z = (m.wide / 34) * c.s
      if (this.speed > 0.02 && !this.still) onMap(() => dust(g, m, c.done, this.speed))
      g.save()
      g.translate(...point(q.x, q.y))
      g.rotate(q.a + c.rot)
      g.scale(z, z)
      louage(g, 0, (k === 'hold' || k === 'fill') && !this.still ? clamp(Math.sin(now * 7.5) * 3) * (1 - clamp(this.speed * 12)) : 0)
      g.restore()
    }
    const under = rise < 0.32 || dive > 0.3 // it waits beside the photo, and shows as the photo gets smaller
    if (under) bus()
    m.nodes.forEach((o, j) => {
      const [x, y] = point(o.x, o.y), full = o.r * c.s, shot = this.shots[j]
      if (y + full * 1.2 < 0 || y - full * 1.2 > H || x + full * 1.2 < 0 || x - full * 1.2 > W) return
      if (!j) this.at = { x, y, r: full }
      if (!j && !rise && this.resting(now)) return
      if (!j && rise < 1) { lift(this, rise, now, x, y, full, rim, this.coverAt); if (rise > 0.3) this.ringAt(p, j, x, y, full, rim, now, seg(rise, 0.3, 0.5)); return }
      if (j === N - 1 && dive > 0) return this.down(p, dive, now, x, y, full, rim)
      const come = j < i || (j === i && k !== 'leg') ? 1 : j === i ? seg(u, 0.5, 1) : 0, size = mix(0.74, 1, out(come)), r = full * size
      seat(g, x, y, r, rim * size)
      this.drawPhoto(round(this, shot, x, y, r), null, { x, y, r, r0: r, m: 0, ...PLAIN, twist: 0.8 * (1 - ease(come)) })
      this.ringAt(p, j, x, y, r, rim * size, now)
    })
    if (!under) bus()
    if (k === 'rise' || k === 'leg') drawSky(m, g, c, point, life, dpr)
    if (fly > 0 && up) flight(m, g, c, point, fly, this.color, dpr)
  }

  // While the cover stands still its photo is kept as a picture and only the gold frame is drawn again: the soft sides are heavy for a small graphics card
  resting(now) {
    const { g, W, H, dpr, lens } = this, c = this.coverAt, o = c.at, key = this.shots[0][0]
    if (!lens || lens.lost) return false
    const id = [W, H, dpr, o.x, o.y, o.r, this.mx.toFixed(3), this.my.toFixed(3), !!this.hi[key]?.ok].join(), k = (this.stood ??= {})
    if (k.id !== id) { k.id = id; k.full = false; return false }
    if (!k.full) {
      k.cv ??= document.createElement('canvas')
      k.cv.width = Math.round(W * dpr)
      k.cv.height = Math.round(H * dpr)
      this.g = k.cv.getContext('2d')
      this.g.setTransform(dpr, 0, 0, dpr, 0, 0)
      this.drawLens(this.picture(key, c.rect), null, { ...bare(c) })
      this.g = g
      k.full = true
    }
    g.drawImage(k.cv, 0, 0, W, H)
    lens.size(W, H, dpr)
    lens.draw(g, { x: o.x, y: o.y, r: o.r, r0: o.r, ...this.motion(now) })
    return true
  }

  // the ring of a step, in the colour of the programme. It lights up once when it closes.
  ringAt(p, j, x, y, r, rim, now, alpha = 1) {
    const full = told(p, j)
    if (full < 1) this.closed[j] = null; else this.closed[j] ??= now
    ring(this, this.color, x, y, r, rim, full, now, alpha, this.closed[j])
  }

  // Down into the last photo: as the camera comes close, the photo reaches past its circle and covers the map, then the screen
  down(p, t, now, x, y, r, rim) {
    const { W, H, vh: v } = this, shot = this.shots[N - 1], at = { x: W / 2, y: v / 2, r: this.deep }, open = ease(seg(t, 0.3, 0.85)), k = r / at.r, whole = this.spread(shot, at, H)
    const big = [x + (whole[0] - at.x) * k, y + (whole[1] - at.y) * k, whole[2] * k, whole[3] * k], small = fit(this, shot, x, y, r), rect = big.map((q, n) => mix(small[n], q, open))
    // the photo opens as a circle that never reaches past its own edges, where it would show a mirror of itself
    const [l, t_, w, h] = rect, inside = Math.min(l > 0 ? x - l : 1e9, l + w < W ? l + w - x : 1e9, t_ > 0 ? y - t_ : 1e9, t_ + h < H ? t_ + h - y : 1e9)
    const edge = open > 0 ? Math.min(Math.exp(mix(Math.log(r * 1.02), Math.log(Math.hypot(W, H) * 2.2), open)), Math.max(r * 1.02, inside)) : 0
    seat(this.g, x, y, r, rim * (1 - open))
    this.drawLens(this.picture(shot[0], rect), null, { x, y, r, r0: r, edge, hem: 1 - 2.5 / Math.max(edge, 3), open, foot: 0, shade: 0, glass: open, frame: 0, ...this.motion(now) })
    this.ringAt(p, N - 1, x, y, r, rim, now, 1 - seg(t, 0, 0.25))
  }

  // Give up resolution before giving up frames
  pace(ms) {
    this.slow = clamp(this.slow + (ms > 21 ? 1 : -0.4), 0, 40)
    if (this.slow > 28 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.25); this.slow = 0; this.resize() }
  }
}
// The lens, the photos and the frame are drawn exactly as on the home page
for (const k of ['drawLens', 'drawPhoto', 'picture', 'sharp', 'ratio', 'motion', 'mend']) Journey.prototype[k] = Stage.prototype[k]
