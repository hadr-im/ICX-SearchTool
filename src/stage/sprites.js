// The small pictures on the map: flat shapes seen from above, each drawn once and then reused.
// The places with a character of their own (souk, port, farm, hotel…) are in places.js.
import { BLUE, CREAM, INK, LEAF, LEAF2, RED, SKY, SUN, TAU, dice, dot } from './palette.js'
import { places, ROOM } from './places.js'
export { CREAM, INK, SKY, SUN, TAU, dice } from './palette.js'

const mix = (a, b, t) => a + (b - a) * t

const puffs = (g, color) => {
  g.fillStyle = color
  g.beginPath()
  for (const [x, y, r] of [[-62, 8, 30], [-28, -10, 40], [18, -14, 46], [58, 4, 34], [0, 14, 40], [84, 16, 20]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU) }
  g.fill()
}

const leaves = (g, r, w, c, turn) => {
  g.fillStyle = c
  for (let i = 0; i < 9; i++) {
    g.save()
    g.rotate((i / 9) * TAU + turn)
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * 0.5, -w, r, 0); g.quadraticCurveTo(r * 0.5, w, 0, 0); g.fill()
    g.restore()
  }
}
const grove = (g, tree) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { g.save(); g.translate((i - 1.5) * 34, (j - 1) * 34); tree(g); g.restore() } }

// the darker tone of the ground in every area
const GROUND = ['#e3b765', '#e3b765', '#dd9f2f', '#e9c47c', '#8f3d1c', '#d18420', '#b17f43', '#e3b765']

