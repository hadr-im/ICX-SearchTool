// The map the minibus drives over, in the colours of the tiles in the intro.
// It is as wide as the screen and goes down from stop to stop. The coast runs along it, with the road always on land.
// Everything gets its place once for the size of the screen, so a frame stays cheap.
import { BENEFITS } from '../content.js'
import { CREAM, SKY, SUN, TAU, dice, looks, picture, room, texture, train } from './sprites.js'
import { corn, flag, gusts, lights, sail, settle, shades, show, surf, water, wind } from './life.js'
import { barriers, gather, glow, people, stir } from './folk.js'
import { EDGE, drawStreets, lay, mouths, streetAt, traffic } from './streets.js'

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const ease = (t) => t * t * (3 - 2 * t)
const SEA = '#0b63bd', SHALLOW = '#2f8fd0', ASPHALT = '#20364f', SAND = 'rgba(255,246,218,.75)'

// From the hero to the last stop and then home, to the photo of the committee: the colour of the land, what has a place of its own as [kind, where, size, look],
// and what fills the rest as [kind, how many to try, size, look]. where: 'up' or 'down' is above or below the words, where it is
// seen from the stop, 'dock' is on the edge of the water below the words, 'any' is anywhere.
const LAND = [
  ['#f6d58f', [['souk', 'any', 1], ['plaza', 'any', 0.9], ['parking', 'any', 0.9], ['mosque', 'any', 1]], [['houses', 10, 1], ['parking', 2, 0.85], ['palm', 80, 1], ['tree', 40, 1]]],
  ['#f6d58f', [['port', 'dock', 0.94], ['plaza', 'down', 0.72], ['souk', 'any', 0.95], ['mosque', 'any', 0.9], ['parking', 'any', 0.9]], [['houses', 12, 0.95], ['parking', 1, 0.85], ['palm', 70, 1], ['tree', 44, 1]]],
  [SUN, [['tractor', 'down', 1], ['farm', 'up', 1], ['flock', 'down', 1], ['field', 'up', 1, 2], ['farm', 'any', 0.95], ['flock', 'any', 1]], [['field', 12, 1], ['grove', 11, 0.9], ['hay', 7, 0.9], ['cactus', 12, 0.95], ['houses', 2, 0.75], ['palm', 14, 1], ['tree', 24, 1]]],
  ['#fbe3ac', [['volley', 'down', 1], ['hotel', 'any', 1], ['kayaks', 'down', 0.95], ['volley', 'any', 1], ['hotel', 'any', 0.95], ['kayaks', 'any', 0.95], ['pool', 'any', 0.9]], [['straw', 12, 0.95], ['umbrella', 46, 1], ['palm', 30, 1.1]]],
  ['#b9582f', [['village', 'up', 0.92], ['ruin', 'down', 0.95, 1], ['ruin', 'any', 1, 2]], [['houses', 5, 0.75], ['cactus', 22, 1], ['rock', 34, 1], ['palm', 44, 1.05], ['tree', 14, 1]]],
  ['#f0a43a', [['marina', 'dock', 0.95], ['golf', 'any', 1.05], ['pool', 'down', 0.85], ['hotel', 'any', 1], ['pool', 'any', 0.95]], [['houses', 6, 0.8], ['straw', 5, 0.95], ['palm', 44, 1.1], ['umbrella', 18, 0.9], ['tree', 14, 1]]],
  ['#d7a263', [['stand', 'down', 1], ['stand', 'down', 1], ['stand', 'down', 1], ['stand', 'up', 1], ['stand', 'up', 1], ['cafe', 'any', 1], ['parking', 'any', 0.85]], [['houses', 8, 0.9], ['palm', 40, 1], ['tree', 20, 1]]],
  ['#f6d58f', [['mosque', 'any', 1], ['plaza', 'any', 0.9], ['ruin', 'any', 1, 1], ['plaza', 'any', 0.8], ['souk', 'any', 0.95]], [['houses', 12, 1], ['palm', 90, 1], ['tree', 50, 1]]],
]
const NIGHT = 6 // the stop where it is dark
// What stands along the side streets, above and below them, with half of its width and height
const ROWS = [
  [['houses', 'shops', 'plaza', 'shops', 'houses', 'souk'], ['shops', 'parking', 'houses', 'shops', 'plaza', 'houses']],
  [['shops', 'houses', 'souk', 'houses', 'shops', 'plaza'], ['shops', 'plaza', 'houses', 'shops', 'parking', 'houses']],
  null, null, null, null,
  [['shops', 'cafe', 'shops', 'houses', 'cafe', 'shops'], ['shops', 'club', 'shops', 'plaza', 'cafe', 'shops']],
]
const BOX = { shops: [88, 31], houses: [126, 97], plaza: [69, 69], souk: [105, 65], mosque: [84, 64], parking: [67, 36], cafe: [69, 53], club: [78, 55] }
const BOATS = [9, 16, 7, 12, 7, 16, 7, 14], SURFERS = [0, 0, 2, 10, 0, 6, 0, 2]
const LINKED = ['houses', 'souk', 'plaza', 'parking', 'farm', 'hotel', 'mosque', 'cafe', 'club', 'ruin', 'village', 'pool', 'golf'] // a path leads from these to the road
// What the wind moves, as layers: [picture, how far it turns, how far it leans, how far its shadow lies]
const LAYERS = {
  palm: [['palmshade', -0.1, 3, 6], ['palm', -0.12, 5, 0], ['crown', -0.24, 8, 0]],
  tree: [['treeshade', 0, 0, 0], ['tree', 0, 3.2, 0]],
  grove: [['groveshade', 0, 0, 0], ['grove', 0, 3.2, 0]],
  umbrella: [['towel', 0, 0, 0], ['umbrella', -0.22, 2.4, 0]],
}
const STRAIGHT = ['mosque', 'fort', 'houses', 'field', 'grove', 'souk', 'parking', 'farm', 'hotel', 'volley', 'straw', 'village', 'ruin', 'cafe', 'club', 'golf', 'tractor', 'stand'] // these are never turned much

