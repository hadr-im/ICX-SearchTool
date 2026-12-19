// The trail. The camera rises from the hero until its photo is one stop on a map, and a louage drives off along the coast.
// The road winds past one large round photo for every reason to come. A ring around each photo fills up
// while its words appear, and when it is full the minibus drives on. After the night it drives into the morning, to the photo
// of the committee, and the camera comes down into it: the way the trail began, backwards.
import { BENEFITS, COMMITTEE, HERO } from '../content.js'
import { along, build, drawClouds, drawMap } from './map.js'
import { gulls } from './life.js'
import { CREAM, INK, louage, TAU } from './sprites.js'

const N = BENEFITS.length
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const seg = (t, a, b) => clamp((t - a) / (b - a))
const mix = (a, b, t) => a + (b - a) * t
const ease = (t) => t * t * (3 - 2 * t)
const out = (t) => 1 - Math.pow(1 - t, 3)

// Scroll distance, in screens. hero: before anything moves, rise: up and to the first stop, leg: to the next stop,
// fill: the ring of a stop fills and its words appear, hold: they are there, swap: from its first photo to its second, if it has two,
// home: from the last stop to the photo of the committee and down into it, tell: its words appear, stay: they are there,
// leave: the committee fades and the programmes appear over it, in the same place
const LONG = { hero: 0.08, rise: 1.2, leg: 0.7, fill: 0.45, hold: 0.12, swap: 0.45, home: 1.3, tell: 0.4, stay: 0.12, leave: 0.75 }
const SOON = 0.1 // the ring starts a little before the camera has stopped
const HIGH = 0.62 // how small the map gets when the camera is at its highest
// The colour of the ring of each stop: the blue of the tiles, the green of the fields, the sea, warm stone, the sun, the lights of the night
const RING = ['#58b4d9', '#5ccf5a', '#37d6c4', '#ff9748', '#ffd84f', '#ff6ea6']

export const SEGS = []
{
  let at = 0
  const add = (k, i, beat) => { SEGS.push({ k, i, beat, a: at, b: at + LONG[k] }); at += LONG[k] }
  add('hero', 0)
  for (let i = 0; i < N; i++) { add(i ? 'leg' : 'rise', i); add('fill', i, 0); add('hold', i, 0); if (BENEFITS[i].shots[1]) { add('swap', i); add('hold', i, 1) } }
  add('home', N)
  add('tell', N)
  add('stay', N)
  add('leave', N)
  SEGS.total = at
}
export const STOPS = SEGS.filter((s) => s.k === 'hold' || s.k === 'stay').map((s) => (s.a + s.b) / 2)
const LANDED = ['tell', 'stay', 'leave'] // the camera is down at the committee
export const where = (p) => { const s = SEGS.find((x) => p <= x.b) || SEGS[SEGS.length - 1]; return { ...s, u: clamp((p - s.a) / (s.b - s.a)) } }
export const layout = (s) => build(s.W, s.vh, s.tall)
const drive = (k, u) => ease(k === 'rise' ? seg(u, 0.3, 1) : u) // how the minibus speeds up and slows down between two stops
// How far the words of stop n are, 0 to 1 for the first text and 1 to 2 for the second. Every photo has a ring of its own, which fills with its text.
const FILLS = SEGS.filter((s) => s.k === 'fill'), SWAPS = SEGS.filter((s) => s.k === 'swap')
export const told = (p, n) => { const a = FILLS[n], b = SWAPS.find((s) => s.i === n); return seg(p, a.a - SOON, a.b) + (b ? seg(p, b.a, b.b) : 0) }

