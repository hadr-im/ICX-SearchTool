// Side streets, in the town and at night. Each runs between two roundabouts, so cars drive up one side and come back on the other.
// They never enter the road of the minibus. All sizes are for u = 1.
import { CREAM, LEAF, LEAF2, TAU, dot } from './palette.js'

export const EDGE = 23 // from the middle of a street to the outside of its pavement
const HALF = 14, LANE = 7, TURN = 16 // half of the street, the middle of a lane, the circle cars drive around a roundabout
const ROOM = 30 // of a roundabout
const STONE = ['#f3dfb4', '#f3dfb4', '', '', '', '', '#e3c592'], TAR = '#34495f'

// Where the streets run. wants: [zone, y, side], side -1 is from the road to the left, 1 to the right.
// ok: is there room at (x, y)? A street goes on as long as there is.
export function lay(m, roll, wants, ok) {
  const { W, u, wide } = m, step = 8 * u
  m.streets = []
  for (const [zone, y0, side] of wants) {
    const door = m.pts.reduce((a, p) => { const d = Math.abs(p[1] - y0); return d < a[0] ? [d, p] : a }, [1e9])[1], wave = roll() * TAU
    const y = (x) => y0 + Math.sin((x - door[0]) / (150 * u) + wave) * 3 * u
    let near = door[0] + side * (wide / 2 + (ROOM + 6) * u), far, tries = 0
    while (!ok(near, y(near), ROOM * u) && tries++ < 24) near += side * step
    if (tries >= 24) continue
    for (far = near; ok(far + side * step, y(far + side * step), ROOM * u) && far > -0.64 * W && far < 1.6 * W;) far += side * step
    const len = Math.abs(far - near)
    if (len < 130 * u) continue
    const a = Math.min(near, far), b = Math.max(near, far), path = new Path2D(), link = new Path2D(), pts = []
    for (let x = a; x < b; x += step) path.lineTo(x, y(x))
    path.lineTo(b, y(b))
    link.moveTo(near - side * 23 * u, y(near)); link.lineTo(door[0], door[1]) // from the roundabout to the road

    // the way of the cars: left on the upper lane, around, right on the lower lane, and around again
    const add = (X, Y) => { const q = pts[pts.length - 1]; pts.push([X, Y, q ? q[2] + Math.hypot(X - q[0], Y - q[1]) : 0]) }, in_ = TURN * 0.86 * u
    const around = (x, from) => { for (let k = 0; k <= 20; k++) { const t = from - (k / 20) * (TAU * 5) / 6; add(x + Math.cos(t) * TURN * u, y(x) + Math.sin(t) * TURN * u) } }
    for (let x = b - in_; x > a + in_; x -= step) add(x, y(x) - LANE * u)
    around(a, -TAU / 12)
    for (let x = a + in_; x < b - in_; x += step) add(x, y(x) + LANE * u)
    around(b, (TAU * 5) / 12)
    const total = pts[pts.length - 1][2], night = zone === 6, n = Math.max(2, Math.round(total / ((night ? 125 : 165) * u)))
    const cars = Array.from({ length: n }, (_, i) => ({ d: ((i + (roll() - 0.5) * 0.45) / n) * total, look: roll() < 0.3 ? 1 : 2 + Math.floor(roll() * 6) })) // 1: a taxi
    const posts = []
    for (let d = 40 * u, k = 0; d < len - 20 * u; d += (night ? 62 : 84) * u, k++) { const x = near + side * d, s = k % 2 ? 1 : -1; posts.push({ x, y: y(x) + s * (HALF + 4) * u, s }) }
    m.streets.push({ zone, side, near, far, len, y, a, b, path, link, pts, total, cars, posts, top: y0 - 40 * u, low: y0 + 40 * u, speed: (night ? 34 : 40) * u })
  }
}
// How far (x, y) is from the middle of the nearest street
export const streetAt = (m, x, y) => m.streets.reduce((d, s) => Math.min(d, Math.hypot(Math.max(0, s.a - x, x - s.b), y - s.y(Math.max(s.a, Math.min(s.b, x))))), 1e9)

const seen = (m, y0, y1) => m.streets.filter((s) => s.low > y0 && s.top < y1)

// again: a second time, faintly, over the dark
export function drawStreets(m, g, y0, y1, again) {
  const { u } = m, list = seen(m, y0, y1)
  if (!list.length) return
  const stroke = (path, c, w) => { g.strokeStyle = c; g.lineWidth = w * u; g.stroke(path) }
  g.lineCap = 'round'
  for (const s of list) {
    if (!again) {
      g.save(); g.translate(3 * u, 4 * u); stroke(s.path, 'rgba(60,35,10,.13)', EDGE * 2); g.restore()
      stroke(s.link, STONE[s.zone], EDGE * 2 - 6)
    }
    stroke(s.path, STONE[s.zone], EDGE * 2)
    for (const x of [s.a, s.b]) dot(g, x, s.y(x), ROOM * u, STONE[s.zone])
    stroke(s.path, TAR, HALF * 2)
    for (const x of [s.a, s.b]) dot(g, x, s.y(x), 24 * u, TAR)
    g.lineCap = 'butt'
    g.setLineDash([8 * u, 10 * u])
    stroke(s.path, 'rgba(251,243,226,.55)', 1.5)
    g.setLineDash([])
    g.lineCap = 'round'
    for (const x of [s.a, s.b]) { dot(g, x, s.y(x), 9.4 * u, CREAM); dot(g, x, s.y(x), 7.6 * u, LEAF2); dot(g, x + 1.5 * u, s.y(x) + 1.5 * u, 4 * u, LEAF) }
  }
}
// The mouths of the streets, drawn over the edge of the road
export function mouths(m, g, y0, y1, color) {
  g.strokeStyle = color
  g.lineWidth = HALF * 1.8 * m.u
  g.lineCap = 'butt'
  for (const s of seen(m, y0, y1)) g.stroke(s.link)
}

// stamp(kind, look, x, y, angle): draws a picture. night: 0 by day, 1 in the dark. over: the second pass, over the dark, with headlights
export function traffic(m, g, now, y0, y1, along, stamp, night, over) {
  const { u } = m
  for (const s of seen(m, y0, y1)) {
    if (over || s.zone !== 6 || night < 1) for (const c of s.cars) {
      const q = along(s, (c.d + now * s.speed) % s.total)
      if (q.x < -0.45 * m.W || q.x > 1.45 * m.W) continue
      if (over) g.globalAlpha = 0.85 * night
      stamp('car', c.look, q.x, q.y, q.a)
      if (over) { g.globalAlpha = night; stamp('beam', 0, q.x, q.y, q.a) }
      g.globalAlpha = 1
    }
    if (over) continue
    g.strokeStyle = '#56616e' // the lamp posts
    g.lineWidth = 2.2 * u
    g.lineCap = 'round'
    g.beginPath()
    for (const p of s.posts) { g.moveTo(p.x, p.y); g.lineTo(p.x, p.y - p.s * 8 * u) }
    g.stroke()
  }
}
