// The map of a programme page: the way in, as Selim asked for it (19 December 2026). A plain road through olive groves, then the car crosses
// a railway and a train passes behind it, then a bridge over a bay, with boats that sail under it and birds, and the airport at the end.
// Seen from above in the flat style of the home map. The road passes one lens for every step.
// Everything gets its place once for the size of the screen, like map.js.
import { STEPS } from '../content.js'
import { BLUE, CREAM, INK, RED, SHADE, SKY, SUN, TAU, box, dice, dot, line, oval, put } from './palette.js'
import { looks, picture, room } from './sprites.js'
import { barriers } from './folk.js'
import { gulls, water, wind } from './life.js'
import { draft, keep, skipAt } from './map.js'

const N = STEPS.length
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const ease = (t) => t * t * (3 - 2 * t)
const ASPHALT = '#3c4a5a', WALL = '#fffdf7', WATER = '#a3d8e2', SHALLOW = '#c3e7ea'
export const RAIL = 1, BAY = 2 // the step with the railway, and the one with the bridge

// The land of each step: its colour, a darker tone for patches and grain, what has a place of its own as [kind, where, size, look]
// (where: 'up' or 'down' of the words, 'any' anywhere in the area) and what fills the rest as [kind, how many, size].
const LAND = [
  ['#dccb78', '#b9a54f', [['press', 'down', 1], ['olives', 'up', 1, 2], ['olives', 'down', 1, 1], ['press', 'any', 0.9], ['olives', 'any', 1.1, 1], ['olives', 'any', 1, 2]], [['olives', 26, 1], ['cactus', 26, 0.9], ['olive', 150, 1], ['palm', 14, 1], ['tree', 20, 0.9]]],
  ['#b7d088', '#93b462', [['citrus', 'up', 1], ['plots', 'down', 1], ['citrus', 'down', 0.9], ['plots', 'any', 1], ['citrus', 'any', 1], ['plots', 'up', 0.9]], [['plots', 10, 0.95], ['citrus', 12, 0.95], ['tree', 36, 1], ['olive', 90, 1], ['palm', 10, 1]]],
  ['#f2e1d4', '#dcbfab', [['lagoon', 'any', 0.9], ['pans', 'any', 1, 1], ['pans', 'any', 1, 2], ['heaps', 'any', 0.9]], [['pans', 10, 0.9], ['lagoon', 6, 0.9], ['heaps', 8, 0.9], ['tamarisk', 110, 1], ['palm', 10, 1]]],
  ['#e6dbbd', '#c9b98f', [['tower', 'any', 1], ['parking', 'any', 0.9, 1], ['parking', 'any', 0.9, 2], ['parking', 'any', 0.9, 3]], [['palm', 40, 1], ['tree', 30, 1], ['tamarisk', 50, 1]]],
]
// What the wind moves, as layers: [picture, how far it turns, how far it leans, how far its shadow lies]
const LAYERS = { palm: [['palmshade', -0.1, 3, 6], ['palm', -0.12, 5, 0], ['crown', -0.24, 8, 0]], tree: [['treeshade', 0, 0, 0], ['tree', 0, 3.2, 0]] }
const STRAIGHT = ['press', 'olives', 'olive', 'citrus', 'plots', 'pans', 'heaps', 'parking', 'terminal', 'tower', 'lagoon']
const HOME = ['palm', 'palmshade', 'crown', 'tree', 'treeshade', 'cactus', 'parking', 'cloud', 'shade', 'boat'] // pictures of the home map, used here too

// The steps stand in a row and the camera travels sideways from one to the next. At every step the screen looks the same:
// on a computer the lens on the right where the cover had it, the words on its left; on a phone the lens at the top, the
// words under the road. L: where the lens stands on the screen, D: how far apart two steps are, a little more than a screen,
// so the land changes in the gap between two screens.
export function plan(W, v, tall) {
  const u = tall ? clamp(Math.min(v / 844, W / 390) * 0.62, 0.5, 0.95) : clamp(Math.min(v / 900, W / 1440), 0.6, 1.35)
  const wide = (tall ? 46 : 52) * u // the road
  const rim = (tall ? 14 : 11.5) * u, gap = 6 * u, bar = tall ? 66 : 84
  // on a computer the lens leaves room above it for a strip of land, and under the road for the runway
  const r = tall ? Math.min(W * 0.372, v * (v > 750 ? 0.205 : 0.185)) : Math.min(v * 0.29, W * 0.2, (0.79 * v - bar - rim - gap - wide) / 2)
  const R = r + rim + gap + wide / 2, half = v < 480 ? 0.36 : v < 720 ? 0.27 : 0.22 // half: how tall the words may be, from the middle
  const mid = tall ? bar + 12 + r + rim : (bar + 0.06 * v + r + 0.85 * v - R - wide / 2) / 2
  const L = tall ? W / 2 : W * 0.74, D = W * (tall ? 1.3 : 1.25)
  // the road touches the bottom of every lens and rises a little between them, never into the words
  const hump = tall ? Math.min(((D * D) / (2 * Math.PI ** 2 * R)) * 0.6, v * 0.05) : clamp(R - wide / 2 - v * half - 8 * u, 0, v * 0.07)
  const m = { W, v, u, tall, wide, r, rim, R, mid, L, D, bar, half, hump, gap, start: L - W * 1.8, end: L + (N - 1) * D + W * 1.6, pics: {}, marks: [] }
  m.nodes = Array.from({ length: N }, (_, i) => ({ x: L + i * D, y: mid, r, R }))
  // The words of a step, [left, right] on the screen, and the lane beside them where the train and the boats pass: between the words and
  // the lens, on a phone at the left edge of the screen. On a small window the words make room for it.
  const edge = L - r - rim, room_ = edge - W * 0.05 - 432, roomy = room_ > 124 * u // 432: how wide the words get at most
  m.lane = tall ? Math.min(edge / 2, 30 * u) : roomy ? W * 0.05 + 432 + room_ * 0.5 : edge - 44 * u
  m.words = m.nodes.map((_, i) => { const beside = i === RAIL || i === BAY; return tall ? [beside ? m.lane + 15 * u + 12 : 20, W - 16] : [W * 0.05, beside && !roomy ? edge - 88 * u : edge - W * 0.035] })
  road(m)
  // every land begins on a wavy line, in the gap between two screens
  const wave = (y, i) => Math.sin((y / v) * 5 + i * 2.3) * 30 * u + Math.sin((y / v) * 13 + i * 1.1) * 10 * u
  m.bands = LAND.map(([color], i) => {
    if (!i) return { color }
    const x = m.nodes[i].x - L - (D - W) / 2, path = new Path2D(), far = m.end + W * 2, at = (y) => x + wave(y, i)
    path.moveTo(far, -v * 2)
    for (let y = -v * 2; y <= v * 3; y += 24) path.lineTo(at(y), y)
    path.lineTo(far, v * 3)
    return { color, path, x, at }
  })
  crossing(m, wave)
  scatter(m)
  return m
}

// The road, as a line of points [x, y, distance from the start], and where the minibus waits under each lens
function road(m) {
  const { nodes, mid, R, hump, D } = m, x0 = nodes[0].x, pts = (m.pts = []), STEP = 6
  const at = (m.roadAt = (x) => mid + R - (hump * (1 - Math.cos((TAU * (x - x0)) / D))) / 2)
  for (let x = m.start, d = 0; x <= m.end; x += STEP) { const q = pts[pts.length - 1], y = at(x); if (q) d += Math.hypot(x - q[0], y - q[1]); pts.push([x, y, d]) }
  m.stops = nodes.map((o) => { const k = (o.x - m.start) / STEP, a = Math.floor(k); return mix(pts[a][2], pts[a + 1][2], k - a) })
  m.road = new Path2D()
  pts.forEach(([x, y], i) => { if (i % 3 === 0 || i === pts.length - 1) m.road.lineTo(x, y) }) // every third point is smooth enough, and quicker to draw
}