export function build(W, v, tall) {
  const n = BENEFITS.length + 1, u = tall ? clamp(Math.min(v / 844, W / 390) * 0.62, 0.5, 0.95) : clamp(Math.min(v / 900, W / 1440), 0.6, 1.35)
  const wide = (tall ? 46 : 52) * u // the road
  const r = tall ? Math.min(W * 0.372, v * (v > 750 ? 0.205 : 0.185)) : Math.min(v * 0.375, W * 0.25) // the photos
  const rim = (tall ? 14 : 11.5) * u, R = r + rim + 6 * u + wide / 2 // rim: around a photo, for the ring. R: the middle of the road, where it passes a photo
  const bar = tall ? 66 : 84, mid = tall ? bar + 8 + R + wide / 2 : (bar + v) / 2 // mid: how far down the screen a photo stands
  const D = v * (tall ? 1.14 : 1.24) // from one stop to the next
  const m = { W, v, u, tall, wide, r, rim, R, mid, D, start: -v * 1.5, end: n * D + v * 1.6, pics: {}, parts: {}, marks: [] }

  // The hero is the first photo, then one for every reason, then home. side: where the road passes it, 1 is right
  m.nodes = Array.from({ length: n + 1 }, (_, i) => {
    const odd = i % 2 === 1, first = i === n ? (tall ? W * 0.27 : v * 0.23) : tall ? W * 0.3 : v * 0.28, ends = !i || i === n
    const x = tall || ends ? W / 2 : odd ? W * 0.036 + R - wide / 2 : W * 0.964 - R + wide / 2
    return { x, y: i * D, r: ends ? first : r, R: ends ? first + R - r : R, side: odd === tall ? -1 : 1 }
  })

  road(m)
  coast(m)

  // The land changes colour between the stops, along a soft wave
  m.bands = LAND.map(([color], i) => {
    if (!i) return { color }
    const y = m.nodes[i].y - (tall ? R + v * 0.1 : D / 2), path = new Path2D()
    path.moveTo(-W * 0.6, m.end)
    for (let x = -W * 0.6; x <= W * 1.6; x += 24) path.lineTo(x, y + Math.sin((x / W) * 5 + i * 1.7) * 34 * u + Math.sin((x / W) * 11 + i * 3.4) * 12 * u)
    path.lineTo(W * 1.6, m.end)
    return { color, path, y }
  })
  m.rail = { y: m.bands[2].y, slope: -0.1 } // the metro crosses the road on the way to the second stop
  crossing(m)

  scatter(m)
  return m
}

// The road, as a line of points [x, y, distance from the start]
function road(m) {
  const { W, v, tall, nodes } = m, n = nodes.length - 1, pts = (m.pts = [])
  const add = (x, y) => {
    const q = pts[pts.length - 1], d = q ? Math.hypot(x - q[0], y - q[1]) : 0
    if (!q || d >= 1) pts.push([x, y, q ? q[2] + d : 0])
  }
  const bend = (a, b, c, d) => {
    for (let i = 1; i <= 60; i++) {
      const t = i / 60, q = 1 - t, k = [q * q * q, 3 * q * q * t, 3 * q * t * t, t * t * t]
      add(k[0] * a[0] + k[1] * b[0] + k[2] * c[0] + k[3] * d[0], k[0] * a[1] + k[1] * b[1] + k[2] * c[1] + k[3] * d[1])
    }
  }
  // it follows the edge of each photo from angle -IN to OUT. On a phone it then keeps to the side of the screen, below it stands the text
  const IN = tall ? 0.95 : 0.74, OUT = tall ? 0 : 0.74
  const at = (o, a) => [o.x + o.side * o.R * Math.cos(a), o.y + o.R * Math.sin(a)], way = (o, a) => [-o.side * Math.sin(a), Math.cos(a)]
  nodes.forEach((o, i) => {
    if (!i) for (let y = m.start - v; y < o.y; y += 12) add(o.x + o.side * o.R, y)
    else {
      const a = pts[pts.length - 1], b = at(o, -IN), f = way(nodes[i - 1], OUT), k = way(o, -IN), h = Math.hypot(b[0] - a[0], b[1] - a[1]) * (tall ? 0.46 : 0.55)
      bend(a, [a[0] + f[0] * h, a[1] + f[1] * h], [b[0] - k[0] * h, b[1] - k[1] * h], b)
    }
    for (let a = i ? -IN : 0; a < OUT; a += 0.02) add(...at(o, a))
    add(...at(o, OUT))
    if (tall) for (let y = o.y, low = i === n ? m.end : o.y + (i ? v * 0.6 : o.R * 0.8); y < low; y += 12) add(o.x + o.side * o.R, y)
    else if (i === n) {
      const a = at(o, OUT), f = way(o, OUT), h = v * 0.5
      bend(a, [a[0] + f[0] * h, a[1] + f[1] * h], [W * 0.5, m.end - h], [W * 0.5, m.end])
    }
  })

  // where the minibus waits at each stop: beside the photo. Where there are two photos, it drives on a little for the second.
  const near = (o, y) => {
    const x = o.x + o.side * Math.sqrt(Math.max(0, o.R * o.R - (y - o.y) ** 2))
    return pts.reduce((a, q) => { const d = Math.hypot(q[0] - x, q[1] - y); return d < a[0] ? [d, q[2]] : a }, [1e9, 0])[1]
  }
  m.stops = nodes.map((o, i) => (!i ? [0, near(o, o.y)] : BENEFITS[i - 1]?.shots[1] ? [near(o, o.y - o.R * 0.5), near(o, o.y + o.R * (tall ? 0.15 : 0.5))] : [near(o, o.y), near(o, o.y)]))
}