const art = {
  // the wind moves palms, trees and parasols, so their shadows, leaves and tops are separate pictures
  palmshade(g) { leaves(g, 27, 8, INK, 0) },
  palm(g) { leaves(g, 27, 8, LEAF, 0) },
  crown(g) { leaves(g, 18, 5, LEAF2, 0.35); dot(g, 0, 0, 3.4, '#8c5a2c') },
  treeshade(g) { dot(g, 3, 4, 12, 'rgba(60,40,10,.2)') },
  tree(g) { dot(g, 0, 0, 12, '#5f8f55'); dot(g, -3, -3, 6.5, '#7fae6d') },
  groveshade(g) { grove(g, art.treeshade) },
  grove(g) { grove(g, art.tree) },
  // a field: corn, vegetables, or ploughed earth
  field(g, look) {
    const [ground, rows, width, step] = [['#e9b23e', '#8fae4e', 7, 15], ['#a86f3c', '#6aa04f', 0, 13], ['#b9793f', '#9a6030', 3, 8]][look - 1]
    g.beginPath(); g.roundRect(-70, -48, 140, 96, 8); g.clip()
    g.fillStyle = ground; g.fillRect(-70, -48, 140, 96)
    g.strokeStyle = rows; g.lineWidth = width
    for (let y = -42; y < 50; y += step) {
      if (look === 2) for (let x = -62; x < 66; x += 11) { dot(g, x, y, 4.4, rows); dot(g, x - 1, y - 1, 2.2, '#a9cf7d') }
      else { g.beginPath(); g.moveTo(-70, y); g.lineTo(70, y); g.stroke() }
    }
  },
  ...places,
  towel(g, [a]) {
    dot(g, 6, 8, 18, 'rgba(60,40,10,.2)')
    g.save(); g.translate(30, 4); g.rotate(0.25)
    g.fillStyle = a; g.beginPath(); g.roundRect(-8, -15, 16, 30, 2); g.fill()
    g.fillStyle = CREAM; g.fillRect(-8, 6, 16, 4)
    g.restore()
  },
  umbrella(g, [a, b]) {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 18, (i / 8) * TAU, ((i + 1) / 8) * TAU); g.fill() }
    dot(g, 0, 0, 2, INK)
  },
  boat(g, [hull, deck]) {
    const shape = (k) => {
      g.beginPath(); g.moveTo(0, -30 * k)
      g.bezierCurveTo(13 * k, -16 * k, 12 * k, 6 * k, 9 * k, 24 * k)
      g.lineTo(-9 * k, 24 * k)
      g.bezierCurveTo(-12 * k, 6 * k, -13 * k, -16 * k, 0, -30 * k)
      g.fill()
    }
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2.4; g.lineCap = 'round'
    for (const x of [-1, 1]) { g.beginPath(); g.moveTo(x * 13, 18); g.quadraticCurveTo(x * 17, 34, x * 25, 48); g.stroke() }
    g.save(); g.translate(5, 6); g.fillStyle = 'rgba(3,20,60,.25)'; shape(1); g.restore()
    g.fillStyle = hull; shape(1)
    g.fillStyle = deck; shape(0.72)
    g.fillStyle = hull; g.beginPath(); g.roundRect(-5, -2, 10, 13, 2); g.fill()
  },
  // White houses with flat roofs, blue doors and a dome here and there, with lanes between them
  houses(g, seed) {
    const r = dice(seed * 97 + 5), W = 250, H = 190, blocks = []
    const cut = (x, y, w, h, n) => {
      if (n === 0 || (w < 62 && h < 62)) { blocks.push([x, y, w, h]); return }
      const k = mix(0.36, 0.64, r())
      if (w > h) { cut(x, y, w * k, h, n - 1); cut(x + w * k, y, w * (1 - k), h, n - 1) } else { cut(x, y, w, h * k, n - 1); cut(x, y + h * k, w, h * (1 - k), n - 1) }
    }
    cut(-W / 2, -H / 2, W, H, 5)
    for (const [x, y, w, h] of blocks) {
      if (Math.hypot((x + w / 2) / (W / 2), (y + h / 2) / (H / 2)) > 1.02 && r() < 0.75) continue // an uneven edge
      const a = x + 3, b = y + 3, c = w - 8, d = h - 8, q = r()
      g.fillStyle = 'rgba(80,45,10,.18)'; g.fillRect(a + 7, b + 9, c, d)
      g.fillStyle = '#d7b88a'
      g.beginPath(); g.moveTo(a, b + d); g.lineTo(a + 4, b + d + 5); g.lineTo(a + c + 4, b + d + 5); g.lineTo(a + c + 4, b + 5); g.lineTo(a + c, b); g.lineTo(a + c, b + d); g.fill()
      g.fillStyle = ['#fffdf7', CREAM, '#f6e7c8', '#fffaf0'][Math.floor(r() * 4)]; g.fillRect(a, b, c, d)
      g.strokeStyle = 'rgba(150,110,60,.22)'; g.lineWidth = 1.6; g.strokeRect(a + 4, b + 4, c - 8, d - 8)
      if (q < 0.2 && c > 26 && d > 26) {
        const R = Math.min(c, d) * 0.28, X = a + c / 2, Y = b + d / 2
        dot(g, X + 2, Y + 2, R, '#e6d3ad'); dot(g, X, Y, R, '#fff'); dot(g, X, Y, R * 0.32, SKY)
      } else if (q < 0.6) { g.fillStyle = q < 0.45 ? BLUE : SKY; g.fillRect(a + c * 0.3, b + d - 5, Math.min(11, c * 0.4), 9) }
      else if (q < 0.74) { g.fillStyle = [RED, SUN, SKY][Math.floor(r() * 3)]; g.fillRect(a + 8, b + 8, Math.min(16, c - 16), 8) }
    }
  },
  // The courtyard of the Great Mosque, with its round corner tower
  mosque(g) {
    g.fillStyle = 'rgba(80,45,10,.2)'; g.fillRect(-72, -50, 160, 120)
    g.fillStyle = '#c79a5e'; g.fillRect(-80, -56, 164, 120)
    g.fillStyle = '#f0d8a6'; g.fillRect(-80, -60, 160, 120)
    g.fillStyle = '#fff6df'; g.fillRect(-58, -42, 116, 70)
    g.fillStyle = '#e2c48c'
    for (let x = -54; x < 56; x += 12) { g.fillRect(x, -42, 7, 6); g.fillRect(x, 22, 7, 6) }
    for (let y = -32; y < 20; y += 12) { g.fillRect(-58, y, 6, 7); g.fillRect(52, y, 6, 7) }
    for (const [x, y, r] of [[-78, -58, 17], [78, -58, 12], [0, 45, 12]]) { dot(g, x + 3, y + 4, r, '#c79a5e'); dot(g, x, y, r, '#fbe9c4'); dot(g, x, y, r * 0.5, '#e8cb94') }
  },
  // The Ribat: a square fortress, a tower in every corner and one that stands above the rest
  fort(g) {
    g.fillStyle = 'rgba(50,20,0,.25)'; g.fillRect(-76, -70, 164, 164)
    g.fillStyle = '#e0a262'; g.fillRect(-84, -84, 168, 168)
    g.fillStyle = '#f2c489'; g.fillRect(-84, -84, 164, 164)
    g.fillStyle = '#d88f50'; g.fillRect(-60, -60, 116, 116)
    g.fillStyle = '#f7d7a6'; g.fillRect(-48, -48, 92, 92)
    g.fillStyle = '#d88f50'
    for (let i = -78; i < 78; i += 14) { g.fillRect(i, -84, 7, 6); g.fillRect(i, 74, 7, 6); g.fillRect(-84, i, 6, 7); g.fillRect(74, i, 6, 7) }
    for (const [x, y, r] of [[-82, -82, 19], [80, -82, 27], [-82, 80, 19], [80, 80, 19], [-2, 82, 15]]) { dot(g, x + r * 0.35, y + r * 0.45, r, 'rgba(50,20,0,.25)'); dot(g, x, y, r, '#f7d7a6'); dot(g, x, y, r * 0.58, '#e0a262') }
  },
  rock(g, seed) {
    const r = dice(seed * 31 + 9), pts = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TAU, q = mix(17, 30, r()); return [Math.cos(a) * q, Math.sin(a) * q * 0.8] })
    const shape = (x, y, k, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([X, Y], i) => g[i ? 'lineTo' : 'moveTo'](x + X * k, y + Y * k)); g.fill() }
    shape(5, 7, 1, 'rgba(50,20,0,.22)'); shape(0, 0, 1, '#9c4a28'); shape(-3, -4, 0.66, '#cf7a4c')
  },
  // The open air theatre: rows of seats around a lit stage
  theatre(g) {
    const half = (r, c, x = 0, y = 0) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, Math.PI, TAU); g.fill() }
    half(96, 'rgba(40,20,0,.25)', 7, 9); g.fillRect(-55, 9, 124, 26)
    for (let i = 0; i < 6; i++) half(96 - i * 11, i % 2 ? '#e9c48c' : '#fbe6bd')
    half(32, '#7b3fa0')
    g.fillStyle = INK; g.fillRect(-62, 0, 124, 26)
    for (let i = 0; i < 6; i++) dot(g, -50 + i * 20, 8, 4, [RED, SUN, SKY][i % 3])
  },
  patch(g, look) { g.globalAlpha = 0.24; puffs(g, GROUND[look - 1]) },
  cloud(g) { puffs(g, '#fff') },
  shade(g) { puffs(g, INK) },
}