// Where the camera is, and how far the minibus has come. The point (fx, fy) of the map lies at (cx, cy) on the screen.
// s.fall: 1, or less while the camera still comes down at the end of the opening (opening.js)
export function camera(s, p) { const c = view(s, p); c.s *= s.fall ?? 1; return c }
function view(s, p) {
  const { map: m } = s, { k, i, u, beat } = where(p), stop = m.stops[i + 1]
  const stand = (j) => m.nodes[j + 1].y - m.mid + m.v / 2, still = { cx: m.W / 2, cy: m.v / 2, fx: m.W / 2, s: 1, rot: 0 }
  if (k === 'hero' || k === 'rise') {
    const o = m.nodes[0], t = k === 'hero' ? 0 : u, up = ease(seg(t, 0, 0.5)), on = ease(seg(t, 0.4, 1))
    return {
      cx: mix(s.hx, m.W / 2, up), cy: mix(mix(s.hy, m.v * 0.46, up), m.v / 2, on), fx: mix(o.x, m.W / 2, on), fy: mix(o.y, stand(0), on), rot: 0,
      s: Math.exp(mix(mix(Math.log(s.hr / o.r), Math.log(HIGH), up), 0, on)), done: mix(m.stops[0][1], stop[0], drive('rise', t)),
    }
  }
  if (k === 'leg') {
    const e = ease(u), done = mix(m.stops[i][1], stop[0], e), far = Math.sin(Math.PI * e)
    return { ...still, fx: mix(m.W / 2, along(m, done).x, far * 0.22), fy: mix(stand(i - 1), stand(i), e), s: 1 - (m.tall ? 0.1 : 0.15) * far, rot: 0.035 * far * (i % 2 ? 1 : -1), done }
  }
  if (k === 'home' || LANDED.includes(k)) { // the rise, backwards: up and over to the photo, then down into it
    const o = m.nodes[N + 1], h = s.home, t = k === 'home' ? u : 1, on = ease(seg(t, 0, 0.58)), down = ease(seg(t, 0.46, 1))
    return {
      cx: mix(m.W / 2, h.x, down), cy: mix(mix(m.v / 2, m.v * 0.48, on), h.y, down), fx: mix(m.W / 2, o.x, on), fy: mix(stand(N - 1), o.y, on), rot: 0,
      s: Math.exp(mix(mix(0, Math.log(HIGH), ease(seg(t, 0, 0.5))), Math.log(h.r / o.r), down)), done: mix(m.stops[N][1], stop[0], ease(seg(t, 0, 0.7))),
    }
  }
  return { ...still, fy: stand(i), done: mix(stop[0], stop[1], k === 'swap' ? ease(u) : beat) }
}
// How far stop i is from its place on the screen, so its words travel with the map
export const drift = (s, p, i) => s.map.nodes[i + 1].y - s.map.mid + s.map.v / 2 - camera(s, p).fy

// Where a photo lies when it fills a circle
export function fit(s, shot, x, y, r) {
  const q = s.ratio(shot[0]), w = Math.max(2 * r, 2 * r * q) * shot[3], h = w / q
  return [x - r + clamp(r - (shot[1] + s.mx * 0.012) * w, 2 * r - w, 0), y - r + clamp(r - (shot[2] + s.my * 0.012) * h, 2 * r - h, 0), w, h]
}
export const round = (s, shot, x, y, r) => s.picture(shot[0], fit(s, shot, x, y, r))
export const PLAIN = { frame: 0, glass: 0, shade: 0 } // on the map a photo is just a photo, without the frame and the vignette of the hero
// A dark rim for a photo, with a flat shadow like everything else on the map
export function seat(g, x, y, r, rim) {
  for (const [d, c] of [[rim, 'rgba(7,24,43,.2)'], [0, INK]]) { g.fillStyle = c; g.beginPath(); g.arc(x + d * 0.6, y + d * 0.8, r + rim, 0, TAU); g.fill() }
}
// The ring in the rim, in the colour of a stop. full: how much of this stop has been seen, 0 to 1. It lights up once when it closes.
export function ring(s, color, x, y, r, rim, full, now, alpha = 1, closed = -9) {
  const { g } = s, w = rim * 0.38, R = r + rim * 0.5, a = -TAU / 4, b = a + TAU * full, age = (now - closed) / 0.8
  if (alpha <= 0 || R < 8) return
  const arc = (from, to, c, width = w, q = R) => { g.strokeStyle = c; g.lineWidth = width; g.beginPath(); g.arc(x, y, q, from, to); g.stroke() }
  g.save()
  g.lineCap = 'round'
  g.globalAlpha = alpha
  arc(0, TAU, 'rgba(251,243,226,.2)')
  if (full > 0) arc(a, b, color)
  if (full > 0 && full < 1) for (const [k, c] of [[1.5, color + '59'], [0.85, CREAM]]) { g.fillStyle = c; g.beginPath(); g.arc(x + Math.cos(b) * R, y + Math.sin(b) * R, w * k, 0, TAU); g.fill() }
  if (age > 0 && age < 1 && full === 1 && !s.still) {
    g.globalAlpha = alpha * (1 - age)
    arc(0, TAU, CREAM)
    arc(0, TAU, color, w * (1 - age), r + rim + out(age) * rim * 2.6)
  }
  g.restore()
}