// The coast runs where every stop wants it, but always to the right of the road
function coast(m) {
  const { W, u, wide, tall, D, nodes, pts } = m, n = nodes.length - 1, STEP = tall ? 16 * clamp(m.v / 844, 0.5, 1) : 16, rows = Math.ceil((m.end - m.start) / STEP), gap = wide / 2 + 30 * u
  const want = nodes.map((o, i) => (i === n ? W * (tall ? 1.1 : 0.88) : i % 2 ? o.x + o.side * o.R + gap : W * (tall ? 1.1 : i ? 0.985 : 0.9)))
  const most = new Array(rows + 1).fill(-1e4), low = Math.max(0.57, (m.R + m.v * 0.34 + wide / 2 + 100) / D) // on a phone the beach turns below the text
  for (const [x, y] of pts) { const j = Math.round((y - m.start) / STEP); if (j >= 0 && j <= rows) most[j] = Math.max(most[j], x) }
  let line = most.map((_, j) => {
    const q = clamp((m.start + j * STEP) / D, 0, n), i = Math.min(n - 1, Math.floor(q)), f = q - i
    let x = mix(want[i], want[i + 1], ease(clamp(tall ? (f - low) / 0.26 : (f - 0.32) / 0.36)))
    for (let k = -5; k <= 5; k++) x = Math.max(x, (most[j + k] ?? -1e4) + gap)
    return x
  })
  for (let k = 0; k < 3; k++) line = line.map((_, j) => { let t = 0; for (let d = -3; d <= 3; d++) t += line[clamp(j + d, 0, rows)]; return t / 7 })
  line = line.map((x, j) => x + (Math.sin(j * 0.21) + 1) * 7 * u + (Math.sin(j * 0.47 + 1) + 1) * 4 * u)
  m.coast = (y) => { const j = clamp((y - m.start) / STEP, 0, rows - 0.001), i = Math.floor(j); return mix(line[i], line[i + 1], j - i) }
  let d = 0
  m.edge = line.map((x, j) => [x, m.start + j * STEP, j ? (d += Math.hypot(x - line[j - 1], STEP)) : 0])
}

// The part of the coast and of the road between y0 and y1, as paths, with how far each lies from its start.
// Made once for every stretch of the map, as drawing the whole length in every frame is slow.
function stretch(m, y0, y1) {
  const size = m.v * 0.5, a = Math.floor((y0 - m.wide * 3) / size), b = Math.ceil((y1 + m.wide * 3) / size), key = `${a} ${b}`
  return (m.parts[key] ??= ((top, low) => {
    const part = (pts) => {
      const from = Math.max(0, pts.findIndex((q) => q[1] >= top) - 1), to = pts.findLastIndex((q) => q[1] <= low) + 1, path = new Path2D()
      for (let i = from; i <= to && i < pts.length; i++) path[i > from ? 'lineTo' : 'moveTo'](pts[i][0], pts[i][1])
      return [path, pts[from][2]]
    }
    const [shore, shoreAt] = part(m.edge), [road, roadAt] = part(m.pts), land = new Path2D(shore)
    land.lineTo(-m.W, Math.min(low, m.end) + size)
    land.lineTo(-m.W, Math.max(top, m.start) - size)
    land.closePath()
    return { shore, shoreAt, road, roadAt, land }
  })(a * size, b * size))
}

// Where the railway crosses the road. The minibus is first, then the barriers close and the metro passes behind it.
function crossing(m) {
  const { rail, W, stops, u } = m, q = m.pts.reduce((a, p) => { const d = Math.abs(p[1] - rail.y - (p[0] - W / 2) * rail.slope); return d < a[0] ? [d, p] : a }, [1e9])[1]
  Object.assign(rail, { x: q[0], yy: q[1], a: along(m, q[2]).a })
  let at = 0 // how far the drive to the second stop is when the minibus has crossed, 0 to 1
  while (at < 1 && stops[1][1] + (stops[2][0] - stops[1][1]) * ease(at) < q[2] + 46 * u) at += 0.01
  const meets = (1.5 * W - q[0]) / (1.95 * W), b = 1.06, a = (at + 0.13 - meets * b) / (1 - meets) // the front of the train is at the road a little later
  rail.shut = (t) => ease(clamp((t - at) / 0.07))
  rail.train = (t) => (t - a) / (b - a)
}

// Where the words of the skip button stand on the screen, [left, top, right, bottom]: the maps draw nothing there
export const skipAt = (W, v, tall) => (tall ? [W / 2 - 112, v - 66, W / 2 + 112, v - 10] : [W - 272, v - 78, W - 20, v - 22])

