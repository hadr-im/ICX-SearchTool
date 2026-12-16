// The map the minibus drives over, in the colours of the tiles in the intro.
// It is as wide as the screen and goes down from stop to stop. The coast runs along it, with the road always on land.
// Everything gets its place once for the size of the screen, so a frame stays cheap.
import { BENEFITS } from '../content.js'
import { CREAM, SKY, SUN, TAU, dice, looks, picture, room, train } from './sprites.js'
import { corn, flag, gusts, lights, sail, settle, shades, show, surf, water, wind } from './life.js'

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const ease = (t) => t * t * (3 - 2 * t)
const SEA = '#0b63bd', SHALLOW = '#2f8fd0', ASPHALT = '#20364f', SAND = 'rgba(255,246,218,.75)'

// From the hero to the last stop: the colour of the land, and what stands there as [kind, how many to try, size]
const LAND = [
  ['#f6d58f', [['houses', 26, 1], ['mosque', 1, 1], ['palm', 90, 1], ['tree', 30, 1]]],
  ['#f6d58f', [['mosque', 1, 0.9], ['houses', 30, 0.95], ['palm', 70, 1], ['tree', 40, 1]]],
  [SUN, [['grove', 12, 0.9], ['field', 12, 1], ['houses', 4, 0.8], ['palm', 16, 1], ['tree', 26, 1]]],
  ['#fbe3ac', [['umbrella', 60, 1], ['palm', 26, 1.1]]],
  ['#b9582f', [['houses', 6, 0.8], ['rock', 50, 1], ['palm', 60, 1.05]]],
  ['#f0a43a', [['houses', 8, 0.8], ['palm', 40, 1.1], ['umbrella', 20, 0.9]]],
  ['#d7a263', [['houses', 22, 0.9], ['palm', 26, 1]]],
]
const BOATS = [9, 18, 7, 20, 7, 24, 7]
// What the wind moves, as layers: [picture, how far it turns, how far it leans, how far its shadow lies]
const LAYERS = {
  palm: [['palmshade', -0.1, 3, 6], ['palm', -0.12, 5, 0], ['crown', -0.24, 8, 0]],
  tree: [['treeshade', 0, 0, 0], ['tree', 0, 3.2, 0]],
  grove: [['groveshade', 0, 0, 0], ['grove', 0, 3.2, 0]],
  umbrella: [['towel', 0, 0, 0], ['umbrella', -0.22, 2.4, 0]],
}
const STRAIGHT = ['mosque', 'fort', 'houses', 'field', 'grove'] // these are never turned much