// How much room each one needs (half of its width), and its variants
const PARASOLS = [[RED, CREAM], [SUN, CREAM], [BLUE, CREAM], [SKY, '#fff']]
const KIND = {
  palm: [36], palmshade: [36], crown: [36], tree: [18], treeshade: [18], grove: [78], groveshade: [78], field: [82, 1, 2, 3], mosque: [100], fort: [112], theatre: [108], patch: [112, 1, 2, 3, 4, 5, 6, 7, 8], cloud: [112], shade: [112], rock: [36, 1, 2, 3], houses: [146, 1, 2, 3, 4],
  umbrella: [46, ...PARASOLS], towel: [46, ...PARASOLS],
  ...ROOM,
  boat: [52, ['#fffdf7', '#d79b5c'], [RED, CREAM], ['#fffdf7', SKY], [SUN, '#8c5a2c']],
}
export const room = (kind) => KIND[kind][0]
export const looks = (kind) => KIND[kind].length - 1 // 0: it has only one look
export function picture(kind, look, scale) {
  const r = KIND[kind][0] + 6, size = Math.ceil(r * 2 * scale), cv = sheet(size), g = cv.getContext('2d')
  g.scale(scale, scale)
  g.translate(r, r)
  art[kind](g, KIND[kind][look])
  return { image: cv.transferToImageBitmap?.() ?? cv, r } // a bitmap is drawn faster than a canvas
}
const sheet = (size) => { if (self.OffscreenCanvas) return new OffscreenCanvas(size, size); const cv = document.createElement('canvas'); cv.width = cv.height = size; return cv }