// Every picture tries a few random places until it finds a free one. The text, the photos and the road stay clear.
function scatter(m) {
  const { W, v, u, tall, wide, R, mid, nodes } = m, roll = dice(11), items = (m.items = []), keep = [], thin = [m.pts[0]]
  for (const q of m.pts) if (q[2] - thin[thin.length - 1][2] > 9) thin.push(q) // the road, a point every few pixels
  const half = v < 480 ? 0.36 : v < 720 ? 0.27 : 0.22 // half of the height of the text on a wide screen
  const foot = (i) => v * (BENEFITS[i - 1]?.list && v < 700 ? 0.42 : 0.34) // how far the text goes below the photo on a phone
  const text = nodes.slice(1, -1).map((o, i) => (tall ? [-W, o.y + R + wide / 2 - 4, W * 2, o.y + R + foot(i + 1)] : o.side > 0 ? [o.x + o.R, o.y - v * half, W * 1.02, o.y + v * half] : [-W * 0.02, o.y - v * half, o.x - o.R, o.y + v * half]))
  const s0 = skipAt(W, v, tall)
  for (const o of nodes.slice(1, -1)) text.push([s0[0], s0[1] - mid + o.y, s0[2], s0[3] - mid + o.y])
  const clear = (x, y, q, h = q) => !text.some((t) => x + q > t[0] && x - q < t[2] && y + h > t[1] && y - h < t[3]) && !nodes.some((o) => Math.hypot(Math.max(0, Math.abs(x - o.x) - q + h), y - o.y) < o.r * 1.1 + h)
  const onRail = (x, y, q) => Math.abs(y - m.rail.y - (x - W / 2) * m.rail.slope) < q + 16 * u
  const onRoad = (x, y, q) => thin.some(([a, b]) => Math.abs(b - y) < q + wide && Math.hypot(a - x, b - y) < q * 0.96 + wide / 2 + 6 * u)
  const free = (x, y, q, water) => {
    if (!clear(x, y, q) || onRail(x, y, q) || (!water && streetAt(m, x, y) < q + (EDGE + 2) * u)) return false
    for (const k of keep) if (Math.hypot(x - k.x, y - k.y) < q + k.q) return false
    for (const k of items) if (Math.hypot(x - k.x, y - k.y) < (q + k.q) * 0.92) return false
    for (const d of [-q, 0, q]) { const c = m.coast(y + d); if (water ? x - q < c + 34 * u : x + q > c - 12 * u) return false }
    return water || !onRoad(x, y, q)
  }
  const apart = (kind, x, y, s) => items.every((k) => Math.hypot(k.x - x, k.y - y) > (room(kind) * s + room(k.kind) * k.s) * 0.93) // for big pictures, which would touch at the corners
  const turn = (kind) => (kind === 'palm' ? roll() * TAU : STRAIGHT.includes(kind) ? mix(-0.14, 0.14, roll()) : mix(-0.4, 0.4, roll()))
  // the Ribat and the theatre stand where they can be seen from their stop, below the text
  const low = (zone, kind, x, s, y) => { const o = nodes[zone], size = s * u; items.push({ kind, look: 0, x: x * W, y: o.y + y, q: room(kind) * size * 0.9, s: size, a: -0.06, t: 0, zone }); keep.push({ x: x * W + (kind === 'fort' ? 50 * size : 0), y: o.y + y - 120 * size, q: 60 * size }) } // room for the flag, and for the beams of light
  const above = (half) => v - mid - 68 - half * u // on a phone they end above the words of the skip button
  low(4, 'fort', tall ? 0.42 : 0.15, tall ? 0.74 : 0.82, tall ? Math.min(R + v * 0.34 + 130 * u, above(74)) : v * 0.475)
  low(6, 'theatre', tall ? 0.25 : 0.17, tall ? 0.9 : 0.95, tall ? Math.min(R + v * 0.34 + 150 * u, above(84)) : v * 0.425)
  // a boat sails around its place, so the whole round has to be free
  const round = (x, y, q) => {
    const k = { x, y, a: Math.PI / 2 + mix(-0.5, 0.5, roll()), rx: mix(26, 84, roll()) * u, t: roll() * TAU }
    k.ry = k.rx * 0.5
    k.speed = ((roll() < 0.5 ? -1 : 1) * 15 * u) / k.rx
    for (let i = 0; i < 8; i++) { const p = sail({ ...k, t: (i / 8) * TAU }, 0); if (!free(p.x, p.y, q * 0.8, true)) return null }
    return { ...k, q: q * 0.8 + k.rx * 0.6 }
  }
  const add = (kind, x, y, s, zone, look, more) => items.push({ kind, look: look || (looks(kind) ? 1 + Math.floor(roll() * looks(kind)) : 0), x, y, q: room(kind) * s * 0.86, s, a: turn(kind), t: roll() * TAU, zone, ...more })
  const zoned = (f) => LAND.forEach(([, own, rest], zone) => f(zone, own, rest, zone ? m.bands[zone].y : m.start, m.bands[zone + 1]?.y ?? m.end))

  // a quay or a jetty: its left end lies on land, the rest on the water
  zoned((zone, own) => own.filter((x) => x[1] === 'dock').forEach(([kind, , size]) => {
    const o = nodes[zone], s = size * u, w = room(kind) * s, h = w * (kind === 'port' ? 0.44 : 0.36), from = tall ? o.y + R + foot(zone) : o.y + v * half, to = o.y + v - mid + h * 0.5
    for (let y = from + h + 4; y < to; y += 8) {
      const x = Math.min(m.coast(y - h * 0.5), m.coast(y + h * 0.5)) + w - 34 * u
      if (clear(x, y, w, h) && !onRoad(x - w + h, y, h * 0.5) && x - w * 0.2 > m.coast(y + h)) return void items.push({ kind, look: 0, x, y, q: w * 0.8, s, a: 0, t: 0, zone, dock: true })
    }
  }))
  // side streets in the town and at night, above and below the photos or the words
  const town = nodes[1], late = nodes[NIGHT], past = town.r + m.rim + 34 * u, low_ = tall ? R + v * 0.34 + 34 * u : v * half + 34 * u
  const overlaps = (x, y, w, h) => items.some((k) => Math.abs(k.x - x) < w + (k.w ?? k.q) && Math.abs(k.y - y) < h + (k.h ?? k.q))
  const hugs = (x, y, w, h, gap) => thin.some(([a, b]) => Math.hypot(Math.max(0, Math.abs(a - x) - w), Math.max(0, Math.abs(b - y) - h)) < wide / 2 + gap)
  const wants = [[0, -v * 0.44, -1], [0, -v * 0.44, 1], [0, v * 0.4, -1], [0, v * 0.4, 1], [1, town.y - past, -1], [1, town.y - past, 1], [1, town.y + (tall ? low_ : past), -1], [1, town.y + (tall ? low_ : past), 1], [6, late.y - (tall ? past : low_), -1], [6, late.y + low_, -1], [6, late.y - past, 1], [6, late.y + past, 1]]
  lay(m, roll, wants, (x, y, q) => nodes.every((o) => Math.hypot(x - o.x, y - o.y) > o.r + m.rim + q) && !text.some((t) => x + q > t[0] && x - q < t[2] && y + q > t[1] && y - q < t[3]) && !onRail(x, y, q) && x + q < m.coast(y) - 24 * u && !hugs(x, y, q * 0.7, q * 0.7, 0) && !overlaps(x, y, q, q) && m.streets.every((s) => x < s.a - 2 * q || x > s.b + 2 * q || Math.abs(y - s.y(x)) > 3 * q))
  for (const s of m.streets) for (const side of [-1, 1]) {
    const kinds = ROWS[s.zone][side > 0 ? 1 : 0], dir = s.side
    for (let d = 14 * u, n = s.side > 0 ? 1 : 0, miss = 0; d < s.len + 20 * u;) {
      const kind = kinds[n % kinds.length], size = (kind === 'houses' ? 0.86 : kind === 'plaza' ? 0.9 : 1) * u, [w, h] = BOX[kind].map((q) => q * size), x = s.near + dir * (d + w), y = s.y(x) + side * (EDGE * u + h + 3 * u)
      const good = clear(x, y, w, h) && !overlaps(x, y, w, h) && !hugs(x, y, w, h, 8 * u) && ![-w, w].some((q) => onRail(x + q, y, h)) && [-h, 0, h].every((q) => x + w < m.coast(y + q) - 16 * u) && !m.streets.some((o) => o !== s && x + w > o.a - 30 * u && x - w < o.b + 30 * u && Math.abs(o.y(x) - y) < h + EDGE * u)
      if (good) { add(kind, x, y, size, s.zone, 0, { a: side > 0 && kind !== 'club' && kind !== 'houses' && kind !== 'mosque' ? Math.PI : 0, w, h, row: true }); d += 2 * w + 8 * u; n++; miss = 0 } else if (++miss % 5) d += 12 * u; else n++
    }
  }
  // a platform beside the rails
  for (const x of [tall ? 0.2 : 0.16, 0.1, 0.3, 0.06]) {
    const a = Math.atan(m.rail.slope), s = 0.9 * u, X = x * W, Y = m.rail.y + (X - W / 2) * m.rail.slope + 31 * u
    if (!clear(X, Y, 94 * s, 26 * s) || onRoad(X, Y, 80 * s)) continue
    items.push({ kind: 'station', look: 0, x: X, y: Y, q: 94 * s, s, a, t: 0, zone: 2 })
    break
  }
  // the places, first where they are seen from the stop, otherwise anywhere in their area
  zoned((zone, own, _, a, b) => {
    const o = nodes[zone], strips = { up: [o.y - mid + 84, o.y - v * half], down: tall ? [o.y + R + foot(zone), o.y + v - mid + 24 * u] : [o.y + v * half, o.y + v - mid + 24 * u] }
    for (const [kind, where, size, look] of own) {
      if (where === 'dock') continue
      const s = size * u, q = room(kind) * s * 0.86, [y0, y1] = strips[tall && where === 'up' ? 'down' : where] || (zone ? [a, b] : [-v * 0.55, b]), middle = (y0 + y1) / 2, spread = Math.max(6, (y1 - y0) / 2 - q * 0.62)
      for (let t = 0; t < 260; t++) {
        const late = t > 160, x = mix(where === 'any' ? -0.04 * W : q * 0.9, W, roll()), y = late ? mix(a + q, b - q, roll()) : middle + (roll() * 2 - 1) * spread
        if (y < (zone ? a : -v) || !free(x, y, q, false) || !apart(kind, x, y, s)) continue
        add(kind, x, y, s, zone, look)
        break
      }
    }
  })
  const fill = (only) => zoned((zone, _, rest, a, b) => {
    const side = zone < 2 || zone >= NIGHT ? 0.42 : 0.14 // the first and the last are seen from higher up
    for (const [kind, tries, size] of rest) if ((kind === 'houses') === only) for (let k = 0; k < tries; k++) for (let t = 0; t < 14; t++) {
      const s = size * u * mix(0.88, 1.12, roll()), x = mix(-side, 1 + side, roll()) * W, y = mix(a, b, roll())
      if (free(x, y, room(kind) * s * 0.86, false) && (!only || apart(kind, x, y, s * 0.94))) { add(kind, x, y, s, zone); break }
    }
  })
  fill(true)

  // dirt paths from the buildings to the road, before anything grows
  const links = []
  for (const k of items) if (LINKED.includes(k.kind) && !k.row) {
    const p = thin.reduce((a, [x, y]) => { const d = Math.hypot(x - k.x, y - k.y); return d < a[0] ? [d, x, y] : a }, [1e9]), bend = (roll() - 0.5) * 0.36, c = [(k.x + p[1]) / 2 + (p[2] - k.y) * bend, (k.y + p[2]) / 2 - (p[1] - k.x) * bend], way = []
    if (p[0] > 330 * u + k.q) continue
    for (let t = 0.05; t < 0.97; t += 0.06) way.push([(1 - t) ** 2 * k.x + 2 * t * (1 - t) * c[0] + t * t * p[1], (1 - t) ** 2 * k.y + 2 * t * (1 - t) * c[1] + t * t * p[2]])
    if (way.some(([x, y]) => !clear(x, y, 7 * u) || onRail(x, y, 0) || streetAt(m, x, y) < (EDGE + 4) * u || x > m.coast(y) - 20 * u || items.some((i) => i !== k && Math.hypot(i.x - x, i.y - y) < i.q * 0.8))) continue
    links.push([k.x, k.y, ...c, p[1], p[2]])
    for (const [x, y] of way) keep.push({ x, y, q: 5 * u })
  }
  m.paths = links.map(([x, y, a, b, c, d]) => { const path = new Path2D(); path.moveTo(x, y); path.quadraticCurveTo(a, b, c, d); return { path, y0: Math.min(y, d), y1: Math.max(y, d) } })

  fill(false)
  zoned((zone, _, __, a, b) => { for (const [kind, tries, size] of [['surfer', SURFERS[zone], 1], ['boat', BOATS[zone], 0.95]]) for (let k = 0; k < tries; k++) for (let t = 0; t < 40; t++) {
    const s = size * u * mix(0.88, 1.12, roll()), q = room(kind) * s * 0.86, x = mix(0, 1.14 + (zone < 2 ? 0.28 : 0), roll()) * W, y = mix(a, b, roll()), boat = free(x, y, q, true) && round(x, y, q)
    if (boat) { add(kind, x, y, s, zone, 0, boat); break }
  } })

  // the ground: soft patches, and small marks outside the text
  m.ground = LAND.map((_, zone) => {
    const a = zone ? m.bands[zone].y + 30 * u : m.start, b = (m.bands[zone + 1]?.y ?? m.end) - 30 * u, patches = [], holes = new Path2D()
    for (let i = 0; i < ((b - a) * W) / (62000 * u * u); i++) {
      const s = mix(0.45, 1.15, roll()) * u, x = mix(-0.2, 1.1, roll()) * W, y = mix(a, b, roll())
      if (clear(x, y, 100 * s, 40 * s)) patches.push({ x, y, s, flip: roll() < 0.5 ? -1 : 1 })
    }
    holes.rect(-W, a - 120 * u, W * 3, b - a + 240 * u)
    for (const t of text) if (t[3] > a && t[1] < b) holes.rect(t[0], t[1], t[2] - t[0], t[3] - t[1])
    return { patches, holes }
  })

  // windows at night
  m.lights = []
  for (const k of items) if (k.zone === NIGHT && k.kind === 'houses') for (let j = 0; j < 9; j++) m.lights.push({ x: k.x + (roll() - 0.5) * k.q * 1.5, y: k.y + (roll() - 0.5) * k.q * 1.05, r: mix(1.6, 3, roll()) * u, from: mix(0.08, 0.85, roll()), t: roll() * TAU })
  // and the lamps along the road, on both sides. They go on in front of the minibus.
  const last = nodes[NIGHT], d0 = m.stops[NIGHT][0] - v * 1.1, d1 = m.stops[NIGHT][1] + v * 0.9
  for (let d = d0, k = 0; d < d1; d += 74 * u, k++) {
    const q = along(m, d), s = (k % 2 ? 1 : -1) * (wide / 2 + 9 * u), x = q.x - Math.sin(q.a) * s, y = q.y + Math.cos(q.a) * s
    if (Math.hypot(x - last.x, y - last.y) > last.r * 1.06) m.lights.push({ x, y, r: 2.7 * u, from: 0.1 + (0.75 * (d - d0)) / (d1 - d0), lamp: true, t: k })
  }
  // a crossing for people, a little before each stop
  m.zebras = m.stops.slice(1, -1).map(([d]) => along(m, d - (tall ? 96 : 150) * u))
  for (const s of m.streets) if (s.zone === NIGHT) for (const { x, y, s: k } of s.posts) m.lights.push({ x, y: y - k * 8 * u, r: 2.9 * u, from: mix(0.08, 0.7, Math.abs(x - s.near) / (W * 1.1)), lamp: true, street: true, t: x })
  for (const k of items) if (k.kind === 'stand') m.lights.push({ x: k.x, y: k.y - 12 * u, r: 1.6 * u, from: 0.35, lamp: true, t: k.t })
  // clouds between the stops, higher than everything else
  m.clouds = []
  const high = [[0.02, -0.38], [0.98, 0.3], [-0.22, 0.28], [1.2, -0.3], [0.3, 0.78]]
  for (let i = 0; i < nodes.length - 1; i++) for (let k = 0; k < (i ? 2 : 5); k++) m.clouds.push({ x: (i ? [0.02, 0.94][k] : high[k][0]) * W, y: i ? (i + 0.5) * m.D + (k - 0.5) * v * 0.3 : high[k][1] * v, s: mix(0.9, 1.5, roll()) * u, flip: roll() < 0.5 })
  const bare = (x, y, q) => !text.some((t) => x + q > t[0] && x - q < t[2] && y + q > t[1] && y - q < t[3])
  settle(m, roll, bare)
  gather(m, roll, links, (x, y, q) => bare(x, y, q) && !items.some((k) => k.dock && Math.hypot(k.x - x, k.y - y) < k.q * 1.1))
}

