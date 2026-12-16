// The trail. The camera rises from the hero until its photo is one stop on a map, and a louage drives off along the coast.
// The road winds past one large round photo for every reason to come. The last photo opens into the next section.
import { BENEFITS, HERO } from '../content.js'
import { along, build, drawClouds, drawMap } from './map.js'
import { gulls } from './life.js'
import { louage, TAU } from './sprites.js'

const N = BENEFITS.length
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const seg = (t, a, b) => clamp((t - a) / (b - a))
const mix = (a, b, t) => a + (b - a) * t
const ease = (t) => t * t * (3 - 2 * t)
const out = (t) => 1 - Math.pow(1 - t, 3)

// Scroll distance, in screens. hero: before anything moves, rise: up and to the first stop, leg: to the next stop,
// hold: a stop, swap: from its first photo to its second, open: the last photo fills the screen
const LONG = { hero: 0.08, rise: 1.5, leg: 0.95, hold: 0.3, swap: 0.45, open: 1 }
const HIGH = 0.62 // how small the map gets when the camera is at its highest

export const SEGS = []
{
  let at = 0
  const add = (k, i, beat) => { SEGS.push({ k, i, beat, a: at, b: at + LONG[k] }); at += LONG[k] }
  add('hero', 0)
  for (let i = 0; i < N; i++) { add(i ? 'leg' : 'rise', i); add('hold', i, 0); add('swap', i); add('hold', i, 1) }
  add('open', N - 1)
  SEGS.total = at
}
export const STOPS = SEGS.filter((s) => s.k === 'hold').map((s) => (s.a + s.b) / 2)
export const where = (p) => { const s = SEGS.find((x) => p <= x.b) || SEGS[SEGS.length - 1]; return { ...s, u: clamp((p - s.a) / (s.b - s.a)) } }
export const layout = (s) => build(s.W, s.vh, s.tall)

// Where the camera is, and how far the minibus has come. The point (fx, fy) of the map lies at (cx, cy) on the screen.
export function camera(s, p) {
  const { map: m } = s, { k, i, u, beat } = where(p), stop = m.stops[i + 1]
  const stand = (j) => m.nodes[j + 1].y - m.mid + m.v / 2, still = { cx: m.W / 2, cy: m.v / 2, fx: m.W / 2, s: 1, rot: 0 }
  if (k === 'hero' || k === 'rise') {
    const o = m.nodes[0], t = k === 'hero' ? 0 : u, up = ease(seg(t, 0, 0.5)), on = ease(seg(t, 0.4, 1))
    return {
      cx: mix(s.hx, m.W / 2, up), cy: mix(mix(s.hy, m.v * 0.46, up), m.v / 2, on), fx: mix(o.x, m.W / 2, on), fy: mix(o.y, stand(0), on), rot: 0,
      s: Math.exp(mix(mix(Math.log(s.hr / o.r), Math.log(HIGH), up), 0, on)), done: mix(m.stops[0][1], stop[0], ease(seg(t, 0.3, 1))),
    }
  }
  if (k === 'leg') {
    const e = ease(u), done = mix(m.stops[i][1], stop[0], e), far = Math.sin(Math.PI * e)
    return { ...still, fx: mix(m.W / 2, along(m, done).x, far * 0.22), fy: mix(stand(i - 1), stand(i), e), s: 1 - (m.tall ? 0.1 : 0.15) * far, rot: 0.035 * far * (i % 2 ? 1 : -1), done }
  }
  return { ...still, fy: stand(i), done: mix(stop[0], stop[1], k === 'swap' ? ease(u) : k === 'open' ? 1 : beat) }
}
// How far stop i is from its place on the screen, so its words travel with the map
export const drift = (s, p, i) => s.map.nodes[i + 1].y - s.map.mid + s.map.v / 2 - camera(s, p).fy