// What the road crosses. The railway comes just before the lens of its step, so the car is over it as the camera arrives. The bay begins in the
// gap before its step and ends behind its lens, so the words and the lens stand over the water and the road is a long bridge.
function crossing(m, wave) {
  const { v, u, W, wide, tall, nodes, L, lane } = m, half = v / 2, lean = tall ? 0 : 0.03
  const x = nodes[RAIL].x - L + lane, at = (y) => x + (y - m.roadAt(x)) * lean, yy = m.roadAt(x), d = along(m.pts, x)
  m.rail = { at, x, yy, d, a: Math.atan2(m.roadAt(x + 8) - m.roadAt(x - 8), 16), tilt: Math.atan(lean), shut: 0, t: null, wait: 0 } // t: where the front of the train is, null: there is none
  const a = m.bands[BAY].at, sx = nodes[BAY].x - L, b = (y) => sx + W * (tall ? 1.1 : 0.955) + wave(y * 1.2, 5) * (tall ? 0.6 : 0.8)
  // only as high as the camera sees between two steps, and filled shapes without a clip: the water is drawn on every frame of the drive
  const TOP = -0.5 * v, LOW = 1.5 * v, strip = (f, g) => { const p = new Path2D(); for (let y = TOP; y <= LOW; y += 24 * u) p.lineTo(f(y), y); for (let y = LOW; y >= TOP; y -= 24 * u) p.lineTo(g(y), y); return p }
  const shallows = [[42, SHALLOW], [17, '#dcf2f0'], [6.5, '#fff'], [-4.5, '#fff6da']].map(([w, color], i, all) => [color, i === 3 ? [strip((y) => a(y) + w * u, a), strip(b, (y) => b(y) - w * u)] : [strip(a, (y) => a(y) + w * u), strip((y) => b(y) - w * u, b)]])
  // the bridge: the stretch of road over the water, a little of it on the land
  const ends = [a(half * 1.6) - 26 * u, b(half * 1.6) + 26 * u], deck = new Path2D(), under = new Path2D(), piers = []
  m.pts.forEach(([px, py], i) => { if (i % 3 || px < ends[0] || px > ends[1]) return; deck.lineTo(px, py); if (px > ends[0] + 20 * u && px < ends[1] - 20 * u) under.lineTo(px, py) }) // under: its shadow on the water
  for (let px = ends[0] + 60 * u; px < ends[1] - 40 * u; px += 104 * u) if (Math.abs(px - sx - lane) > 34 * u) piers.push({ x: px, y: m.roadAt(px), a: Math.atan2(m.roadAt(px + 8) - m.roadAt(px - 8), 16) })
  m.bay = { a, b, area: strip(a, b), shallows, deck, under, piers, d: m.pts.find((p, i) => i % 3 === 0 && p[0] >= ends[0])[2], lane: sx + lane, x0: ends[0], x1: ends[1], sx }
}
// How far along the road the point at x is
const along = (pts, x) => pts.find((p) => p[0] >= x)[2]