// Where the minibus is after `d` pixels of road, and where it looks
export function along({ pts }, d) {
  let a = 0, b = pts.length - 1
  while (b - a > 1) { const c = (a + b) >> 1; if (pts[c][2] < d) a = c; else b = c }
  const p = pts[a], q = pts[b], t = clamp((d - p[2]) / (q[2] - p[2] || 1)), back = pts[Math.max(0, a - 3)], front = pts[Math.min(pts.length - 1, b + 3)]
  return { x: mix(p[0], q[0], t), y: mix(p[1], q[1], t), a: Math.atan2(front[1] - back[1], front[0] - back[0]) }
}

// A picture, drawn the first time it is needed. `prepare` draws them all ahead of time, with a pause after each.
export const draft = (m, kind, look, dpr) => (m.pics[kind + look] ??= picture(kind, look, Math.min(2, dpr * m.u * 1.2)))
export async function prepare(m, dpr, pause) {
  const layers = (kind) => LAYERS[kind]?.map((l) => l[0]) || [kind], all = new Set(['cloud0', 'shade0', 'beam0', 'halo0', ...['neon', 'body'].flatMap((k) => Array.from({ length: looks(k) }, (_, i) => k + (i + 1))), ...Array.from({ length: looks('car') }, (_, i) => 'car' + (i + 1)), ...LAND.map((_, i) => 'patch' + (i + 1))])
  for (const k of m.items) if (k.kind === 'tractor') all.add('field3'); else if (k.kind !== 'flock') for (const kind of layers(k.kind)) all.add(kind + (looks(kind) ? k.look : 0))
  for (const id of all) if (!m.pics[id]) { draft(m, id.slice(0, -1), Number(id.slice(-1)), dpr); await pause() }
}

