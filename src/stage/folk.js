// Who lives on the map: people on the paths and on the beach, swimmers, sheep, a tractor, a game of volleyball, dancers.
// now: seconds. `people` draws in the world of the map, everything else around the middle of its place.
import { EDGE } from './streets.js'
import { BLUE, CREAM, INK, NEON, LEAF2, RED, SHADE, SKY, SUN, TAU, box, dot, oval, put } from './palette.js'

const mix = (a, b, t) => a + (b - a) * t
const HAIR = ['#3b2415', '#1f1510', '#6b4423', CREAM], LOOKS = 9 // how many people there are in places.js

// ---------- where they are, once per screen size ----------
// links: the paths between the houses and the road, as [x0, y0, x1, y1, x2, y2] (a curve)
export function gather(m, roll, links, clear) {
  const { u } = m, list = (m.folk = []), s = m.tall ? u * 1.25 : u
  const add = (y, go, pace = 1) => list.push({ y, go, s: s * mix(0.9, 1.1, roll()), look: 1 + Math.floor(roll() * LOOKS), t: roll() * 60, pace })
  // there and back: f goes from 0 to 1 and back to 0
  const walk = (len, t) => { const q = ((t / len) % 2 + 2) % 2; return q < 1 ? [q, 1] : [2 - q, -1] }
  for (const [x0, y0, x1, y1, x2, y2] of links) {
    const len = Math.hypot(x2 - x0, y2 - y0) * 0.6, n = 1 + Math.floor(roll() * 2)
    for (let i = 0; i < n; i++) add((y0 + y2) / 2, (t) => {
      const [f, d] = walk(len, t * 13 * u), q = mix(0.3, 0.86, f), p = 1 - q, dx = 2 * p * (x1 - x0) + 2 * q * (x2 - x1), dy = 2 * p * (y1 - y0) + 2 * q * (y2 - y1)
      return [p * p * x0 + 2 * p * q * x1 + q * q * x2, p * p * y0 + 2 * p * q * y1 + q * q * y2, Math.atan2(dy * d, dx * d)]
    })
  }
  for (const k of m.items) {
    if (k.kind === 'souk') for (let i = 0; i < 8; i++) { const y = mix(-8, 8, roll()), c = Math.cos(k.a), d = Math.sin(k.a); add(k.y, (t) => { const [f, w] = walk(190, t * 12), x = mix(-95, 95, f); return [k.x + (x * c - y * d) * k.s, k.y + (x * d + y * c) * k.s, k.a + (w < 0 ? Math.PI : 0)] }) }
    const n0 = list.length
    if (k.kind === 'plaza') for (let i = 0; i < 6; i++) { const r = mix(26, 44, roll()) * k.s, w = (roll() < 0.5 ? 1 : -1) * (9 * u) / r; add(k.y, (t) => [k.x + Math.cos(t * w) * r, k.y + Math.sin(t * w) * r, t * w + Math.sign(w) * Math.PI / 2]) }
    if (k.zone === 6) for (let i = n0; i < list.length; i++) list[i].late = true
    if (k.kind === 'fort' || k.kind === 'ruin') for (let i = 0; i < 3; i++) { const r = (k.kind === 'fort' ? 34 : 24) * k.s, w = (0.5 * (i - 1) + 0.2) * 0.35; add(k.y, (t) => [k.x + Math.cos(t * w) * r, k.y + Math.sin(t * w) * r * 0.8, t * w + Math.sign(w) * Math.PI / 2]) }
  }
  // on the pavements of the side streets, most of all at night
  for (const s of m.streets) for (let x = s.a + 20 * u; x < s.b - 60 * u; x += (s.zone === 6 ? mix(16, 44, roll()) : mix(50, 130, roll())) * u) {
    const len = mix(40, 120, roll()) * u, x0 = x, x1 = Math.min(s.b - 24 * u, x + len), side = (roll() < 0.5 ? -1 : 1) * mix(EDGE - 7, EDGE - 3, roll()) * u
    if (x0 < -0.35 * m.W || x0 > 1.4 * m.W) continue
    add(s.y(x), (t) => { const [f, d] = walk(x1 - x0, t * 12 * u), X = mix(x0, x1, f); return [X, s.y(X) + side, d > 0 ? 0 : Math.PI] }, 1)
    list[list.length - 1].late = s.zone === 6
  }
  // along the water
  for (let y = m.bands[1].y; y < m.bands[6].y; y += mix(90, 190, roll()) * u) {
    const len = mix(50, 150, roll()) * u, off = mix(14, 24, roll()) * u
    if (clear(m.coast(y) - off, y, 8 * u) && clear(m.coast(y + len) - off, y + len, 8 * u)) add(y, (t) => { const [f, d] = walk(len, t * 12 * u), Y = y + f * len, x = m.coast(Y) - off; return [x, Y, Math.atan2(16 * d, (m.coast(Y + 16) - off - x) * d)] })
  }
  // swimmers in front of the beach
  m.swimmers = []
  for (let y = m.bands[3].y; y < m.bands[4].y; y += mix(34, 90, roll()) * u) { const x = m.coast(y) + (m.tall ? mix(12, 22, roll()) : mix(26, 48, roll())) * u; m.swimmers.push({ x, y, t: roll() * TAU, hair: HAIR[Math.floor(roll() * 4)] }) }
}