export function trail(s, p, now) {
  if (LANDED.includes(where(p).k)) return s.drawHome(now)
  const { g, W, H, map: m, dpr } = s, c = camera(s, p), { k, i, u, beat } = where(p), rim = m.rim * c.s, cos = Math.cos(c.rot) * c.s, sin = Math.sin(c.rot) * c.s
  const point = (x, y) => [c.cx + (x - c.fx) * cos - (y - c.fy) * sin, c.cy + (x - c.fx) * sin + (y - c.fy) * cos]
  const home = k === 'home', dusk = home ? 1 - seg(u, 0.06, 0.6) : i < N - 1 ? 0 : k === 'leg' ? seg(u, 0.12, 0.85) : 1, rise = k === 'rise' ? u : home ? 1 - u : 1 // how far the camera is from a photo that fills the screen
  for (const b of [BENEFITS[i], BENEFITS[i + 1]]) b?.shots.forEach((x) => s.load(x[0], true))
  if (i >= N - 1) s.load(COMMITTEE.photo, true)

  const onMap = (draw) => { g.save(); g.translate(c.cx, c.cy); g.rotate(c.rot); g.scale(c.s, c.s); g.translate(-c.fx, -c.fy); draw(); g.restore() }
  const lean = Math.abs(sin) * W, y0 = c.fy - (c.cy + lean) / c.s - 4, y1 = c.fy + (H - c.cy + lean) / c.s + 4, life = s.still ? 0 : now
  onMap(() => drawMap(m, g, { y0, y1, now: life, dusk, done: c.done, dpr, leg: i === 1 && k === 'leg' ? u : 0 }))

  // how fast the minibus drives, 0 to 1, for the dust behind it
  const dt = Math.max(0.001, Math.min(0.1, now - (s.last ?? now)))
  s.speed = mix(s.speed || 0, clamp(Math.abs(c.done - (s.done ?? c.done)) / dt / (420 * m.u)), 1 - Math.exp(-dt * 7))
  s.last = now
  s.done = c.done
  s.closed ??= {} // when each ring became full

  const bus = () => {
    const q = along(m, c.done), z = (m.wide / 34) * c.s
    if (s.speed > 0.02 && !s.still) onMap(() => dust(g, m, c.done, s.speed))
    g.save()
    g.translate(...point(q.x, q.y))
    g.rotate(q.a + c.rot)
    g.scale(z, z)
    louage(g, dusk, (k === 'hold' || k === 'fill') && !s.still ? clamp(Math.sin(now * 7.5) * 3) * (1 - clamp(s.speed * 12)) : 0)
    g.restore()
  }
  if (rise < 0.32) bus() // it waits beside the photo, and shows as the photo gets smaller
  m.nodes.forEach((o, j) => {
    const [x, y] = point(o.x, o.y), b = BENEFITS[j - 1], n = j - 1, full = o.r * c.s
    if (y + full * 1.1 < 0 || y - full * 1.1 > H) return
    if (!j) return lift(s, rise, now, x, y, full, rim, heroAt(s, now))
    if (n === N) return lift(s, home ? rise : 1, now, x, y, full, rim, homeAt(s, now))
    const come = n !== i ? Number(n < i) : k === 'rise' || k === 'leg' ? seg(u, 0.5, 1) : 1, t = n !== i ? Number(n < i) : k === 'swap' ? ease(seg(u, 0, 0.5)) : k === 'hold' ? beat : 0, size = mix(0.74, 1, out(come)), r = full * size
    seat(g, x, y, r, rim * size)
    s.drawPhoto(round(s, b.shots[0], x, y, r), b.shots[1] && round(s, b.shots[1], x, y, r), { x, y, r, r0: r, m: t, ...PLAIN, twist: 0.8 * (1 - ease(come)) })
    const seen = told(p, n)
    b.shots.forEach((_, j) => { // the ring of the second photo starts empty, while the first one fades
      const full = clamp(seen - j), id = n + '.' + j
      if (full < 1) s.closed[id] = null; else s.closed[id] ??= now
      if (!j || seen > 1) ring(s, RING[n], x, y, r, rim * size, full, now, !j && b.shots[1] ? 1 - seg(seen, 1, 1.16) : 1, s.closed[id])
    })
  })

  if (rise >= 0.32) bus()
  if (!s.still && rise > 0.34) onMap(() => gulls(m, g, now, y0, y1, clamp(dusk * 2 - 1)))
  if (k === 'rise' || k === 'leg' || home) drawClouds(m, g, c, point, life, dusk, dpr)
}