// Every picture tries a few random places until it finds a free one. The words, the photos and the road stay clear.
function scatter(m) {
  const { W, v, u, tall, wide, r, rim, R, mid, L, D, bar, half, nodes } = m, items = (m.items = [])
  let roll = dice(29)
  const foot = v * 0.34, screen = (o) => o.x - L // where the screen begins at a step
  m.text = nodes.map((o) => (tall ? [screen(o) + 4, mid + R + wide / 2 - 4, screen(o) + W - 4, mid + R + foot] : [screen(o) + W * 0.05 - 12 * u, mid - v * half, o.x - r - rim - W * 0.035 + 12 * u, mid + v * half]))
  const s0 = skipAt(W, v, tall), keepOff = [...m.text, ...nodes.map((o) => [screen(o) + s0[0], s0[1], screen(o) + s0[2], s0[3]])]
  const words = (x, y, q, h = q) => keepOff.some((t) => x + q > t[0] && x - q < t[2] && y + h > t[1] && y - h < t[3])
  const clear = (x, y, q, h = q) => !words(x, y, q, h) && !nodes.some((o) => Math.hypot(Math.max(0, Math.abs(x - o.x) - q + h), y - o.y) < o.r * 1.12 + h)
  const onRoad = (x, y, q, w = 0) => [x - w, x, x + w].some((p) => Math.abs(y - m.roadAt(p)) < q * 0.96 + wide / 2 + 8 * u)
  const boxes = (x, y, w, h) => items.some((k) => k.w && Math.abs(k.x - x) < w + k.w && Math.abs(k.y - y) < h + k.h)
  const dry = (x, y, q) => Math.abs(x - m.rail.at(y)) > q + 22 * u && (x + q < Math.min(m.bay.a(y - q), m.bay.a(y + q)) - 8 * u || x - q > Math.max(m.bay.b(y - q), m.bay.b(y + q)) + 8 * u) // not on the rails, not in the water
  const free = (x, y, q) => clear(x, y, q) && dry(x, y, q) && !onRoad(x, y, q) && items.every((k) => Math.hypot(x - k.x, y - k.y) > (q + k.q) * 0.92 && (!k.w || Math.abs(x - k.x) > q + k.w || Math.abs(y - k.y) > q + k.h))
  const turn = (kind) => (kind === 'palm' ? roll() * TAU : STRAIGHT.includes(kind) ? mix(-0.12, 0.12, roll()) : mix(-0.4, 0.4, roll()))
  const add = (kind, x, y, s, zone, look, more) => items.push({ kind, look: look || (KIND[kind] ? 0 : looks(kind) ? 1 + Math.floor(roll() * looks(kind)) : 0), x, y, q: size(kind) * s * 0.86, s, a: turn(kind), t: roll() * TAU, zone, ...more })
  // each land, from the left: the first and the last reach as far as the camera sees while it rises and goes down
  const edge = (zone) => (zone ? m.bands[zone].x : screen(nodes[0]) - W * 0.6), end = (zone) => m.bands[zone + 1]?.x ?? screen(nodes[N - 1]) + W * 1.6
  const zoned = (f) => LAND.forEach(([, , own, rest], zone) => f(zone, own, rest, edge(zone), end(zone)))
  const TOP = -0.06 * v, LOW = 1.06 * v // what the camera sees between two steps

  // The airport, at the last step: the runway under the road, the terminal above the words (anywhere near it on a phone)
  const last = nodes[N - 1], sx = screen(last), width = (tall ? 30 : 46) * u
  // on a phone between the words and the skip button, as far as there is room
  const under = mid + R + foot
  const ry = tall ? Math.max(under + width / 2, Math.min(under + (v - under) * 0.5, s0[1] - width / 2 - 4 * u)) : mid + R + wide / 2 + 36 * u + width / 2, x0 = sx + W * 0.04, x1 = last.x + W * 1.8
  m.runway = { x0, x1, y: ry, w: width }
  items.push({ kind: 'strip', x: (x0 + x1) / 2, y: ry, q: 0, w: (x1 - x0) / 2, h: width / 2 + 30 * u, s: u, zone: N - 1 })
  const room_ = mid - v * half - 6 * u - bar
  for (let t = 0; t < 200; t++) {
    const up = !tall && t < 100, s = up ? Math.min(0.8, room_ / 236) * u : 0.62 * u
    if (up && s < 0.42 * u) continue
    const w = KIND.terminal[0] * s, h = 112 * s, x = up ? mix(sx + w, sx + W - w * 0.5, roll()) : mix(edge(N - 1) + w, sx + W * 1.4, roll()), y = up ? bar + room_ / 2 : mix(TOP + h, LOW - h, roll())
    if (!clear(x, y, w, h) || onRoad(x, y, h, w) || boxes(x, y, w, h)) continue
    items.push({ kind: 'terminal', look: 0, x, y, q: w, w, h, s, a: 0, t: 0, zone: N - 1 })
    break
  }

  // the places, first where they are seen from the step (above the words or under the road), otherwise anywhere in their land
  zoned((zone, own, _, a, b) => {
    roll = dice(30 + zone) // every land has its own dice, so a change in one leaves the others as they are
    const sx = screen(nodes[zone]), strips = { up: tall ? null : [bar - 4 * u, mid - v * half], down: tall ? [mid + R + foot, v + 24 * u] : [mid + R + wide / 2 + 6 * u, v + 24 * u] }
    for (const [kind, where, sz, look] of own) {
      const s = sz * u, q = size(kind) * s * 0.86, strip = strips[tall && where === 'up' ? 'down' : where]
      for (let t = 0; t < 260; t++) {
        const late = !strip || t > 160, [y0, y1] = late ? [TOP, LOW] : strip, spread = Math.max(6, (y1 - y0) / 2 - q * 0.62)
        const x = late ? mix(a + q, b - q, roll()) : mix(sx - 0.02 * W, sx + W * 1.02, roll()), y = (y0 + y1) / 2 + (roll() * 2 - 1) * spread
        if (!free(x, y, q)) continue
        add(kind, x, y, s, zone, look)
        break
      }
    }
  })
  zoned((zone, _, rest, a, b) => {
    roll = dice(40 + zone)
    if (zone === BAY) a = m.bay.b(v / 2)
    for (const [kind, tries, sz] of rest) for (let k = 0; k < tries; k++) for (let t = 0; t < 14; t++) {
      const s = sz * u * mix(0.88, 1.12, roll()), x = mix(a, b, roll()), y = mix(-0.28, 1.28, roll()) * v
      if (free(x, y, size(kind) * s * 0.86)) { add(kind, x, y, s, zone); break }
    }
  })
  bay(m, words)
  // flamingos wade in every lagoon
  roll = dice(53)
  for (const k of items) if (k.kind === 'lagoon') k.birds = Array.from({ length: 5 + Math.floor(roll() * 3) }, () => ({ x: mix(-34, 34, roll()), y: mix(-16, 16, roll()), t: roll() * TAU, a: mix(-0.6, 0.6, roll()) + (roll() < 0.4 ? Math.PI : 0) }))
  items.sort((p, q) => (p.kind === 'strip') - (q.kind === 'strip') || p.y - q.y)

  // the ground: soft patches, and grain everywhere but under the words
  m.ground = LAND.map((_, zone) => {
    const a = edge(zone), b = end(zone), patches = [], holes = new Path2D()
    roll = dice(60 + zone)
    for (let i = 0; i < ((b - a) * 1.8 * v) / (62000 * u * u); i++) {
      const s = mix(0.45, 1.15, roll()) * u, x = mix(a, b, roll()), y = mix(-0.4, 1.4, roll()) * v
      if (clear(x, y, 100 * s, 40 * s)) patches.push({ x, y, s, flip: roll() < 0.5 ? -1 : 1 })
    }
    holes.rect(a - 120 * u, -2 * v, b - a + 240 * u, 5 * v)
    for (const t of m.text) if (t[2] > a && t[0] < b) holes.rect(t[0], t[1], t[2] - t[0], t[3] - t[1])
    return { patches, holes }
  })
  // clouds at the top and the bottom of every screen and in the gaps, seen only while the camera drives
  m.clouds = []
  for (const o of nodes) for (const [dx, y] of [[-(D - W) / 2 - 0.08 * W, 0.12], [-(D - W) / 2 + 0.1 * W, 0.96], [0.36 * W, -0.03], [0.78 * W, 1.03]]) m.clouds.push({ x: screen(o) + dx, y: y * v, s: mix(0.9, 1.5, roll()) * u, flip: roll() < 0.5 })
  // the clouds of the flight to the last step, on the screen. low: under the plane, they pass 1.6 times faster than the land.
  // high: at its height, each one meets the plane at its moment of the flight (at), so it always flies through them
  const air = dice(41), k = tall ? 0.7 : 1 // smaller on a phone, where the screen is narrow
  m.air = {
    low: Array.from({ length: 8 }, (_, n) => ({ x: ((n + air()) / 8) * W * 3.3 - W * 0.1, y: mix(-0.05, 1.05, air()) * v, s: mix(1.3, 2.1, air()) * u * k, flip: air() < 0.5 })),
    high: [[0.15, -0.03], [0.28, 0.04], [0.41, -0.02], [0.52, 0.03]].map(([at, dy]) => ({ at, dy: dy * v, dx: mix(-0.06, 0.06, air()) * W, s: mix(2, 2.7, air()) * u * k, flip: air() < 0.5 })),
  }
}

// What lives on the bay, clear of the words, the lens and the bridge: light on the water, the boats and the gulls
function bay(m, words) {
  const { W, v, u, tall, mid, R, bar, half, wide, nodes } = m, { a, b, sx, lane } = m.bay, roll = dice(77), foot = mid + R + v * 0.34
  const open = (x, y, q) => x - q > a(y) + 16 * u && x + q < b(y) - 16 * u && !words(x, y, q, 8 * u) && Math.hypot(x - nodes[BAY].x, y - mid) > m.r + m.rim + q && Math.abs(y - m.roadAt(x)) > wide / 2 + 30 * u && Math.abs(x - lane) > q + 22 * u
  const spots = (n, make) => Array.from({ length: n }, () => make(mix(a(0), b(0), roll()), mix(-0.1, 1.1, roll()) * v)).filter(Boolean)
  m.bay.life = {
    u,
    waves: spots(tall ? 70 : 130, (x, y) => { const l = mix(14, 34, roll()) * u; return open(x, y, l) && { x, y, l, group: Math.floor(roll() * 6) } }),
    glints: spots(tall ? 40 : 80, (x, y) => open(x, y, 10 * u) && { x, y, r: mix(5, 10, roll()) * u, t: roll() * TAU }),
  }
  // two boats sail up the lane and under the bridge, one after the other, and one lies at anchor where there is room
  m.bay.boats = [{ t: 0, look: 1, s: (tall ? 0.72 : 0.95) * u }, { t: 0.5, look: 4, s: (tall ? 0.66 : 0.8) * u }]
  const rest = tall ? [[0.8, (foot + v - 60) / 2, 2], [0.5, foot + 14, 3]] : [[0.13, (mid + R + wide / 2 + v) / 2 + 6 * u, 2], [0.31, (bar + mid - v * half) / 2 + 4 * u, 3]]
  m.bay.still = rest.filter(([x, y]) => open(sx + x * W, y, 26 * u)).map(([x, y, look], i) => ({ x: sx + x * W, y, look, s: 0.74 * u, a: 1.1 + i * 2.2, t: i * 2 }))
  // gulls cross above and below the words, not behind them. One flock after the other, so there is always one in the air
  const low = tall ? (v - 66 - foot > 60 ? foot + 18 * u : bar + 16) : mid + R + wide / 2 + 44 * u, high = tall ? bar + 16 : (bar + mid - v * half) / 2
  const button = skipAt(W, v, tall)[0] - 200 * u // the low ones come up from the edge of the screen, left of the skip button
  m.bay.sky = { W, u: u * (tall ? 1.15 : 1), flocks: [low, high, low + 12 * u].map((y, i) => ({ y, t: i * 8.7 + 3, rise: !tall && i !== 1 ? [button - W * 0.35, button, v - y + 110 * u] : null, birds: Array.from({ length: 4 + (i % 2) }, (_, n) => ({ x: n * mix(26, 42, roll()) * u, y: (n % 2 ? 1 : -1) * n * mix(8, 14, roll()) * u, t: roll() * TAU, s: mix(0.85, 1.15, roll()) * u })) })) }
}