// draw(kind, look, x, y, angle, size): a picture. night: 0 by day, 1 in the dark. `over` is the second pass, over the dark, for those who are out late
export function people(m, g, now, y0, y1, draw, night, over) {
  const { u } = m
  for (const k of m.folk) {
    if (k.y < y0 - 200 * u || k.y > y1 + 200 * u || (over ? !k.late : k.late && night >= 1)) continue
    const t = now + k.t, [x, y, a] = k.go(t)
    draw('body', k.look, x, y, a + Math.sin(t * 7) * 0.16, k.s)
  }
  if (!over) for (const k of m.swimmers) {
    if (k.y < y0 - 30 || k.y > y1 + 30) continue
    const y = k.y + Math.sin(now * 0.4 + k.t) * 10 * u, x = k.x + Math.sin(now * 0.9 + k.t) * 5 * u, f = (now * 0.5 + k.t) % 1, s = m.tall ? u * 1.2 : u
    g.strokeStyle = `rgba(255,255,255,${0.75 * (1 - f)})`; g.lineWidth = 1.8 * s
    g.beginPath(); g.arc(x, y, mix(4, 13, f) * s, 0, TAU); g.stroke()
    dot(g, x, y, 3.4 * s, k.hair)
  }
}

// ---------- what moves in a place ----------
// k: the place. Its middle is (0, 0).
export const stir = {
  plaza(g, k, now) { // the fountain
    for (let i = 0; i < 2; i++) { const f = (now * 0.6 + i / 2) % 1; g.strokeStyle = `rgba(255,255,255,${0.9 * (1 - f)})`; g.lineWidth = 2.2; g.beginPath(); g.arc(0, 0, mix(4, 14, f), 0, TAU); g.stroke() }
    for (let i = 0; i < 6; i++) { const f = (now * 0.9 + i * 0.37) % 1, a = i * 1.05; dot(g, Math.cos(a) * f * 11, Math.sin(a) * f * 11, 1.9 * (1 - f * 0.5), '#fff') }
  },
  pool(g, k, now) { const f = Math.sin(now * 0.5 + k.t); dot(g, f * 20, 3 + Math.cos(now * 0.7 + k.t) * 5, 3.4, HAIR[0]) },
  hotel(g, k, now) { dot(g, Math.sin(now * 0.45 + k.t) * 16, 8 + Math.cos(now * 0.6) * 5, 3.2, HAIR[2]) },
  volley(g, k, now, draw) {
    const T = 1.15, n = Math.floor(now / T), f = (now / T) % 1, spot = (i) => { const s = i % 2 ? 1 : -1, w = Math.floor(i / 2) % 2 ? 1 : -1; return [s * (24 + (i % 3) * 7), w * 13] }, a = spot(n + 800), b = spot(n + 801)
    for (const side of [-1, 1]) for (const w of [-1, 1]) {
      const at = [spot(n + 800), spot(n + 801)].find(([x, y]) => Math.sign(x) === side && Math.sign(y) === w), x = side * 30 + (at ? (at[0] - side * 30) * 0.7 : Math.sin(now + w) * 3), y = w * 13 + Math.sin(now * 1.6 + side * w) * 3
      draw('body', side > 0 ? 1 : 2, x, y, side > 0 ? Math.PI : 0, 1)
    }
    const h = Math.sin(Math.PI * f), x = mix(a[0], b[0], f), y = mix(a[1], b[1], f)
    dot(g, x + h * 9, y + h * 14, 3.6, SHADE); dot(g, x, y - h * 6, 3.6 + h * 2, '#fff'); dot(g, x - 1, y - h * 6 - 1, 1.7, SUN)
  },
  // sheep graze, and now and then walk a little further
  flock(g, k, now) {
    for (let i = 0; i < 9; i++) {
      const t = now * 0.16 + i * 2.4, x = ((i % 3) - 1) * 25 + Math.sin(t) * 9 + Math.sin(i * 7) * 7, y = (Math.floor(i / 3) - 1) * 22 + Math.cos(t * 0.8) * 7 + Math.cos(i * 5) * 6, a = Math.sin(t * 0.6 + i) * 1.2 + (i % 2 ? Math.PI : 0)
      put(g, x, y, a, () => { oval(g, 2, 3.5, 8, 5.6, SHADE); dot(g, 8 + Math.sin(now * 2.2 + i) * 0.8, 0, 2.9, '#3b2a20'); for (const [X, Y, r] of [[-3, 0, 5], [2.5, -1.6, 4.4], [2, 2, 4.2]]) dot(g, X, Y, r, '#fffaf0') })
    }
  },
  // a tractor goes up and down the furrows
  tractor(g, k, now) {
    const L = 108, t = now * 17 + k.t * 40, q = ((t % (L * 2)) + L * 2) % (L * 2), right = q < L, x = right ? -54 + q : 54 - (q - L), y = right ? -14 : 16
    put(g, x, y, right ? 0 : Math.PI, () => {
      for (const [X, Y] of [[-22, -7], [-28, 3], [-25, 8]]) dot(g, X - (now * 9 + Y) % 8, Y, 3 + ((now * 3 + Y) % 3), 'rgba(255,240,205,.4)')
      box(g, -12, -8, 28, 20, SHADE, 3)
      for (const s of [-1, 1]) { box(g, -13, s < 0 ? -12 : 6, 13, 6, INK, 2); box(g, 7, s < 0 ? -8 : 4, 7, 4, INK, 1.5) }
      box(g, -13, -7, 12, 14, '#c9252e', 2); box(g, -2, -5, 17, 10, RED, 2); box(g, -11, -5, 8, 10, '#20384e', 2); dot(g, 10, -2, 1.6, INK)
    })
  },
}

