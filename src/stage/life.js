// What moves on the map by itself. One wind blows from the sea, to the left, and everything follows it.
// now: seconds. Every function draws in the world of the map, only what lies between y0 and y1.
import { TAU, room } from './sprites.js'

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const mix = (a, b, t) => a + (b - a) * t
const ease = (t) => t * t * (3 - 2 * t)
const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a))

// How hard the wind blows at a place, about -0.3 to 1. Gusts travel over the land from right to left.
export function wind(x, y, now, u) {
  const X = x / u, Y = y / u, gust = Math.max(0, Math.sin(now * 0.75 + X * 0.0042 + Y * 0.0018)) ** 2
  return 0.22 * Math.sin(now * 1.7 + X * 0.02 + Y * 0.013) + gust * (0.62 + 0.3 * Math.sin(now * 4.3 + X * 0.03 + Y * 0.02))
}

// ---------- where it happens, once per screen size ----------
// clear: is there no text within q of (x, y)?
export function settle(m, roll, clear) {
  const { W, v, u, tall, D, nodes } = m, span = m.end - m.start
  const spots = (n, make) => Array.from({ length: n }, () => make(mix(m.start, m.end, roll()))).filter(Boolean)
  // strokes of light on the water: they fade in, drift towards the beach and fade out
  m.waves = spots(tall ? 320 : 520, (y) => { const x = mix(0, 1.4, roll()) * W, l = mix(14, 34, roll()) * u; return x > m.coast(y) + 62 * u && clear(x, y, l) && { x, y, l, group: Math.floor(roll() * 6) } })
  m.glints = spots(tall ? 240 : 420, (y) => { const x = mix(0, 1.4, roll()) * W; return x > m.coast(y) + 60 * u && clear(x, y, 10 * u) && { x, y, r: mix(5, 11, roll()) * u, t: roll() * TAU } })
  m.gusts = spots(Math.round(span / (v * 0.09)), (y) => { const x = mix(0.1, 1.15, roll()) * W, s = mix(0.8, 1.3, roll()) * u; return clear(x - 110 * s, y, 130 * s) && { x, y, s, t: roll() * 10, flip: roll() < 0.5 ? -1 : 1 } })
  m.shades = Array.from({ length: Math.ceil(span / (D * 0.62)) }, (_, i) => ({ x: roll() * 2 * W, y: m.start + (i + roll() * 0.6) * D * 0.62, s: mix(1.7, 2.7, roll()) * u }))
  // gulls cross above and below the text, not behind it
  m.flocks = nodes.flatMap((o, i) => [[o.y + (tall ? (v > 700 ? m.R + v * 0.43 : D * 0.6) : v * 0.39), i * 5.3], [o.y - D * (tall ? 0.4 : 0.5), i * 7.1 + 9]]).map(([y, t]) => ({ y, t, birds: Array.from({ length: 3 + Math.floor(roll() * 3) }, (_, n) => ({ x: n * mix(26, 46, roll()) * u, y: (n % 2 ? 1 : -1) * n * mix(9, 17, roll()) * u, t: roll() * TAU, s: mix(0.8, 1.15, roll()) * u })) }))
}

// Where a boat is now. It sails slowly around its place.
export function sail(k, now) {
  const a = k.t + now * k.speed, c = Math.cos(k.a), d = Math.sin(k.a), x = Math.cos(a) * k.rx, y = Math.sin(a) * k.ry, vx = -Math.sin(a) * k.rx * Math.sign(k.speed), vy = Math.cos(a) * k.ry * Math.sign(k.speed)
  return { x: k.x + x * c - y * d, y: k.y + x * d + y * c, a: Math.atan2(vx * d + vy * c, vx * c - vy * d) + Math.PI / 2 }
}

// ---------- the sea ----------
// Lines of foam roll towards the beach and break on it
export function surf(m, g, now, beach, shore, from) {
  const { u } = m
  g.save()
  g.lineCap = 'round'
  for (let i = 0; i < 3; i++) {
    const f = (now * 0.13 + i / 3) % 1, e = 1 - (1 - f) ** 1.4
    g.save()
    g.translate(mix(50, 7, e) * beach, 0)
    g.setLineDash([130 * u, 46 * u, 70 * u, 34 * u, 190 * u, 58 * u])
    g.lineDashOffset = from + i * 170 * u + Math.floor(now * 0.13 + i / 3) * 97 * u + now * 5 * u
    g.strokeStyle = `rgba(255,255,255,${0.85 * Math.sin(Math.PI * clamp(f * 1.08)) ** 0.8})`
    g.lineWidth = mix(2, 7, e) * beach
    g.stroke(shore)
    g.restore()
  }
  g.restore()
}