// ---------- pictures ----------
// an olive tree from above: a lumpy grey-green crown and its shadow
const olive = (g, x, y, r, turn = 0) => {
  dot(g, x + r * 0.35, y + r * 0.45, r * 1.05, 'rgba(70,50,10,.22)')
  for (let i = 0; i < 5; i++) { const a = turn + (i / 5) * TAU; dot(g, x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, r * 0.6, '#84975f') }
  dot(g, x, y, r * 0.62, '#93a56d'); dot(g, x - r * 0.3, y - r * 0.32, r * 0.34, '#b4c291'); dot(g, x + r * 0.18, y - r * 0.5, r * 0.18, '#c3cfa2')
}
const leafy = (g, x, y, r, c, light) => { dot(g, x + r * 0.3, y + r * 0.4, r, SHADE); dot(g, x, y, r, c); dot(g, x - r * 0.3, y - r * 0.3, r * 0.55, light) }
const block = (g, x, y, w, h, c = WALL) => { box(g, x + 6, y + 8, w, h, SHADE); box(g, x + 3, y + 4, w, h, '#d7b88a'); box(g, x, y, w, h, c); g.strokeStyle = 'rgba(150,110,60,.22)'; g.lineWidth = 1.6; g.strokeRect(x + 4, y + 4, w - 8, h - 8) }
const puffs = (g, color) => { g.fillStyle = color; g.beginPath(); for (const [x, y, r] of [[-62, 8, 30], [-28, -10, 40], [18, -14, 46], [58, 4, 34], [0, 14, 40], [84, 16, 20]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU) } g.fill() }

// An airliner from above, its nose to the right. tail: the colour of its tail. No company: a plane of no airline at all.
export function jet(g, tail = RED, shadow = 'rgba(30,25,10,.24)', only) {
  const body = (c, d = 0) => {
    g.fillStyle = c
    g.beginPath() // the wings, swept back
    g.moveTo(14 + d, -6 + d); g.lineTo(-16 + d, -56 + d); g.lineTo(-27 + d, -56 + d); g.lineTo(-12 + d, -6 + d); g.lineTo(-12 + d, 6 + d); g.lineTo(-27 + d, 56 + d); g.lineTo(-16 + d, 56 + d); g.lineTo(14 + d, 6 + d); g.fill()
    g.beginPath() // the tailplane
    g.moveTo(-44 + d, -4 + d); g.lineTo(-58 + d, -21 + d); g.lineTo(-64 + d, -21 + d); g.lineTo(-58 + d, -4 + d); g.lineTo(-58 + d, 4 + d); g.lineTo(-64 + d, 21 + d); g.lineTo(-58 + d, 21 + d); g.lineTo(-44 + d, 4 + d); g.fill()
    g.beginPath(); g.roundRect(-66 + d, -6.5 + d, 124, 13, [6.5, 30, 30, 6.5]); g.fill()
  }
  if (shadow) body(shadow, 7)
  if (only) return
  body('#e6eaee')
  box(g, -64, -6.5, 118, 13, '#fbfaf6', [6.5, 30, 30, 6.5])
  g.fillStyle = '#d3d9df'; g.beginPath(); g.moveTo(14, -6); g.lineTo(-16, -56); g.lineTo(-20, -56); g.lineTo(5, -6); g.fill(); g.beginPath(); g.moveTo(14, 6); g.lineTo(-16, 56); g.lineTo(-20, 56); g.lineTo(5, 6); g.fill()
  for (const y of [-27, 27]) { box(g, -4, y - 4, 16, 8, '#9aa6b2', 3); box(g, 9, y - 3, 3, 6, '#5d6b78', 1) }
  box(g, -66, -2.5, 22, 5, tail, 2.5) // the fin, seen from above
  g.fillStyle = tail; g.beginPath(); g.moveTo(-50, -2.5); g.lineTo(-64, -12); g.lineTo(-64, 12); g.lineTo(-50, 2.5); g.fill()
  box(g, 46, -4.6, 7, 9.2, '#2c3e52', [2, 4, 4, 2]) // the windows of the cockpit
  g.fillStyle = 'rgba(44,62,82,.55)'; for (let x = -38; x < 40; x += 6) g.fillRect(x, -5, 2.4, 1.6)
}