// Where a photo lies when it fills a circle
function fit(s, shot, x, y, r) {
  const q = s.ratio(shot[0]), w = Math.max(2 * r, 2 * r * q) * shot[3], h = w / q
  return [x - r + clamp(r - (shot[1] + s.mx * 0.012) * w, 2 * r - w, 0), y - r + clamp(r - (shot[2] + s.my * 0.012) * h, 2 * r - h, 0), w, h]
}
const round = (s, shot, x, y, r) => s.picture(shot[0], fit(s, shot, x, y, r))
// A dark rim for a photo, with a flat shadow like everything else on the map
function seat(g, x, y, r) {
  for (const [d, k, c] of [[0.045, 1.05, 'rgba(7,24,43,.2)'], [0, 1.045, '#07182b']]) { g.fillStyle = c; g.beginPath(); g.arc(x + r * d * 0.8, y + r * d, r * k, 0, TAU); g.fill() }
}

export function trail(s, p, now) {
  const { g, W, H, map: m, dpr } = s, c = camera(s, p), { k, i, u, beat } = where(p), cos = Math.cos(c.rot) * c.s, sin = Math.sin(c.rot) * c.s
  const point = (x, y) => [c.cx + (x - c.fx) * cos - (y - c.fy) * sin, c.cy + (x - c.fx) * sin + (y - c.fy) * cos]
  const dusk = i < N - 1 ? 0 : k === 'leg' ? seg(u, 0.12, 0.85) : 1, rise = k === 'rise' ? u : 1
  for (const b of [BENEFITS[i], BENEFITS[i + 1]]) b?.shots.forEach((x) => s.load(x[0], true))
  if (i === N - 1) s.load('roofs', true)

  const onMap = (draw) => { g.save(); g.translate(c.cx, c.cy); g.rotate(c.rot); g.scale(c.s, c.s); g.translate(-c.fx, -c.fy); draw(); g.restore() }
  const lean = Math.abs(sin) * W, y0 = c.fy - (c.cy + lean) / c.s - 4, y1 = c.fy + (H - c.cy + lean) / c.s + 4, life = s.still ? 0 : now
  onMap(() => drawMap(m, g, { y0, y1, now: life, dusk, done: c.done, dpr, metro: i === 1 && k === 'leg' ? seg(u, 0.1, 0.95) : 0 }))

  // how fast the minibus drives, 0 to 1, for the dust behind it
  const dt = Math.max(0.001, Math.min(0.1, now - (s.last ?? now)))
  s.speed = mix(s.speed || 0, clamp(Math.abs(c.done - (s.done ?? c.done)) / dt / (420 * m.u)), 1 - Math.exp(-dt * 7))
  s.last = now
  s.done = c.done

  const gone = k === 'open' ? seg(u, 0.05, 0.3) : 0
  const bus = () => {
    const q = along(m, c.done), z = (m.wide / 34) * c.s
    if (s.speed > 0.02 && !s.still) onMap(() => dust(g, m, c.done, s.speed * (1 - gone)))
    g.save()
    g.globalAlpha = 1 - gone
    g.translate(...point(q.x, q.y))
    g.rotate(q.a + c.rot)
    g.scale(z, z)
    louage(g, dusk, k === 'hold' && !s.still ? clamp(Math.sin(now * 7.5) * 3) * (1 - clamp(s.speed * 12)) : 0)
    g.restore()
  }
  if (rise < 0.32) bus() // it waits beside the photo, and shows as the photo gets smaller
  m.nodes.forEach((o, j) => {
    const [x, y] = point(o.x, o.y), b = BENEFITS[j - 1], n = j - 1, full = o.r * c.s
    if (y + full * 1.1 < 0 || y - full * 1.1 > H) return
    if (!j) return hero(s, rise, now, x, y, full)
    if (n === i && k === 'open') return open(s, u, x, y, full)
    const come = n !== i ? Number(n < i) : k === 'rise' || k === 'leg' ? seg(u, 0.5, 1) : 1, t = n !== i ? Number(n < i) : k === 'swap' ? u : k === 'hold' ? beat : 0
    const r = full * mix(0.74, 1, out(come)), busy = come < 1 ? come : t
    seat(g, x, y, r)
    s.drawLens(round(s, b.shots[0], x, y, r), round(s, b.shots[1], x, y, r), { x, y, r, r0: r, m: t, shade: 0, twist: 0.8 * (1 - ease(come)), span: mix(0.12, 1, ease(come)) * (1 - 0.4 * Math.sin(Math.PI * t) ** 2), rot: c.done * 0.0016, glint: busy > 0 && busy < 1 ? 1.2 - 2.4 * busy : -9 })
  })

  if (rise >= 0.32 && gone < 1) bus()
  if (!s.still && rise > 0.34 && k !== 'open') onMap(() => gulls(m, g, now, y0, y1, clamp(dusk * 2 - 1)))
  if (k === 'rise' || k === 'leg') drawClouds(m, g, c, point, life, dusk, dpr)
}