export function water(m, g, now, y0, y1, day) {
  const { u } = m
  g.lineWidth = 2.6 * u
  g.lineCap = 'round'
  for (let n = 0; n < 6; n++) {
    const f = (now * 0.11 + n / 6) % 1, dx = mix(22, -22, f) * u
    g.strokeStyle = `rgba(255,255,255,${0.5 * Math.sin(Math.PI * f)})`
    g.beginPath()
    for (const w of m.waves) {
      if (w.group !== n || w.y < y0 || w.y > y1) continue
      const x = w.x + dx, l = w.l * mix(0.6, 1.1, f), h = 6 * u * Math.sin(Math.PI * f)
      g.moveTo(x - l / 2, w.y)
      g.quadraticCurveTo(x - l / 4, w.y - h, x, w.y)
      g.quadraticCurveTo(x + l / 4, w.y + h, x + l / 2, w.y)
    }
    g.stroke()
  }
  if (day <= 0) return
  g.fillStyle = `rgba(255,255,255,${0.9 * day})` // the sun on the water
  g.beginPath()
  for (const { x, y, r, t } of m.glints) {
    if (y < y0 || y > y1) continue
    const k = Math.max(0, Math.sin(now * 1.5 + t * 5)) ** 10 * r
    if (k < 0.5) continue
    g.moveTo(x, y - k)
    for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) g.quadraticCurveTo(x, y, x + a * k, y + b * k)
  }
  g.fill()
}

// ---------- the wind ----------
// A thin line that draws itself with a curl at its end, and is gone
const CURL = new Path2D('M0 0C-60 -14 -110 12 -168 0C-206 -8 -214 -44 -188 -50C-166 -54 -158 -24 -186 -16C-214 -8 -246 -10 -276 -2')
const LONG = 372
export function gusts(m, g, now, y0, y1, night) {
  g.save()
  g.lineCap = 'round'
  g.strokeStyle = `rgba(255,255,255,${mix(0.85, 0.35, night)})`
  for (const { x, y, s, t, flip } of m.gusts) {
    if (y < y0 - 60 || y > y1 + 60) continue
    const f = ((now + t) % 10) / 2.1
    if (f >= 1) continue
    const e = ease(f), from = Math.max(0, LONG * (e * 1.45 - 0.45)), to = Math.min(LONG, LONG * e * 1.45)
    if (to - from < 2) continue
    g.save()
    g.translate(x - e * 46 * s, y)
    g.scale(s, s * flip)
    g.lineWidth = 3.2
    g.setLineDash([0, from, to - from, 1e4])
    g.stroke(CURL)
    g.restore()
  }
  g.restore()
}

// Shadows of clouds that pass over land and sea
export function shades(m, g, now, y0, y1, p) {
  g.globalAlpha = 0.075
  for (const c of m.shades) {
    const r = (room('shade') + 6) * c.s, y = c.y + Math.sin(now * 0.05 + c.x) * 20
    if (y + r < y0 || y - r > y1) continue
    g.drawImage(p.image, wrap(c.x - now * 17 * m.u, -0.5 * m.W, 1.6 * m.W) - r, y - r, 2 * r, 2 * r)
  }
  g.globalAlpha = 1
}

// Wind in the corn: light runs over a field
export function corn(g, k, now) {
  const x = wrap(-now * 46 - k.t * 60, -150, 190)
  g.beginPath()
  g.roundRect(-70, -48, 140, 96, 8)
  g.clip()
  g.fillStyle = 'rgba(255,246,190,.34)'
  for (const [dx, w] of [[0, 26], [40, 9]]) { g.beginPath(); g.moveTo(x + dx, -50); g.lineTo(x + dx + w, -50); g.lineTo(x + dx + w - 26, 50); g.lineTo(x + dx - 26, 50); g.fill() }
}

// The flag of Tunisia on the tall tower of the Ribat. (0, 0) is the top of the pole, the cloth flies to the left.
export function flag(g, now) {
  const W = 64, H = 42, n = 14, at = (q, y) => [-q * W * 0.97, y + Math.sin(q * 6.5 - now * 6) * 4.6 * q + q * 3]
  const cloth = (dx, dy, color) => {
    g.fillStyle = color
    g.beginPath()
    for (let i = 0; i <= n; i++) { const [x, y] = at(i / n, 0); g.lineTo(x + dx, y + dy) }
    for (let i = n; i >= 0; i--) { const [x, y] = at(i / n, H); g.lineTo(x + dx, y + dy) }
    g.fill()
  }
  cloth(12, 16, 'rgba(50,20,0,.22)')
  g.strokeStyle = '#fbf3e2'; g.lineWidth = 4; g.lineCap = 'round'
  g.beginPath(); g.moveTo(1, -4); g.lineTo(1, 66); g.stroke()
  cloth(0, 0, '#e70013')
  const [x, y] = at(0.5, H / 2), dot = (dx, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x + dx, y, r, 0, TAU); g.fill() }
  dot(0, 11.5, '#fff')
  dot(-0.6, 8.6, '#e70013')
  dot(1.8, 6.9, '#fff')
  g.fillStyle = '#e70013' // the star
  g.beginPath()
  for (let i = 0; i < 10; i++) { const a = Math.PI + (i * Math.PI) / 5, r = i % 2 ? 1.7 : 4.5; g.lineTo(x + 2.2 + Math.cos(a) * r, y + Math.sin(a) * r) }
  g.fill()
}