const art = {
  // an olive grove: rows of grey-green trees on ploughed earth. look 2: the rows are offset
  olives(g, look) {
    const r = dice(look * 7 + 3)
    box(g, -86, -58, 172, 116, look === 2 ? 'rgba(196,160,92,.55)' : 'rgba(184,146,80,.5)', 14)
    g.strokeStyle = 'rgba(120,80,30,.14)'; g.lineWidth = 2
    for (let y = -50; y < 56; y += 8) { g.beginPath(); g.moveTo(-80, y); g.lineTo(80, y); g.stroke() }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) olive(g, -68 + i * 27 + (look === 2 && j % 2 ? 13 : 0) + (r() - 0.5) * 3, -39 + j * 26 + (r() - 0.5) * 3, mix(9.5, 11.5, r()), r() * TAU)
  },
  olive(g) { olive(g, 0, 0, 11) },
  // an orange grove: rows of round green trees full of fruit
  citrus(g) {
    const r = dice(23)
    box(g, -88, -56, 176, 112, 'rgba(120,160,70,.4)', 12)
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) {
      const x = -70 + i * 28, y = -39 + j * 26, s = mix(10, 11.5, r())
      leafy(g, x, y, s, '#4f9a58', '#78bd73')
      for (let k = 0; k < 5; k++) { const a = r() * TAU, d = r() * s * 0.75; dot(g, x + Math.cos(a) * d, y + Math.sin(a) * d, 1.9, '#f39a2e') }
    }
  },
  // vegetables in rows, every field in another green
  plots(g) {
    box(g, -84, -50, 172, 106, SHADE, 6); box(g, -88, -54, 176, 108, '#e9dcae', 6)
    for (const [x, y, w, h, c, light] of [[-84, -50, 78, 46, '#7fb35c', '#a3cd7a'], [-2, -50, 86, 46, '#a9c65e', '#c9dd88'], [-84, 0, 104, 50, '#98c06a', '#badb8c'], [24, 0, 60, 50, '#6fa757', '#94c476']]) {
      box(g, x, y, w, h, c, 3)
      g.strokeStyle = light; g.lineWidth = 3; g.lineCap = 'butt'
      for (let k = 5; k < (w > 80 ? h : w); k += 9) { g.beginPath(); if (w > 80) { g.moveTo(x + 4, y + k); g.lineTo(x + w - 4, y + k) } else { g.moveTo(x + k, y + 4); g.lineTo(x + k, y + h - 4) } g.stroke() }
    }
  },
  // a farm with its olive press: a white courtyard house, the round millstone, and jars of oil
  press(g) {
    block(g, -58, -44, 74, 30); block(g, -58, -14, 26, 50); block(g, -10, 16, 52, 22)
    dot(g, 4, 0, 19, SHADE); dot(g, 0, -4, 19, '#d8c39a'); dot(g, 0, -4, 13, '#b9a17a'); line(g, [[0, -4], [18, -16]], '#8c5a2c', 4); dot(g, 0, -4, 4, '#8c5a2c')
    for (const [x, y] of [[32, -34], [44, -26], [36, -18], [50, -38]]) { dot(g, x + 2, y + 3, 6, SHADE); dot(g, x, y, 6, '#c8743c'); dot(g, x - 1, y - 1, 2.6, '#e8a46a') }
  },
  // salt pans: shallow basins of different sizes between low banks of earth, a crust of salt on their edges. look 1: pink, 2: white and pale blue
  pans(g, look) {
    const colors = look === 1 ? ['#eeafbb', '#f4cbcf', '#e79aa8', '#f6dcdc', '#eab9bf', '#f2c2c8'] : ['#f8f3ec', '#d3e8ea', '#efe9df', '#c3e0e4', '#fbf8f2', '#dcecec'], rows = [[66, 48, 60], [46, 78, 52]]
    box(g, -94, -60, 194, 124, 'rgba(70,40,10,.1)', 6); box(g, -96, -62, 194, 124, '#e5cfba', 6)
    rows.forEach((row, j) => { let x = -92; row.forEach((w, i) => {
      const y = -58 + j * 60, c = colors[j * 3 + i]
      box(g, x, y, w - 4, 56, c, 3)
      g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 2, y + 2, w - 8, 3); g.fillRect(x + 2, y + 2, 3, 52)
      if ((i + j) % 2 === 0) for (let k = 0; k < 4; k++) oval(g, x + 12 + ((k * 19) % (w - 24)), y + 14 + ((k * 13) % 30), 6 - k, 3.5, 'rgba(255,255,255,.75)', k)
      x += w
    }) })
  },
  // heaps of salt along a bank
  heaps(g) {
    line(g, [[-52, 20], [52, 20]], '#e2cbb6', 10)
    for (const [x, r] of [[-36, 18], [-4, 22], [30, 17]]) {
      oval(g, x + 7, 8, r * 1.05, r * 0.95, SHADE)
      const l = g.createRadialGradient(x - r * 0.35, -r * 0.35, 1, x, 0, r)
      l.addColorStop(0, '#ffffff'); l.addColorStop(1, '#e7e2da')
      g.fillStyle = l; g.beginPath(); g.arc(x, 0, r, 0, TAU); g.fill()
      line(g, [[x - r * 0.55, -r * 0.2], [x + r * 0.45, r * 0.3]], 'rgba(200,190,175,.6)', 1.4)
    }
  },
  // shallow water where the flamingos wade
  lagoon(g) {
    const shape = (k, c, d = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(d, d, 62 * k, 30 * k, 0, 0, TAU); g.ellipse(-34 * k + d, 10 * k + d, 34 * k, 20 * k, 0.3, 0, TAU); g.ellipse(30 * k + d, -12 * k + d, 30 * k, 18 * k, -0.2, 0, TAU); g.fill() }
    shape(1.08, '#e8cfbf', 3); shape(1, '#b9dce6'); shape(0.82, '#cfe8ee')
  },
  tamarisk(g) { for (const [x, y, r] of [[-5, 2, 8], [5, -3, 9], [3, 6, 6]]) leafy(g, x, y, r, '#8aa287', '#b3c7ae') },
  // the control tower, its glass room seen from above
  tower(g) {
    dot(g, 7, 9, 22, SHADE); dot(g, 0, 0, 22, '#e7e2d6'); dot(g, 0, 0, 17, '#4f8fb0'); dot(g, 0, 0, 12.5, '#f6f3ec'); dot(g, 0, 0, 4, RED)
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.2
    for (let i = 0; i < 12; i++) put(g, 0, 0, (i / 12) * TAU, () => { g.beginPath(); g.moveTo(12.5, 0); g.lineTo(17, 0); g.stroke() })
  },
  // the terminal: a long roof with skylights, the glass front, bridges to three planes, and lines painted on the apron
  terminal(g) {
    box(g, -176, -18, 352, 128, '#cbc4b3', 6)
    g.strokeStyle = '#f2c14e'; g.lineWidth = 2
    for (const x of [-112, 0, 112]) { g.beginPath(); g.moveTo(x, 2); g.lineTo(x, 104); g.stroke() }
    for (const [x, c] of [[-112, RED], [0, SKY], [112, BLUE]]) put(g, x, 66, -TAU / 4, () => { g.scale(0.62, 0.62); jet(g, c) })
    for (const x of [-112, 0, 112]) { box(g, x - 22, -14, 6, 30, SHADE); box(g, x - 25, -18, 6, 30, '#e6e2da'); box(g, x - 25, 8, 25, 6, '#e6e2da', 2) }
    box(g, -164, -72, 336, 60, SHADE, 4); box(g, -170, -78, 340, 60, '#f6f3ec', 4)
    for (let x = -156; x < 160; x += 26) box(g, x, -70, 14, 44, '#c5dbe6', 2)
    box(g, -170, -24, 340, 6, '#4f8fb0')
    box(g, -170, -104, 340, 22, '#5b6876', 3); line(g, [[-160, -93], [160, -93]], 'rgba(251,243,226,.7)', 1.4)
    for (let x = -150; x < 160; x += 60) { dot(g, x + 3, -110, 8, SHADE); dot(g, x, -112, 8, '#5f8f55') }
  },
}
// half of the width of each, and its looks
const KIND = { olives: [92, 1, 2], olive: [16], press: [64], citrus: [110], plots: [110], pans: [100, 1, 2], heaps: [58], lagoon: [72], tamarisk: [20], tower: [26], terminal: [180], strip: [0] }
const size = (kind) => (KIND[kind] ? KIND[kind][0] : room(kind))
const sheet = (n) => { if (self.OffscreenCanvas) return new OffscreenCanvas(n, n); const cv = document.createElement('canvas'); cv.width = cv.height = n; return cv }
function own(kind, look, scale) {
  const r = KIND[kind][0] + 8, n = Math.ceil(r * 2 * scale), cv = sheet(n), g = cv.getContext('2d')
  g.scale(scale, scale)
  g.translate(r, r)
  art[kind](g, look)
  return { image: cv.transferToImageBitmap?.() ?? cv, r }
}
const pic = (m, kind, look, dpr) => (HOME.includes(kind) ? draft(m, kind, look, dpr) : (m.pics['~' + kind + look] ??= own(kind, look, Math.min(2, dpr * m.u * 1.2))))

// All the pictures ahead of time, with a pause after each, so the first scroll never waits for them
export async function prepare(m, dpr, pause) {
  const all = new Set(['cloud0', 'shade0', ...[...m.bay.boats, ...m.bay.still].map((k) => 'boat' + k.look)])
  for (const k of m.items) for (const kind of LAYERS[k.kind]?.map((l) => l[0]) || [k.kind]) if (kind !== 'strip') all.add(kind + ':' + (LAYERS[k.kind] ? 0 : k.look))
  for (const id of all) { const [kind, look] = id.includes(':') ? id.split(':') : [id.slice(0, -1), id.slice(-1)]; pic(m, kind, Number(look), dpr); await pause() }
  m.ready = true
}