// Puffs of dust stay behind on the road, grow and fade
function dust(g, m, done, power) {
  const step = 26 * m.u
  for (let n = 0; n < 7; n++) {
    const at = (Math.floor(done / step) - n) * step, age = (done - at) / (7 * step), q = along(m, at - 34 * m.u), side = (Math.round(at / step) % 2 ? 1 : -1) * mix(5, 17, age) * m.u
    g.fillStyle = `rgba(255,246,222,${0.62 * (1 - age) * power})`
    g.beginPath()
    g.arc(q.x - Math.sin(q.a) * side, q.y + Math.cos(q.a) * side, mix(4, 15, age) * m.u, 0, TAU)
    g.fill()
  }
}

// The hero becomes the first photo on the map: its soft surroundings draw in, and the frame closes
function hero(s, u, now, x, y, r) {
  const { g } = s, i = s.hero.cur, h = HERO[i], shot = s.heroShot(i, s.still ? 1 : s.drift(now)), close = ease(seg(u, 0.04, 0.3)), k = r / s.hr, [X, Y, w, q] = s.cover(shot)
  const big = [x + (X - s.hx) * k, y + (Y - s.hy) * k, w * k, q * k], small = fit(s, [h.photo, ...h.f, 1.1], x, y, r), edge = Math.exp(mix(Math.log(Math.hypot(s.W, s.H) * 2.2), Math.log(r * 1.02), ease(seg(u, 0, 0.3))))
  seat(g, x, y, Math.max(r, u < 0.3 ? edge * 0.975 : 0))
  s.drawLens(s.picture(h.photo, big.map((v, n) => mix(v, small[n], close))), null, { x, y, r, r0: r, edge: u < 0.3 ? edge : 0, hem: 1 - 2.5 / edge, open: 1 - close, foot: 1 - seg(u, 0, 0.12), shade: 0, ...s.motion(now) })
}

// The last photo opens until it is the whole screen, and lies exactly like the photo of the next section
function open(s, u, x0, y0, r0) {
  const { W, H } = s, e = ease(seg(u, 0.12, 0.92)), x = mix(x0, W / 2, e), y = mix(y0, H / 2, e), r = mix(r0, Math.hypot(W, H) * 0.62, e), q = s.ratio('roofs'), w = Math.max(W, H * q), t = seg(u, 0.1, 0.62)
  if (u < 0.6) seat(s.g, x, y, r)
  const next = s.picture('roofs', [(W - w) / 2, (H - w / q) / 2, w, w / q])
  s.drawLens(round(s, BENEFITS[N - 1].shots[1], x, y, r), next, { x, y, r, r0: r, m: next ? t : 0, shade: 0, ...s.motion(0, t), glass: 1 - seg(u, 0.6, 0.9), frame: 1 - seg(u, 0.5, 0.85) })
}