// Grass and pebbles, or ripples in the sand, as a pattern that repeats
export function texture(g, zone, scale, u) {
  const S = 620, size = Math.round(S * scale), cv = sheet(size), c = cv.getContext('2d'), roll = dice(zone * 7 + 2)
  c.scale(size / S, size / S)
  c.strokeStyle = GROUND[zone]
  c.globalAlpha = 0.8
  c.lineWidth = 2
  c.lineCap = 'round'
  c.beginPath()
  for (let i = 0; i < 78; i++) {
    const x = mix(16, S - 16, roll()), y = mix(12, S - 12, roll()), s = mix(0.8, 1.3, roll())
    if (zone === 3 || zone === 5) { c.moveTo(x - 13 * s, y); c.quadraticCurveTo(x - 6 * s, y - 5 * s, x, y); c.quadraticCurveTo(x + 6 * s, y + 5 * s, x + 13 * s, y) }
    else if (i % 3) for (const d of [-4, 0, 4]) { c.moveTo(x + d * 0.4 * s, y); c.lineTo(x + d * s, y - (d ? 6 : 8) * s) }
    else for (const [d, e] of [[0, 0], [5, 3], [-4, 4]]) { c.moveTo(x + d * s, y + e * s); c.lineTo(x + (d + 0.6) * s, y + e * s) }
  }
  c.stroke()
  const p = g.createPattern(cv, 'repeat')
  p.setTransform(new DOMMatrix().scale((S * u) / size))
  return p
}

export function train(g, length = 4) {
  for (let i = 0; i < length; i++) {
    const x = i * 96, box = (X, Y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(X, Y, w, h, r); g.fill() }
    box(x + 5, -9, 90, 30, 7, 'rgba(60,35,10,.2)')
    box(x, -15, 90, 30, i ? 5 : [15, 5, 5, 15], '#12a0a0')
    box(x + 14, -8, 62, 16, 4, '#eafafa')
    box(x + 26, -4, 14, 8, 0, '#0c6f74')
    box(x + 50, -4, 14, 8, 0, '#0c6f74')
  }
}

// A louage from above: white, red stripe, sign on the roof
// blink: 0 to 1, the light of its indicators while it waits
export function louage(g, night, blink = 0) {
  const box = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
  if (night > 0.01) {
    const l = g.createRadialGradient(30, 0, 2, 60, 0, 120)
    l.addColorStop(0, `rgba(255,230,160,${0.6 * night})`)
    l.addColorStop(1, 'rgba(255,230,160,0)')
    g.fillStyle = l
    g.beginPath(); g.moveTo(26, -8); g.lineTo(165, -52); g.lineTo(165, 52); g.lineTo(26, 8); g.fill()
  }
  box(-27, -11, 58, 29, 9, 'rgba(0,0,0,.28)')
  for (const x of [-19, 11]) { box(x, -15.5, 11, 4, 2, '#20252c'); box(x, 11.5, 11, 4, 2, '#20252c') }
  box(-29, -14, 58, 28, 8, '#fbfaf5')
  g.fillStyle = '#d02231'; g.fillRect(-25, -13.6, 47, 3.2); g.fillRect(-25, 10.4, 47, 3.2)
  g.fillStyle = '#20384e'
  g.beginPath(); g.moveTo(13, -9.5); g.quadraticCurveTo(23, -8, 23, 0); g.quadraticCurveTo(23, 8, 13, 9.5); g.quadraticCurveTo(15.5, 0, 13, -9.5); g.fill()
  box(-26, -8.5, 3.6, 17, 1.6, '#20384e')
  box(-19, -8.5, 29, 17, 4, '#e9eaea')
  box(-4, -5.5, 5, 11, 1.8, '#f2c14e')
  box(26, -11, 3, 4.4, 1.4, '#ffe9a8')
  box(26, 6.6, 3, 4.4, 1.4, '#ffe9a8')
  if (blink > 0.02) for (const [x, y] of [[25, -12.5], [25, 12.5], [-27, -12.5], [-27, 12.5]]) { dot(g, x, y, 7, `rgba(255,150,30,${0.3 * blink})`); dot(g, x, y, 2.6, `rgba(255,160,40,${blink})`) }
}