// Grain on the ground: grass, cracks in the salt, joints in the concrete
function grain(g, zone, scale, u) {
  const S = 620, n = Math.round(S * scale), cv = sheet(n), c = cv.getContext('2d'), roll = dice(zone * 13 + 5)
  c.scale(n / S, n / S)
  c.strokeStyle = LAND[zone][1]
  c.globalAlpha = zone === BAY ? 0.5 : 0.75
  c.lineWidth = 2
  c.lineCap = 'round'
  c.beginPath()
  for (let i = 0; i < 80; i++) {
    const x = mix(16, S - 16, roll()), y = mix(12, S - 12, roll()), s = mix(0.8, 1.3, roll())
    if (zone === BAY) { const k = 5 + Math.floor(roll() * 2); for (let n = 0; n <= k; n++) { const a = (n / k) * TAU, q = 11 * s * mix(0.7, 1.2, roll()); c[n ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q * 0.8) } }
    else for (const d of [-4, 0, 4]) { c.moveTo(x + d * 0.4 * s, y); c.lineTo(x + d * s, y - (d ? 6 : 8) * s) }
  }
  c.stroke()
  const p = g.createPattern(cv, 'repeat')
  p.setTransform(new DOMMatrix().scale((S * u) / n))
  return p
}

// ---------- drawing ----------
// g is already in the world of the map. x0, x1, y0, y1: the part on the screen. done: how far the minibus has come
export function drawWay(m, screen, { x0, x1, y0, y1, now, done, dpr }) {
  let g = screen
  const { u, wide } = m, line_ = (path, color, width) => { g.strokeStyle = color; g.lineWidth = width; g.stroke(path) }
  const stamp = (p, x, y, a, s) => { const r = p.r * s, c = Math.cos(a), d = Math.sin(a); g.save(); g.transform(c, d, -d, c, x, y); g.drawImage(p.image, -r, -r, 2 * r, 2 * r); g.restore() }
  const seen = (k, q = k.q) => { const e = Math.max(q, k.h || 0) * 1.5, w = Math.max(q, k.w || 0) * 1.5; return k.y + e > y0 && k.y - e < y1 && k.x + w > x0 && k.x - w < x1 }
  keep(m, screen, 'way', done, (ctx) => {
    g = ctx
    g.lineJoin = g.lineCap = 'round'
    m.bands.forEach((b, i) => {
      if ((m.bands[i + 1]?.x ?? 1e9) + 80 * u < x0 || (b.x ?? -1e9) - 80 * u > x1) return
      g.fillStyle = b.color
      if (b.path) g.fill(b.path); else g.fillRect(x0, y0, x1 - x0, y1 - y0)
      g.save()
      if (b.path) g.clip(b.path)
      g.globalAlpha = 0.22
      for (const { x, y, s, flip } of m.ground[i].patches) if (y + 120 * s > y0 && y - 120 * s < y1 && x + 120 * s > x0 && x - 120 * s < x1) { g.save(); g.translate(x, y); g.scale(flip * s, s); puffs(g, LAND[i][1]); g.restore() }
      g.globalAlpha = 1
      g.fillStyle = (m.marks[i] ??= grain(g, i, dpr * u, u))
      g.fill(m.ground[i].holes, 'evenodd')
      g.restore()
    })
    const { bay, rail } = m
    if (bay.x1 > x0 && bay.x0 - 80 * u < x1) {
      g.fillStyle = WATER
      g.fill(bay.area)
      for (const [color, sides] of bay.shallows) { g.fillStyle = color; for (const s of sides) g.fill(s) }
    }
    if (rail.x + 60 * u > x0 && rail.x - 60 * u < x1) tracks(g, m, y0, y1)
    // the runway, with its markings, before the road: the minibus never crosses it
    const { x0: a, x1: b, y: ry, w } = m.runway
    if (ry + w * 3 > y0 && ry - w * 3 < y1 && b > x0 && a < x1) {
      box(g, a - 10 * u, ry - w / 2 - 14 * u, b - a + 20 * u, w + 28 * u, 'rgba(150,175,110,.55)', 10 * u)
      box(g, a + 5 * u, ry - w / 2 + 7 * u, b - a, w, 'rgba(40,30,10,.16)', 3 * u)
      box(g, a, ry - w / 2, b - a, w, ASPHALT, 3 * u)
      g.fillStyle = CREAM
      g.fillRect(a, ry - w / 2 + 3 * u, b - a, 1.6 * u); g.fillRect(a, ry + w / 2 - 4.6 * u, b - a, 1.6 * u)
      for (let i = 0; i < 8; i++) g.fillRect(a + 6 * u, ry - w / 2 + (i + 0.6) * (w / 8.4), 26 * u, (w / 8.4) * 0.55) // the threshold
      const from = (s, p) => s + Math.max(0, Math.floor((x0 - s) / p)) * p // only what is on the screen, always on the same marks
      for (let x = from(a + 80 * u, 46 * u); x < Math.min(b - 30 * u, x1); x += 46 * u) g.fillRect(x, ry - 1 * u, 26 * u, 2 * u)
      for (const d of [-1, 1]) g.fillRect(a + 140 * u, ry + d * w * 0.24 - 3 * u, 44 * u, 6 * u) // where the wheels touch down
      for (let x = from(a + 8 * u, 30 * u); x < Math.min(b, x1); x += 30 * u) for (const d of [-1, 1]) dot(g, x, ry + d * (w / 2 + 5 * u), 1.8 * u, '#fff4cf')
    }
    // the road, with the way the minibus has come in yellow
    g.save(); g.translate(5 * u, 7 * u); line_(m.road, 'rgba(60,35,10,.16)', wide + 6 * u); g.restore()
    if (bay.x1 > x0 && bay.x0 < x1) { // the bridge stands high over the water: its shadow lies far from it, and its piers show on both sides
      g.save(); g.lineCap = 'butt'; g.translate(11 * u, (m.tall ? 15 : 24) * u); line_(bay.under, 'rgba(14,78,98,.2)', wide + 16 * u); g.restore()
      for (const p of bay.piers) if (p.x > x0 - 30 * u && p.x < x1 + 30 * u) put(g, p.x, p.y, p.a, () => { const h = wide + 40 * u; box(g, -7 * u, -h / 2 + 10 * u, 22 * u, h, 'rgba(14,78,98,.18)', 9 * u); box(g, -10 * u, -h / 2, 20 * u, h, '#fff', 9 * u); box(g, -7.5 * u, -h / 2 + 2.5 * u, 15 * u, h - 5 * u, '#d8cdb8', 7 * u) })
    }
    line_(m.road, CREAM, wide + 8 * u)
    line_(m.road, ASPHALT, wide)
    g.setLineDash([15 * u, 15 * u])
    line_(m.road, CREAM, 2.6 * u)
    if (done > 0) { g.setLineDash([done, 1e6]); line_(m.road, SUN, 4 * u) }
    g.setLineDash([])
    if (bay.x1 > x0 && bay.x0 < x1) deck(g, m, done, x0, x1)
    if (rail.x + 60 * u > x0 && rail.x - 60 * u < x1) planks(g, m)
    // what never moves
    for (const k of m.items) if (!LAYERS[k.kind] && k.kind !== 'strip' && seen(k)) stamp(pic(m, k.kind, k.look, dpr), k.x, k.y, k.a, k.s)
  })
  g = screen
  g.lineCap = 'butt'
  if (m.bay.x1 > x0 && m.bay.x0 < x1) afloat(g, m, { x0, x1, y0, y1, now }, (look, x, y, a, s) => stamp(pic(m, 'boat', look, dpr), x, y, a, s))
  g.lineCap = 'butt'
  for (const k of m.items) {
    if (!seen(k)) continue
    if (LAYERS[k.kind]) {
      const w = wind(k.x, k.y, now, u)
      for (const [kind, turns, leans, falls] of LAYERS[k.kind]) {
        if (falls) g.globalAlpha = 0.17
        stamp(pic(m, kind, 0, dpr), k.x - leans * w * k.s + falls * k.s, k.y + falls * 1.3 * k.s + leans * 0.2 * w * k.s, k.a + turns * w, k.s)
        g.globalAlpha = 1
      }
    } else if (k.birds) flamingos(g, k, now)
    else if (k.kind === 'terminal') put(g, k.x, k.y, 0, () => { g.scale(k.s, k.s); tug(g, now) })
  }
  railway(g, m, { seen: m.rail.x + 60 * u > x0 && m.rail.x - 60 * u < x1, y0, y1, now, done })
  if (m.bay.x1 > x0 && m.bay.x0 < x1) { g.save(); g.translate(m.bay.sx, 0); gulls(m.bay.sky, g, now, y0, y1, 0); g.restore() }
}