// Gulls, with their shadows on the ground. They fly above everything.
export function gulls(m, g, now, y0, y1, night) {
  const { W, u } = m
  if (night >= 1) return
  g.save()
  g.lineCap = g.lineJoin = 'round'
  for (const f of m.flocks) {
    const go = ((now + f.t) % 26) / 12
    if (go >= 1 || f.y < y0 - 160 * u || f.y > y1 + 160 * u) continue
    const X = mix(W * 1.1, -W * 0.32, go), up = f.rise ? Math.min(1, Math.max(0, (X - f.rise[0]) / (f.rise[1] - f.rise[0]))) : 0 // rise: where they come up from below the screen
    if (up === 1) continue
    const Y = f.y + Math.sin(go * 5) * 26 * u + (up ? up * up * f.rise[2] : 0)
    for (const [dx, dy, color] of [[20, 34, `rgba(7,24,43,${0.13 * (1 - night)})`], [0, 0, `rgba(255,255,255,${1 - night})`]]) {
      g.strokeStyle = color
      for (const b of f.birds) {
        const glide = Math.sin(now * 0.8 + b.t) > 0.35 ? 0.25 : 1, flap = Math.sin(now * 9 + b.t) * glide, x = X + b.x + dx * u, y = Y + b.y + dy * u + Math.sin(now * 1.6 + b.t) * 5 * u, s = b.s * 13, tip = -s * (0.15 + 0.4 * flap)
        g.lineWidth = 3.6 * b.s
        g.beginPath()
        g.moveTo(x + s * 0.35, y - s + tip * 0.2)
        g.quadraticCurveTo(x - s * 0.25, y - s * 0.55, x, y)
        g.quadraticCurveTo(x - s * 0.25, y + s * 0.55, x + s * 0.35, y + s - tip * 0.2)
        g.stroke()
        g.beginPath(); g.moveTo(x - 4 * b.s, y); g.lineTo(x + 5 * b.s, y); g.stroke()
      }
    }
  }
  g.restore()
}

// ---------- the night ----------
// Windows and lamps go on one after the other as it gets dark. Some windows go off again, and back on.
export function lights(m, g, now, y0, y1, night) {
  const on = m.lights.filter((l) => l.y > y0 - 30 && l.y < y1 + 30 && night > l.from && (l.lamp || Math.sin(now * 0.35 + l.t * 9) > -0.72))
  for (const [k, alpha] of [[9, 0.07], [4, 0.16], [1, 1]]) {
    g.fillStyle = `rgba(255,214,120,${alpha})`
    g.beginPath()
    for (const l of on) {
      if (k === 9 && l.lamp) continue // the lamps have a softer light of their own
      const pop = clamp((night - l.from) * 8), r = l.r * pop * (k > 1 ? k * (1 + 0.12 * Math.sin(now * 2.3 + l.t * 4)) : 1)
      g.moveTo(l.x + r, l.y)
      g.arc(l.x, l.y, r, 0, TAU)
    }
    g.fill()
  }
}

// The stage of the open air theatre. (0, 0) is the middle of the stage, the rows of seats lie above it.
export function show(g, now, night) {
  g.globalCompositeOperation = 'lighter'
  const beams = [['255,70,120', -46, 0.9, 0], ['70,200,255', -16, 1.3, 1.7], ['255,200,80', 16, 1.1, 3.1], ['170,90,255', 46, 0.8, 4.4]]
  for (const [color, x, speed, t] of beams) {
    const a = -Math.PI / 2 + Math.sin(now * speed + t) * 0.75, l = g.createRadialGradient(x, 2, 4, x, 2, 190), power = (0.62 + 0.28 * Math.sin(now * 3.1 + t * 2)) * night
    l.addColorStop(0, `rgba(${color},${power})`)
    l.addColorStop(1, `rgba(${color},0)`)
    g.fillStyle = l
    g.beginPath()
    g.moveTo(x, 4)
    g.arc(x, 2, 190, a - 0.13, a + 0.13)
    g.fill()
    g.beginPath(); g.arc(x, 4, 13, 0, TAU); g.fill()
  }
  g.globalCompositeOperation = 'source-over'
}