// What lights up after dark
export const glow = {
  // shop windows throw their light on the pavement, and one sign flickers
  shops(g, k, now, night, draw) {
    draw('neon', k.look, 0, 0, 0, 1)
    if (Math.sin(now * 7 + k.t) + Math.sin(now * 2.3 + k.t) > 1.2) box(g, -80 + (k.look % 5) * 33.6, 7, 25.6, 5, `rgba(20,30,70,${0.6 * night})`, 2)
  },
  stand(g, k, now, night) { for (let i = 0; i < 4; i++) dot(g, -13 + i * 8.6, -14, 2.2, `rgba(255,236,180,${night * (0.7 + 0.3 * Math.sin(now * 3 + i * 2))})`) },
  // jets of water in every colour
  plaza(g, k, now, night) {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU, c = NEON[(i + Math.floor(now * 0.8)) % 5], h = 9 + 6 * Math.sin(now * 2 + i * 1.3)
      g.strokeStyle = `rgba(${c},${0.85 * night})`; g.lineWidth = 2.6; g.lineCap = 'round'
      g.beginPath(); g.moveTo(Math.cos(a) * 4, Math.sin(a) * 4); g.lineTo(Math.cos(a) * (6 + h), Math.sin(a) * (6 + h)); g.stroke()
    }
    dot(g, 0, 0, 40, `rgba(120,200,255,${0.16 * night})`); dot(g, 0, 0, 4, `rgba(255,255,255,${night})`)
  },
  // strings of bulbs over the terrace
  cafe(g, k, now, night) {
    g.globalCompositeOperation = 'lighter'
    const l = g.createRadialGradient(0, 4, 8, 0, 4, 92)
    l.addColorStop(0, `rgba(255,190,90,${0.5 * night})`); l.addColorStop(1, 'rgba(255,190,90,0)')
    g.fillStyle = l; g.fillRect(-92, -88, 184, 184)
    g.globalCompositeOperation = 'source-over'
    for (const [y, t] of [[-26, 0], [6, 1], [38, 2]]) {
      g.strokeStyle = `rgba(255,236,190,${0.5 * night})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-68, y); g.quadraticCurveTo(0, y + 12, 66, y); g.stroke()
      for (let i = 0; i <= 8; i++) { const f = i / 8, on = night * (0.75 + 0.25 * Math.sin(now * 2 + i * 2 + t)), x = mix(-68, 66, f), Y = y + 24 * f * (1 - f); dot(g, x, Y, 6.5, `rgba(255,205,110,${0.22 * on})`); dot(g, x, Y, 2.3, `rgba(255,236,180,${on})`) }
    }
  },
  // the dance floor
  club(g, k, now, night, draw) {
    const beat = now * 1.6, colors = ['255,70,130', '80,200,255', '255,205,80', '160,90,255']
    for (let x = 0; x < 6; x++) for (let y = 0; y < 4; y++) {
      const on = 0.3 + 0.7 * Math.max(0, Math.sin(beat * 2 + x * 1.3 + y * 2.1 + Math.floor(beat) * 1.7)) ** 2
      box(g, -49 + x * 16.2, -29 + y * 16, 15, 14.6, `rgba(${colors[(x * 3 + y * 5 + Math.floor(beat)) % 4]},${on * night * 0.9})`, 2)
    }
    for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 8 + (i % 4) * 7, hop = Math.abs(Math.sin(beat * Math.PI + i)); draw('body', 1 + (i % LOOKS), Math.cos(a) * r * 1.35 + Math.sin(now + i) * 2, 2 + Math.sin(a) * r * 0.85, a + Math.sin(now * 2 + i) * 0.7, 0.9 + hop * 0.14) }
    g.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 2 + Math.sin(now * (0.9 + i * 0.2) + i * 2) * 0.8, x = -18 + i * 12, l = g.createRadialGradient(x, -42, 2, x, -42, 110)
      l.addColorStop(0, `rgba(${colors[i]},${0.65 * night})`); l.addColorStop(1, `rgba(${colors[i]},0)`)
      g.fillStyle = l; g.beginPath(); g.moveTo(x, -42); g.arc(x, -42, 110, a - 0.12, a + 0.12); g.fill()
    }
    g.globalCompositeOperation = 'source-over'
  },
}

// The level crossing: two arms across the road. shut: 0 open, 1 closed
export function barriers(m, g, now, shut) {
  const { u, wide, rail } = m
  for (const s of [-1, 1]) put(g, rail.x + Math.cos(rail.a) * s * 34 * u, rail.yy + Math.sin(rail.a) * s * 34 * u, rail.a - Math.PI / 2, () => {
    const L = wide + 14 * u, t = shut * shut * (3 - 2 * shut)
    g.translate(s * (wide / 2 + 9 * u), 0)
    if (s > 0) g.scale(-1, 1)
    dot(g, 2 * u, 3 * u, 6 * u, SHADE); dot(g, 0, 0, 6 * u, '#e9eaea')
    g.save()
    g.rotate((s > 0 ? 1 : -1) * mix(1.45, 0, t))
    g.lineCap = 'butt'
    for (const [c, w, dash] of [['#fff', 5 * u, []], [RED, 5 * u, [9 * u, 9 * u]]]) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); g.moveTo(0, 0); g.lineTo(L, 0); g.stroke() }
    g.setLineDash([])
    g.restore()
    const on = shut > 0.02 && Math.sin(now * 9 + s) > 0
    if (on) dot(g, 0, 0, 11 * u, 'rgba(255,60,50,.3)')
    dot(g, 0, 0, 3.4 * u, on ? '#ff4a3c' : '#7d2a2a')
  })
}