// ---------- the railway ----------
function tracks(g, m, y0, y1) {
  const { rail, u } = m, a = y0 - 20 * u, b = y1 + 20 * u, track = (dx, color, width, dash = []) => { g.strokeStyle = color; g.lineWidth = width * u; g.setLineDash(dash.map((d) => d * u)); g.beginPath(); g.moveTo(rail.at(a) + dx * u, a); g.lineTo(rail.at(b) + dx * u, b); g.stroke() }
  g.lineCap = 'butt'
  track(0, '#efe6cf', 30)
  g.lineDashOffset = a // the sleepers stay where they are while the camera moves
  track(0, '#a47a4a', 20, [4, 9])
  g.lineDashOffset = 0
  track(-6, '#4a5a6c', 2.2)
  track(6, '#4a5a6c', 2.2)
  g.lineCap = 'round'
}
// the rails go on through the road, and a white line says where to wait
function planks(g, m) {
  const { rail, u, wide } = m
  put(g, rail.x, rail.yy, rail.a, () => {
    g.fillStyle = '#59687a'; g.fillRect(-13 * u, -wide / 2, 26 * u, wide)
    g.fillStyle = '#dfe5ea'; for (const x of [-6, 6]) g.fillRect((x - 1.2) * u, -wide / 2 - 3 * u, 2.4 * u, wide + 6 * u)
    g.fillStyle = CREAM; g.fillRect(-24 * u, 1.5 * u, 3.2 * u, wide / 2 - 4 * u); g.fillRect(21 * u, -wide / 2 + 2.5 * u, 3.2 * u, wide / 2 - 4 * u)
  })
}
// The train waits until the car is over the rails, then the barriers close and it passes behind the car. While somebody reads, it comes again.
// Whoever scrolls back while it passes drives over the rails first: the train fades for that moment.
const CAR = 52, LEN = 380, PACE = 660 // how close the car is to the rails, how long the train is, how fast it goes, all in units of u
function railway(g, m, { seen, y0, y1, now, done }) {
  const { rail, u } = m, off = (done - rail.d) / u, near = Math.abs(off) < CAR, top = y0 - 30 * u, dt = clamp(now - (rail.last ?? now), 0, 0.1)
  rail.last = now
  if (!seen) { rail.t = null; rail.wait = 0.15; rail.shut = 0; rail.fade = 0; return }
  if (!now) { train(g, m, rail.yy - 70 * u, 1); barriers(m, g, 0, 0); return } // nothing moves for who asked for that
  if (rail.t !== null) rail.t += dt * PACE * u
  else if (off < CAR) rail.wait = Math.max(rail.wait, 0.15) // the car comes first
  else if ((rail.wait -= dt) <= 0) rail.t = top
  const on = rail.t !== null, passing = on && rail.t > rail.yy - PACE * 0.65 * u && rail.t - LEN * u < rail.yy + 20 * u
  if (on && rail.t - LEN * u > y1 + 20 * u) { rail.t = null; rail.wait = 4 }
  rail.fade = clamp((rail.fade || 0) + (on && near && passing && rail.t > rail.yy - 30 * u ? dt * 9 : -dt * 4))
  rail.shut = clamp(rail.shut + (passing && !near ? dt * 2.8 : -dt * 2.4))
  if (on) train(g, m, rail.t, 1 - rail.fade)
  barriers(m, g, now, ease(rail.shut))
}
// the train from above, with its front at y: it drives down the screen
function train(g, m, y, alpha) {
  const { rail, u } = m
  if (alpha <= 0) return
  g.globalAlpha = alpha
  put(g, rail.at(y), y, -rail.tilt, () => {
    g.scale(u, u)
    for (let i = 0; i < 4; i++) {
      const b = -i * 96, round = i === 0 ? [5, 5, 15, 15] : i === 3 ? [15, 15, 5, 5] : 5
      box(g, -9, b - 82, 30, 90, 'rgba(50,40,10,.22)', 7)
      if (i) box(g, -7, b - 1, 14, 8, '#3f4d5c')
      box(g, -15, b - 90, 30, 90, '#12a0a0', round)
      box(g, -15, b - 78, 3.4, 66, '#f6c65b'); box(g, 11.6, b - 78, 3.4, 66, '#f6c65b')
      box(g, -8, b - 76, 16, 62, '#eafafa', 4)
      box(g, -4, b - 66, 8, 14, '#0c6f74', 1.5); box(g, -4, b - 38, 8, 14, '#0c6f74', 1.5)
      if (!i) { box(g, -9, b - 11, 18, 5, '#123c4a', [1, 1, 4, 4]); for (const x of [-10, 7]) box(g, x, b - 4, 3.6, 3, '#fff1b8', 1) }
    }
  })
  g.globalAlpha = 1
}

// ---------- the bridge ----------
// its roadway, drawn over the road
function deck(g, m, done, x0, x1) {
  const { u, wide, bay } = m, stroke = (color, width) => { g.strokeStyle = color; g.lineWidth = width; g.stroke(bay.deck) }
  g.lineCap = 'butt'
  stroke('#b9ab90', wide + 23 * u); stroke('#fffaf0', wide + 20 * u); stroke('#dccfb8', wide + 12 * u)
  stroke(ASPHALT, wide)
  g.setLineDash([15 * u, 15 * u]); g.lineDashOffset = bay.d
  stroke(CREAM, 2.6 * u)
  g.lineDashOffset = 0
  if (done > bay.d) { g.setLineDash([done - bay.d, 1e6]); stroke(SUN, 4 * u) }
  g.setLineDash([])
  for (const p of bay.piers) if (p.x > x0 && p.x < x1) put(g, p.x, p.y, p.a, () => { for (const s of [-1, 1]) { dot(g, 0, s * (wide / 2 + 5.5 * u), 3.4 * u, '#8a7c62'); dot(g, 0, s * (wide / 2 + 5.5 * u), 1.9 * u, '#fff4cf') } }) // the lamps
  g.lineCap = 'round'
}
// the water and the boats
const SAIL = 54 // how fast a boat goes, in units of u
function afloat(g, m, { x0, x1, y0, y1, now }, boat) {
  const { u, v, bay, wide } = m, long = v * 1.25 + 160 * u
  water(bay.life, g, now, y0, y1, 1)
  for (const k of bay.still) if (k.x > x0 - 60 * u && k.x < x1 + 60 * u) boat(k.look, k.x + Math.sin(now * 0.5 + k.t) * 4 * u, k.y + Math.sin(now * 0.8 + k.t) * 3 * u, k.a + Math.sin(now * 0.6 + k.t) * 0.12, k.s)
  if (bay.lane < x0 - 60 * u || bay.lane > x1 + 60 * u) { bay.since = null; return }
  const t = now ? now - (bay.since ??= now) : 1.2, start = v * 1.12 + 80 * u, meet = (start - m.roadAt(bay.lane) - wide / 2 - 44 * u) / long // the first boat comes to the bridge as the camera arrives
  for (const k of bay.boats) {
    const y = start - (((((t - 1.2) * SAIL * u) / long + k.t + meet) % 1) + 1) % 1 * long, x = bay.lane + Math.sin(now * 0.4 + k.t * 9) * 4 * u, ry = m.roadAt(x)
    if (y < y0 - 60 * u || y > y1 + 60 * u) continue
    g.save()
    const h = wide / 2 + 11.5 * u, d = 60 * u, a = m.roadAt(x - d), b = m.roadAt(x + d)
    if (Math.abs(y - ry) < h + 130 * k.s) { // what is under the bridge is not drawn
      const gap = new Path2D()
      gap.rect(x - d, y0 - 99, d * 2, y1 - y0 + 198)
      gap.moveTo(x - d, a - h); gap.lineTo(x + d, b - h); gap.lineTo(x + d, b + h); gap.lineTo(x - d, a + h); gap.closePath()
      g.clip(gap, 'evenodd')
    }
    g.lineCap = 'round' // the trail it leaves on the water
    for (const [s, l] of [[1, 1], [-1, 1]]) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(x + s * 11 * k.s, y + 24 * k.s); g.quadraticCurveTo(x + s * 15 * k.s, y + 60 * k.s * l, x + s * (17 + 3 * Math.sin(now * 2)) * k.s, y + 104 * k.s * l); g.stroke() }
    boat(k.look, x, y, Math.sin(now * 0.9 + k.t * 5) * 0.06, k.s)
    g.restore()
  }
}