// Puffs of dust stay behind on the road, grow and fade
export function dust(g, m, done, power) {
  const step = 26 * m.u
  for (let n = 0; n < 7; n++) {
    const at = (Math.floor(done / step) - n) * step, age = (done - at) / (7 * step), q = along(m, at - 34 * m.u), side = (Math.round(at / step) % 2 ? 1 : -1) * mix(5, 17, age) * m.u
    g.fillStyle = `rgba(255,246,222,${0.62 * (1 - age) * power})`
    g.beginPath()
    g.arc(q.x - Math.sin(q.a) * side, q.y + Math.cos(q.a) * side, mix(4, 15, age) * m.u, 0, TAU)
    g.fill()
  }
}

// The two photos that also fill the screen: the hero and the one of the committee. rect: where the photo lies when it does, at: its lens there
const heroAt = (s, now) => { const i = s.hero.cur, h = HERO[i]; return { key: h.photo, f: h.f, rect: s.cover(s.heroShot(i, s.still ? 1 : s.drift(now))), at: { x: s.hx, y: s.hy, r: s.hr } } }
const homeAt = (s) => ({ key: COMMITTEE.photo, f: s.homeShot.f, rect: s.homeRect(), at: s.home, floor: s.home.floor })
// floor: the lens stands at the side, so the photo waits at its place until its surroundings are almost gone, or it would not reach the other edge.
// Between the whole screen (u = 0) and a round photo on the map (u = 1): its soft surroundings draw in, and its frame goes
// mood: { glass, foot, night } to soften the blur, the floor and its colour, for a page with a look of its own; span and glint draw its frame in
export function lift(s, u, now, x, y, r, rim, { key, f, rect: [X, Y, w, q], at, floor, mood = {} }) {
  const close = ease(seg(u, floor ? 0.18 : 0.04, 0.3)), k = r / at.r, big = floor ? [X, Y, w, q] : [x + (X - at.x) * k, y + (Y - at.y) * k, w * k, q * k], small = fit(s, [key, ...f, 1.1], x, y, r), edge = Math.exp(mix(Math.log(Math.hypot(s.W, s.H) * 2.2), Math.log(r * 1.02), ease(seg(u, 0, 0.3))))
  seat(s.g, x, y, Math.max(r, u < 0.3 ? edge * 0.975 : 0), mix(edge * 0.045, rim, ease(seg(u, 0.05, 0.3))))
  s.drawLens(s.picture(key, big.map((v, n) => mix(v, small[n], close))), null, { x, y, r, r0: r, edge: u < 0.3 ? edge : 0, hem: 1 - 2.5 / edge, open: 1 - close, foot: (1 - (floor ? seg(u, 0.13, 0.24) : seg(u, 0, 0.12))) * (mood.foot ?? 1), ...(floor && { floor }), ...(mood.night && { night: mood.night }), shade: 0, ...s.motion(now), ...(mood.span != null && { span: mood.span, glint: mood.glint }), glass: (1 - close) * (mood.glass ?? 1), frame: 1 - seg(u, 0.03, 0.2) })
}