export function build(W, v, tall) {
  const n = BENEFITS.length, u = tall ? clamp(Math.min(v / 844, W / 390) * 0.62, 0.5, 0.95) : clamp(Math.min(v / 900, W / 1440), 0.6, 1.35)
  const wide = (tall ? 46 : 52) * u // the road
  const r = tall ? Math.min(W * 0.372, v * (v > 750 ? 0.205 : 0.185)) : Math.min(v * 0.375, W * 0.25) // the photos
  const R = r + 21 * u + wide / 2 // the middle of the road, where it passes a photo
  const bar = tall ? 66 : 84, mid = tall ? bar + 8 + R + wide / 2 : (bar + v) / 2 // mid: how far down the screen a photo stands
  const D = v * (tall ? 1.14 : 1.24) // from one stop to the next
  const m = { W, v, u, tall, wide, r, R, mid, D, start: -v * 1.5, end: n * D + v * 1.6, pics: {}, parts: {} }

  // The hero is the first photo, then one for every reason. side: where the road passes it, 1 is right
  m.nodes = Array.from({ length: n + 1 }, (_, i) => {
    const odd = i % 2 === 1, first = tall ? W * 0.3 : v * 0.28
    const x = tall || !i ? W / 2 : odd ? W * 0.036 + R - wide / 2 : W * 0.964 - R + wide / 2
    return { x, y: i * D, r: i ? r : first, R: i ? R : first + R - r, side: odd === tall ? -1 : 1 }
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

  // where the minibus waits at each stop: for the first photo, and for the second
  const near = (o, y) => {
    const x = o.x + o.side * Math.sqrt(Math.max(0, o.R * o.R - (y - o.y) ** 2))
    return pts.reduce((a, q) => { const d = Math.hypot(q[0] - x, q[1] - y); return d < a[0] ? [d, q[2]] : a }, [1e9, 0])[1]
  }
  m.stops = nodes.map((o, i) => (i ? [near(o, o.y - o.R * 0.5), near(o, o.y + o.R * (tall ? 0.15 : 0.5))] : [0, near(o, o.y)]))
}

// The coast runs where every stop wants it, but always to the right of the road
function coast(m) {
  const { W, u, wide, tall, D, nodes, pts } = m, n = nodes.length - 1, STEP = 16, rows = Math.ceil((m.end - m.start) / STEP), gap = wide / 2 + 30 * u
  const want = nodes.map((o, i) => (i % 2 ? o.x + o.side * o.R + gap : W * (tall ? 1.1 : i ? 0.985 : 0.9)))
  const most = new Array(rows + 1).fill(-1e4)
  for (const [x, y] of pts) { const j = Math.round((y - m.start) / STEP); if (j >= 0 && j <= rows) most[j] = Math.max(most[j], x) }
  let line = most.map((_, j) => {
    const q = clamp((m.start + j * STEP) / D, 0, n), i = Math.min(n - 1, Math.floor(q)), f = q - i
    let x = mix(want[i], want[i + 1], ease(clamp(tall ? (f - 0.52) / 0.3 : (f - 0.32) / 0.36)))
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

// Houses, palms, boats: each tries a few random places until it finds a free one. The text, the photos and the road stay clear.
function scatter(m) {
  const { W, v, u, tall, wide, R, mid, nodes } = m, roll = dice(11), items = (m.items = []), keep = [], thin = m.pts.filter((_, i) => i % 5 === 0)
  const text = nodes.slice(1).map((o) => (tall ? [-W, o.y + R + wide / 2 - 4, W * 2, o.y + R + v * 0.34] : o.side > 0 ? [o.x + o.R, o.y - v * 0.22, W * 1.02, o.y + v * 0.22] : [-W * 0.02, o.y - v * 0.22, o.x - o.R, o.y + v * 0.22]))
  const free = (x, y, q, water) => {
    for (const o of nodes) if (Math.hypot(x - o.x, y - o.y) < o.r * 1.06 + q) return false
    for (const t of text) if (x + q > t[0] && x - q < t[2] && y + q > t[1] && y - q < t[3]) return false
    for (const k of keep) if (Math.hypot(x - k.x, y - k.y) < q + k.q) return false
    for (const k of items) if (Math.hypot(x - k.x, y - k.y) < (q + k.q) * 0.92) return false
    for (const d of [-q, 0, q]) { const c = m.coast(y + d); if (water ? x - q < c + 34 * u : x + q > c - 12 * u) return false }
    if (Math.abs(y - m.rail.y - (x - W / 2) * m.rail.slope) < q + 16 * u) return false
    if (water) return true
    return !thin.some(([a, b]) => Math.abs(b - y) < q + wide && Math.hypot(a - x, b - y) < q * 0.96 + wide / 2 + 6 * u)
  }
  const turn = (kind) => (kind === 'palm' ? roll() * TAU : STRAIGHT.includes(kind) ? mix(-0.14, 0.14, roll()) : mix(-0.4, 0.4, roll()))
  // the Ribat and the theatre stand where they can be seen from their stop, below the text
  const low = (zone, kind, x, s, y) => { const o = nodes[zone], size = s * u; items.push({ kind, look: 0, x: x * W, y: o.y + y, q: room(kind) * size * 0.9, s: size, a: -0.06, t: 0, zone }); keep.push({ x: x * W + (kind === 'fort' ? 50 * size : 0), y: o.y + y - 120 * size, q: 60 * size }) } // room for the flag, and for the beams of light
  low(4, 'fort', tall ? 0.42 : 0.15, tall ? 0.84 : 0.82, tall ? R + v * 0.34 + 130 * u : v * 0.475)
  low(6, 'theatre', tall ? 0.42 : 0.17, tall ? 1.05 : 0.95, tall ? R + v * 0.34 + 106 * u : v * 0.415)
  // a boat sails around its place, so the whole round has to be free
  const round = (x, y, q) => {
    const k = { x, y, a: Math.PI / 2 + mix(-0.5, 0.5, roll()), rx: mix(26, 84, roll()) * u, t: roll() * TAU }
    k.ry = k.rx * 0.5
    k.speed = ((roll() < 0.5 ? -1 : 1) * 15 * u) / k.rx
    for (let i = 0; i < 8; i++) { const p = sail({ ...k, t: (i / 8) * TAU }, 0); if (!free(p.x, p.y, q * 0.8, true)) return null }
    return { ...k, q: q * 0.8 + k.rx * 0.6 }
  }
  LAND.forEach(([, list], zone) => {
    const a = zone ? m.bands[zone].y : m.start, b = m.bands[zone + 1]?.y ?? m.end, side = zone < 2 ? 0.42 : 0.14 // the first stops are seen from higher up
    const put = (kind, tries, size, water) => {
      for (let k = 0; k < tries; k++) for (let t = 0; t < (water ? 40 : 14); t++) {
        const s = size * u * mix(0.88, 1.12, roll()), q = room(kind) * s * 0.86, x = mix(-side, 1 + side, roll()) * W, y = mix(a, b, roll())
        if (!free(x, y, q, water)) continue
        const boat = water && round(x, y, q)
        if (water && !boat) continue
        items.push({ kind, look: looks(kind) ? 1 + Math.floor(roll() * looks(kind)) : 0, x, y, q, s, a: turn(kind), t: roll() * TAU, zone, ...boat })
        break
      }
    }
    for (const [kind, tries, size] of list) put(kind, tries, size, false)
    put('boat', BOATS[zone], 0.95, true)
  })

  // windows at night, around the last stop
  m.lights = []
  for (const k of items) if (k.zone === nodes.length - 1 && k.kind === 'houses') for (let j = 0; j < 9; j++) m.lights.push({ x: k.x + (roll() - 0.5) * k.q * 1.5, y: k.y + (roll() - 0.5) * k.q * 1.05, r: mix(1.6, 3, roll()) * u, from: mix(0.08, 0.85, roll()), t: roll() * TAU })
  // and the lamps along the road, on both sides. They go on in front of the minibus.
  const last = nodes[nodes.length - 1], d0 = m.stops[nodes.length - 1][0] - v * 1.1, d1 = m.stops[nodes.length - 1][1] + v * 1.2
  for (let d = d0, k = 0; d < d1; d += 74 * u, k++) {
    const q = along(m, d), s = (k % 2 ? 1 : -1) * (wide / 2 + 9 * u), x = q.x - Math.sin(q.a) * s, y = q.y + Math.cos(q.a) * s
    if (Math.hypot(x - last.x, y - last.y) > last.r * 1.06) m.lights.push({ x, y, r: 2.7 * u, from: 0.1 + (0.75 * (d - d0)) / (d1 - d0), lamp: true, t: k })
  }
  // clouds between the stops, higher than everything else
  m.clouds = []
  const high = [[0.02, -0.38], [0.98, 0.3], [-0.22, 0.28], [1.2, -0.3], [0.3, 0.78]]
  for (let i = 0; i < nodes.length - 1; i++) for (let k = 0; k < (i ? 2 : 5); k++) m.clouds.push({ x: (i ? [0.02, 0.94][k] : high[k][0]) * W, y: i ? (i + 0.5) * m.D + (k - 0.5) * v * 0.3 : high[k][1] * v, s: mix(0.9, 1.5, roll()) * u, flip: roll() < 0.5 })
  settle(m, roll, (x, y, q) => !text.some((t) => x + q > t[0] && x - q < t[2] && y + q > t[1] && y - q < t[3]))
}

// Where the minibus is after `d` pixels of road, and where it looks
export function along({ pts }, d) {
  let a = 0, b = pts.length - 1
  while (b - a > 1) { const c = (a + b) >> 1; if (pts[c][2] < d) a = c; else b = c }
  const p = pts[a], q = pts[b], t = clamp((d - p[2]) / (q[2] - p[2] || 1)), back = pts[Math.max(0, a - 3)], front = pts[Math.min(pts.length - 1, b + 3)]
  return { x: mix(p[0], q[0], t), y: mix(p[1], q[1], t), a: Math.atan2(front[1] - back[1], front[0] - back[0]) }
}

// A picture, drawn the first time it is needed. `prepare` draws them all ahead of time, with a pause after each.
const draft = (m, kind, look, dpr) => (m.pics[kind + look] ??= picture(kind, look, Math.min(2, dpr * m.u * 1.2)))
export async function prepare(m, dpr, pause) {
  const layers = (kind) => LAYERS[kind]?.map((l) => l[0]) || [kind], all = new Set(['cloud0', 'shade0'])
  for (const k of m.items) for (const kind of layers(k.kind)) all.add(kind + (looks(kind) ? k.look : 0))
  for (const id of all) if (!m.pics[id]) { draft(m, id.slice(0, -1), Number(id.slice(-1)), dpr); await pause() }
}

// g is already in the world of the map. y0, y1: the part on the screen. dusk: 0 day, 1 night. done: how far the minibus has come. metro: how far the train is, 0 to 1
export function drawMap(m, g, { y0, y1, now, dusk, done, dpr, metro }) {
  const { W, u, wide } = m, { shore, shoreAt, road, roadAt, land } = stretch(m, y0, y1), beach = m.tall ? u * 0.7 : u, left = -W * 0.6, span = W * 2.2, day = 1 - clamp(dusk * 2 - 1), night = 1 - day, line = (path, color, width) => { g.strokeStyle = color; g.lineWidth = width; g.stroke(path) }
  g.fillStyle = SEA
  g.fillRect(left, y0, span, y1 - y0)
  g.lineJoin = g.lineCap = 'round'
  line(shore, SHALLOW, 96 * beach)
  line(shore, SKY, 50 * beach)
  surf(m, g, now, beach, shore, shoreAt)
  line(shore, '#fff', (14 + 5 * Math.sin(now * 0.82)) * beach)
  g.save()
  g.clip(land)
  m.bands.forEach((b, i) => {
    if ((m.bands[i + 1]?.y ?? 1e9) + 80 < y0 || (b.y ?? -1e9) - 80 > y1) return
    g.fillStyle = b.color
    if (b.path) g.fill(b.path); else g.fillRect(left, y0, span, y1 - y0)
  })
  line(shore, SAND, 36 * beach)
  g.restore()
  water(m, g, now, y0, y1, day)

  const { y: ry, slope } = m.rail, rails = ry > y0 - W * 0.2 && ry < y1 + W * 0.2
  const onRails = (draw) => { g.save(); g.translate(W / 2, ry); g.rotate(Math.atan(slope)); g.scale(u, u); draw(); g.restore() }
  if (rails) onRails(() => {
    const track = (y, color, width, dash = []) => { g.strokeStyle = color; g.lineWidth = width; g.setLineDash(dash); g.beginPath(); g.moveTo((-W * 1.1) / u, y); g.lineTo((W * 1.1) / u, y); g.stroke() }
    g.lineCap = 'butt'
    track(0, CREAM, 26)
    track(0, '#a9763f', 18, [3.5, 9])
    track(-5, '#4a5a6c', 2)
    track(5, '#4a5a6c', 2)
  })

  // the road, with the way the minibus has come in yellow
  g.save(); g.translate(5 * u, 7 * u); line(road, 'rgba(60,35,10,.16)', wide + 6 * u); g.restore()
  line(road, CREAM, wide + 8 * u)
  line(road, ASPHALT, wide)
  g.lineCap = 'butt'
  g.setLineDash([15 * u, 15 * u])
  g.lineDashOffset = roadAt
  line(road, CREAM, 2.6 * u)
  g.lineDashOffset = 0
  if (done > roadAt) { g.setLineDash([done - roadAt, 1e6]); line(road, SUN, 4 * u) }
  g.setLineDash([])

  const pic = (kind, look = 0) => draft(m, kind, look, dpr)
  const stamp = (p, x, y, a, s) => {
    const r = p.r * s, c = Math.cos(a), d = Math.sin(a)
    g.save()
    g.transform(c, d, -d, c, x, y)
    g.drawImage(p.image, -r, -r, 2 * r, 2 * r)
    g.restore()
  }
  for (const k of m.items) {
    if (k.y + k.q * 1.5 < y0 || k.y - k.q * 1.5 > y1) continue
    if (LAYERS[k.kind]) {
      const w = wind(k.x, k.y, now, u)
      for (const [kind, turns, leans, falls] of LAYERS[k.kind]) {
        if (falls) g.globalAlpha = 0.17
        stamp(pic(kind, k.look && kind !== 'palm' ? k.look : 0), k.x - leans * w * k.s + falls * k.s, k.y + falls * 1.3 * k.s + leans * 0.2 * w * k.s, k.a + turns * w, k.s)
        g.globalAlpha = 1
      }
    } else if (k.kind === 'boat') {
      const b = sail(k, now)
      stamp(pic('boat', k.look), b.x, b.y, b.a + Math.sin(now * 1.3 + k.t) * 0.05, k.s)
    } else {
      stamp(pic(k.kind, k.look), k.x, k.y, k.a, k.s)
      if (k.kind === 'field') { g.save(); g.translate(k.x, k.y); g.rotate(k.a); g.scale(k.s, k.s); corn(g, k, now); g.restore() }
      if (k.kind === 'fort') { g.save(); g.translate(k.x, k.y); g.rotate(k.a); g.scale(k.s, k.s); g.translate(80, -146); flag(g, now); g.restore() }
    }
  }
  if (rails && metro > 0 && metro < 1) onRails(() => { g.translate(mix(W, -W * 0.95, metro) / u, 0); train(g) })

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
      lights(m, g, now, y0, y1, b)
      for (const k of m.items) if (k.kind === 'theatre' && k.y + 200 * u > y0 && k.y - 200 * u < y1) { g.save(); g.translate(k.x, k.y); g.rotate(k.a); g.scale(k.s, k.s); g.globalAlpha = 0.45 * b; stamp(pic('theatre'), 0, 0, 0, 1); g.globalAlpha = 1; show(g, now, b); g.restore() } // its own lights show the rows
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