// The flamingos: they walk slowly and dip their heads
function flamingos(g, k, now) {
  put(g, k.x, k.y, k.a, () => {
    g.scale(k.s, k.s)
    for (const b of k.birds) {
      const step = Math.sin(now * 0.35 + b.t), x = b.x + step * 5, dip = Math.max(0, Math.sin(now * 0.9 + b.t * 3))
      put(g, x, b.y, b.a + step * 0.15, () => {
        oval(g, 3, 4, 7, 4.4, 'rgba(60,40,30,.18)')
        g.strokeStyle = '#f08fa6'; g.lineWidth = 2; g.lineCap = 'round'
        g.beginPath(); g.moveTo(5, 0); g.quadraticCurveTo(10, -6 + dip * 3, 13 + dip * 3, -1 + dip * 3); g.stroke()
        oval(g, 0, 0, 7, 4.2, '#f7a8bb'); oval(g, -2, 0, 4.6, 3.2, '#ef829d'); dot(g, -6.4, 0, 1.6, INK)
        dot(g, 13.5 + dip * 3, -1 + dip * 3, 2, '#f7a8bb'); dot(g, 15 + dip * 3, -0.5 + dip * 3, 1.1, INK)
      })
    }
  })
}
// a little tractor pulls carts of luggage along the front of the terminal, there and back
function tug(g, now) {
  const t = (now * 0.06) % 2, e = ease(t < 1 ? t : 2 - t), x = mix(-150, 150, e), dir = t < 1 ? 1 : -1
  put(g, x, 22, dir > 0 ? 0 : Math.PI, () => {
    for (let i = 0; i < 3; i++) { box(g, -30 - i * 15 + 2, -4, 12, 10, SHADE, 2); box(g, -30 - i * 15, -6, 12, 10, ['#5aa0c8', '#f2c14e', RED][i], 2) }
    box(g, -6, -5, 16, 12, SHADE, 3); box(g, -8, -7, 16, 12, SUN, 3); box(g, -2, -5, 6, 8, '#2c3e52', 1)
  })
}
// The flight from home to Sousse, between booking it and landing. While the camera drives to the last step, a plane comes in
// from the left through the clouds, comes down out of them onto the runway and rolls to a stop. Seen from above, a plane high
// in the sky is closer to the camera: bigger, and its shadow far from it. t: 0 when the camera leaves the third step, 0.61 when
// it reaches the last, 0.7 when the wheels touch, 1 when the ring there is full.
export const aloft = (t) => 1 - ease(clamp((t - 0.28) / 0.42))
export function flight(m, g, cam, point, t, color, dpr) {
  const { W, v, u, tall } = m, top = (tall ? 0.56 : 0.3) * v, across = (t) => mix(-0.12 * W, 0.52 * W, 1 - (1 - t) ** 2) // where it is on the screen, from left to right
  const X = across(t), high = aloft(t), [gx, gy] = point(cam.fx + (X - cam.cx) / cam.s, m.runway.y) // the point of the runway under it
  const x = mix(gx, X, high), y = mix(gy, top, high), base = (tall ? 0.42 : 0.62) * u * cam.s, s = base * (1 + (tall ? 2 : 1.7) * high)
  const a = cam.rot + 0.2 * Math.sin(Math.PI * clamp((t - 0.28) / 0.42)) // its nose dips while it comes down
  const thick = Math.sin(Math.PI * clamp(t / 0.58)), shift = cam.fx - (m.nodes[N - 2].x - m.L + W / 2) // no clouds at either step
  const cloud = (kind, X, Y, size, flip, alpha) => {
    const r = (room('cloud') + 6) * size
    if (X < -r || X > W + r || alpha <= 0) return
    g.globalAlpha = alpha
    g.save(); g.translate(X, Y); if (flip) g.scale(-1, 1)
    g.drawImage(draft(m, kind, 0, dpr).image, -r, -r, 2 * r, 2 * r)
    g.restore()
  }
  const clouds = (over) => {
    if (over) for (const c of m.air.high) cloud('cloud', across(c.at) + c.dx + (c.at - t) * 5 * W, mix(gy, top, aloft(c.at)) + c.dy, c.s, c.flip, Math.sqrt(thick) * 0.94)
    else for (const c of m.air.low) { const X = c.x - shift * 1.6 * cam.s; cloud('shade', X + 40 * c.s, c.y + 56 * c.s, c.s, c.flip, thick * 0.1); cloud('cloud', X, c.y, c.s, c.flip, thick * 0.95) }
    g.globalAlpha = 1
  }
  put(g, x + 110 * u * high * cam.s, y + 150 * u * high * cam.s, a, () => { g.scale(base, base); g.globalAlpha = 1 - 0.6 * high; jet(g, null, 'rgba(30,25,10,.22)', true) })
  g.globalAlpha = 1
  if (thick > 0) clouds(false)
  put(g, x, y, a, () => {
    g.scale(s, s)
    if (high > 0.2) { // two trails of vapour behind the engines
      const fade = g.createLinearGradient(-4, 0, -320, 0)
      fade.addColorStop(0, `rgba(255,255,255,${(((high - 0.2) / 0.8) * 0.6).toFixed(3)})`); fade.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = fade
      for (const d of [-27, 27]) g.fillRect(-320, d - 1.8, 316, 3.6)
    }
    jet(g, color, null)
    if (t > 0.7 && t < 0.88) { g.globalAlpha = ((0.88 - t) / 0.18) * 0.8; for (const d of [-13, 13]) dot(g, -22, d, 9, '#fff'); g.globalAlpha = 1 } // a puff of smoke from the tyres
  })
  if (thick > 0) clouds(true)
}

// Clouds, closer to the camera than the land, so they pass faster. They show only while the camera is higher than at a step.
export function drawSky(m, g, cam, point, now, dpr) {
  const alpha = clamp((1.02 - cam.s) * 7)
  if (alpha <= 0) return
  const near = 1.3, from = m.start, span = m.end - m.start
  for (const c of m.clouds) {
    const [x, y] = point(from + ((((c.x - now * 11 * m.u - from) % span) + span) % span), c.y), X = cam.cx + (x - cam.cx) * near, Y = cam.cy + (y - cam.cy) * near, s = c.s * cam.s * near, r = (room('cloud') + 6) * s
    if (Y < -r || Y > m.v * 1.2 + r || X < -r || X > m.W + r) continue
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