// What does not move is kept as a picture while the camera stands still, so a stop costs little. paint(ctx) draws it. key: what else it depends on
export function keep(m, g, name, key, paint) {
  const t = g.getTransform(), { width, height } = g.canvas, id = [t.a, t.b, t.c, t.d, t.e, t.f, width, key].join(), k = ((m.kept ??= {})[name] ??= {})
  if (k.id !== id) {
    if (k.last !== id) { k.last = id; return paint(g) } // the camera may still be moving
    k.ctx ??= document.createElement('canvas').getContext('2d')
    Object.assign(k.ctx.canvas, { width, height }) // also clears it
    k.ctx.setTransform(t)
    paint(k.ctx)
    k.id = id
  }
  g.save()
  g.setTransform(1, 0, 0, 1, 0, 0)
  g.drawImage(k.ctx.canvas, 0, 0)
  g.restore()
}

// g is already in the world of the map. y0, y1: the part on the screen. dusk: 0 day, 1 night. done: how far the minibus has come. leg: how far the drive to the second stop is, for the metro
export function drawMap(m, screen, { y0, y1, now, dusk, done, dpr, leg }) {
  let g = screen
  const { W, u, wide } = m, { shore, shoreAt, road, roadAt, land } = stretch(m, y0, y1), beach = m.tall ? u * 0.7 : u, left = -W * 0.6, span = W * 2.2, day = 1 - clamp(dusk * 2 - 1), night = 1 - day, line = (path, color, width) => { g.strokeStyle = color; g.lineWidth = width; g.stroke(path) }
  g.fillStyle = SEA
  g.fillRect(left, y0, span, y1 - y0)
  g.lineJoin = g.lineCap = 'round'
  line(shore, SHALLOW, 96 * beach)
  line(shore, SKY, 50 * beach)
  surf(m, g, now, beach, shore, shoreAt)
  line(shore, '#fff', (14 + 5 * Math.sin(now * 0.82)) * beach)
  water(m, g, now, y0, y1, day)

  const { y: ry, slope } = m.rail, rails = ry > y0 - W * 0.2 && ry < y1 + W * 0.2
  const onRails = (draw) => { g.save(); g.translate(W / 2, ry); g.rotate(Math.atan(slope)); g.scale(u, u); draw(); g.restore() }
  const kept = (name, key, paint) => keep(m, screen, name, key, (ctx) => { g = ctx; paint(); g = screen })
  kept('ground', done, () => {
    g.lineJoin = g.lineCap = 'round'
    g.save()
    g.clip(land)
    m.bands.forEach((b, i) => {
      if ((m.bands[i + 1]?.y ?? 1e9) + 80 < y0 || (b.y ?? -1e9) - 80 > y1) return
      g.fillStyle = b.color
      if (b.path) g.fill(b.path); else g.fillRect(left, y0, span, y1 - y0)
      const { patches, holes } = m.ground[i], patch = draft(m, 'patch', i + 1, dpr)
      for (const { x, y, s, flip } of patches) { const r = patch.r * s; if (y + r > y0 && y - r < y1) { g.save(); g.translate(x, y); g.scale(flip, 1); g.drawImage(patch.image, -r, -r, 2 * r, 2 * r); g.restore() } }
      g.save()
      if (b.path) g.clip(b.path)
      g.fillStyle = (m.marks[i] ??= texture(g, i, dpr * u, u))
      g.fill(holes, 'evenodd')
      g.restore()
    })
    line(shore, SAND, 36 * beach)
    g.restore()
    if (rails) onRails(() => {
      const track = (y, color, width, dash = []) => { g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash); g.beginPath(); g.moveTo((-W * 1.1) / u, y); g.lineTo((W * 1.1) / u, y); g.stroke() }
      g.lineCap = 'butt'
      track(0, CREAM, 26)
      track(0, '#a9763f', 18, [3.5, 9])
      track(-5, '#4a5a6c', 2)
      track(5, '#4a5a6c', 2)
    })

    // dirt paths and side streets, then the road, with the way the minibus has come in yellow
    for (const [color, width] of [['rgba(120,70,20,.13)', 17], ['rgba(255,244,214,.62)', 12]]) for (const k of m.paths) if (k.y1 > y0 - 40 && k.y0 < y1 + 40) line(k.path, color, width * u)
    drawStreets(m, g, y0, y1)
    g.save(); g.translate(5 * u, 7 * u); line(road, 'rgba(60,35,10,.16)', wide + 6 * u); g.restore()
    line(road, CREAM, wide + 8 * u)
    mouths(m, g, y0, y1, ASPHALT)
    line(road, ASPHALT, wide)
    g.lineCap = 'butt'
    for (const z of m.zebras) if (z.y > y0 - wide && z.y < y1 + wide) { g.save(); g.translate(z.x, z.y); g.rotate(z.a); g.fillStyle = CREAM; for (let i = -3; i < 3; i++) g.fillRect(-9 * u, (i + 0.22) * (wide / 6.4), 18 * u, (wide / 6.4) * 0.56); g.restore() }
    g.setLineDash([15 * u, 15 * u])
    g.lineDashOffset = roadAt
    line(road, CREAM, 2.6 * u)
    g.lineDashOffset = 0
    if (done > roadAt) { g.setLineDash([done - roadAt, 1e6]); line(road, SUN, 4 * u) }
    g.setLineDash([])
  })
  g.lineCap = 'butt'

  const pic = (kind, look = 0) => draft(m, kind, look, dpr)
  const stamp = (p, x, y, a, s) => {
    const r = p.r * s, c = Math.cos(a), d = Math.sin(a)
    g.save()
    g.transform(c, d, -d, c, x, y)
    g.drawImage(p.image, -r, -r, 2 * r, 2 * r)
    g.restore()
  }
  const draw = (kind, look, x, y, a, s) => stamp(pic(kind, look), x, y, a, s)
  const inside = (k, paint) => { g.save(); g.translate(k.x, k.y); g.rotate(k.a); g.scale(k.s, k.s); paint(); g.restore() }
  for (const k of m.items) {
    if (k.y + k.q * 1.5 < y0 || k.y - k.q * 1.5 > y1) continue
    if (LAYERS[k.kind]) {
      const w = wind(k.x, k.y, now, u)
      for (const [kind, turns, leans, falls] of LAYERS[k.kind]) {
        if (falls) g.globalAlpha = 0.17
        stamp(pic(kind, k.look && kind !== 'palm' ? k.look : 0), k.x - leans * w * k.s + falls * k.s, k.y + falls * 1.3 * k.s + leans * 0.2 * w * k.s, k.a + turns * w, k.s)
        g.globalAlpha = 1
      }
    } else if (k.rx) { // a boat or a surfer
      const b = sail(k, now)
      stamp(pic(k.kind, k.look), b.x, b.y, b.a + Math.sin(now * 1.3 + k.t) * 0.05, k.s)
    } else {
      if (k.kind === 'tractor') stamp(pic('field', 3), k.x, k.y, k.a, k.s)
      else if (k.kind !== 'flock') stamp(pic(k.kind, k.look), k.x, k.y, k.a, k.s)
      if (k.kind === 'field' && k.look === 1) inside(k, () => corn(g, k, now))
      if (k.kind === 'fort') inside(k, () => { g.translate(80, -146); flag(g, now) })
      if (stir[k.kind]) inside(k, () => stir[k.kind](g, k, now, draw))
    }
  }
  const ride = (kind, look, x, y, a) => stamp(pic(kind, look), x, y, a, u * 0.94)
  people(m, g, now, y0, y1, draw, night)
  traffic(m, g, now, y0, y1, along, ride, night)
  if (rails) {
    const t = m.rail.train(leg)
    if (leg > 0 && t > 0 && t < 1) onRails(() => { g.translate(mix(W, -W * 0.95, t) / u, 0); train(g) })
    barriers(m, g, now, leg > 0 ? m.rail.shut(leg) : 0)
  }

  shades(m, g, now, y0, y1, draft(m, 'shade', 0, dpr))
  gusts(m, g, now, y0, y1, night)
  if (dusk > 0) { // first the orange of the evening, then blue
    const a = clamp(dusk * 2), b = clamp(dusk * 2 - 1), tint = [255, 255, 255].map((x, i) => Math.round(mix(mix(x, [255, 178, 120][i], a), [52, 62, 140][i], b)))
    g.globalCompositeOperation = 'multiply'
    g.fillStyle = `rgb(${tint})`
    g.fillRect(left, y0, span, y1 - y0)
    g.globalCompositeOperation = 'source-over'
    g.fillStyle = `rgba(14,44,120,${0.42 * b})`
    g.fillRect(left, y0, span, y1 - y0)
    if (b > 0) {
      kept('lamps', b, () => { // the streets once more, and the light of the lamps on the ground
        g.globalAlpha = 0.32 * b
        drawStreets(m, g, y0, y1, true)
        for (const l of m.lights) if (l.lamp && b > l.from && l.y > y0 - 70 * u && l.y < y1 + 70 * u) { g.globalAlpha = clamp((b - l.from) * 8); stamp(pic('halo'), l.x, l.y, 0, u) }
        g.globalAlpha = 1
      })
      lights(m, g, now, y0, y1, b)
      g.globalAlpha = 0.85 * b
      people(m, g, now, y0, y1, draw, b, true)
      g.globalAlpha = 1
      traffic(m, g, now, y0, y1, along, ride, b, true)
      for (const k of m.items) if ((k.kind === 'theatre' || glow[k.kind]) && k.y + 200 * u > y0 && k.y - 200 * u < y1) inside(k, () => { // their own lights show them
        g.globalAlpha = 0.45 * b
        stamp(pic(k.kind, k.look), 0, 0, 0, 1)
        g.globalAlpha = 1
        if (glow[k.kind]) glow[k.kind](g, k, now, b, draw); else show(g, now, b)
      })
    }
  }
}

// Clouds are closer to the camera, so they move faster than the ground. They go when the camera comes down. point: from the map to the screen
export function drawClouds(m, g, cam, point, now, dusk, dpr) {
  const near = 1.35, alpha = clamp((1.22 - cam.s) * 5) * (1 - 0.8 * dusk)
  if (alpha <= 0) return
  for (const c of m.clouds) {
    const span = 1.9 * m.W, [x, y] = point(((((c.x - now * 11 * m.u + 0.45 * m.W) % span) + span) % span) - 0.45 * m.W, c.y), X = cam.cx + (x - cam.cx) * near, Y = cam.cy + (y - cam.cy) * near, s = c.s * cam.s * near, r = (room('cloud') + 6) * s
    if (Y < -r || Y > m.v * 1.2 + r) continue
    for (const [kind, a, d] of [['shade', 0.1, 40 * s], ['cloud', 0.94, 0]]) {
      const p = draft(m, kind, 0, dpr)
      g.globalAlpha = alpha * a
      g.save()
      g.translate(X + d, Y + d * 1.4)
      if (c.flip) g.scale(-1, 1)
      g.drawImage(p.image, -r, -r, 2 * r, 2 * r)
      g.restore()
    }
  }
  g.globalAlpha = 1
}
