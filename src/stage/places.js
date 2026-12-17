// The pictures that give every area its own character, seen from above: the souk and the port, a farm, the beach, ruins, the marina, a night out.
// What moves in them is in folk.js. ROOM: half of the width of each one, and its variants.
import { BLUE, CREAM, INK, LEAF, LEAF2, NEON, RED, SHADE, SKY, SUN, TAU, box, dice, dot, line, oval, put } from './palette.js'

const WALL = '#fffdf7', WOOD = '#b57a45', GREENS = ['#3f8a52', '#56a366']

const car = (g, x, y, a, c) => put(g, x, y, a, () => {
  box(g, -15, -6, 34, 17, 'rgba(0,0,0,.22)', 5)
  box(g, -17, -8.5, 34, 17, c, 5)
  box(g, -9, -6.5, 17, 13, '#20384e', 3)
  box(g, -6, -6.5, 11, 13, c, 2)
})
const parasol = (g, x, y, r, a, b) => {
  dot(g, x + 3, y + 4, r, SHADE)
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? a : b; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, (i / 8) * TAU, ((i + 1) / 8) * TAU); g.fill() }
}
const lounger = (g, x, y, a, c = CREAM) => put(g, x, y, a, () => { box(g, -3, -7, 8, 17, SHADE, 2); box(g, -4, -9, 8, 17, c, 2); box(g, -4, -9, 8, 5, SKY, 2) })
// a white building with a flat roof
const block = (g, x, y, w, h, c = WALL) => { box(g, x + 6, y + 8, w, h, SHADE); box(g, x + 3, y + 4, w, h, '#d7b88a'); box(g, x, y, w, h, c); g.strokeStyle = 'rgba(150,110,60,.22)'; g.lineWidth = 1.6; g.strokeRect(x + 4, y + 4, w - 8, h - 8) }
const palm = (g, x, y, r) => { for (const [k, w, c, dx] of [[1, 8, SHADE, 4], [1, 8, LEAF, 0], [0.66, 5, LEAF2, 0]]) for (let i = 0; i < 8; i++) put(g, x + dx, y + dx, (i / 8) * TAU + k, () => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(r * k * 0.5, -w * r / 27, r * k, 0); g.quadraticCurveTo(r * k * 0.5, w * r / 27, 0, 0); g.fill() }) }
const small = (g, x, y, a, hull, deck) => put(g, x, y, a, () => {
  for (const [k, c, d] of [[1, 'rgba(3,20,60,.22)', 3], [1, hull, 0], [0.66, deck, 0]]) { g.fillStyle = c; g.beginPath(); g.moveTo(d, -17 * k + d); g.bezierCurveTo(8 * k + d, -9 * k + d, 7 * k + d, 4 * k + d, 5.5 * k + d, 14 * k + d); g.lineTo(-5.5 * k + d, 14 * k + d); g.bezierCurveTo(-7 * k + d, 4 * k + d, -8 * k + d, -9 * k + d, d, -17 * k + d); g.fill() }
})

export const places = {
  // ---------- town ----------
  // A lane of the souk: striped awnings on both sides, and what is for sale in front of them
  souk(g) {
    const awnings = [RED, BLUE, LEAF, SUN, '#e8833a', SKY], goods = ['#f08a24', '#c8402a', '#6f9a3e', '#f2c14e', '#8a4f9e', '#fff6df']
    box(g, -98, -58, 206, 126, SHADE, 5); box(g, -103, -64, 206, 128, '#e0bf86', 5)
    box(g, -103, -15, 206, 30, '#f9ebcb')
    for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
      const x = -98 + i * 33.4, y = side < 0 ? -60 : 24, c = awnings[(i * 2 + (side > 0 ? 3 : 0) + (i > 2 ? 1 : 0)) % 6]
      box(g, x + 1, side < 0 ? -26 : 13, 27, 13, '#a8703c', 2) // the table
      for (let k = 0; k < 8; k++) dot(g, x + 5 + (k % 4) * 6.2, (side < 0 ? -22.5 : 16.5) + Math.floor(k / 4) * 6, 2.6, goods[(i * 3 + Math.floor((k % 4) / 2) + (side > 0 ? 2 : 0)) % 6])
      box(g, x + 4, y + 5, 28, 36, SHADE)
      for (let k = 0; k < 5; k++) box(g, x + k * 5.7, y, 5.8, 36, k % 2 ? CREAM : c)
      box(g, x, side < 0 ? y + 33 : y, 28.6, 3, 'rgba(7,24,43,.16)')
    }
  },
  // A square with a fountain, paved in rings, with a star of tiles
  plaza(g) {
    dot(g, 5, 7, 68, SHADE); dot(g, 0, 0, 68, '#e5c893'); dot(g, 0, 0, 62, '#fbeecd')
    g.strokeStyle = 'rgba(190,140,70,.45)'; g.lineWidth = 1.6
    for (const r of [53, 43, 33]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke() }
    for (let i = 0; i < 16; i++) put(g, 0, 0, (i / 16) * TAU, () => { g.beginPath(); g.moveTo(33, 0); g.lineTo(62, 0); g.stroke() })
    for (let i = 0; i < 4; i++) put(g, 0, 0, (i / 4) * TAU + TAU / 8, () => { box(g, 47, -7, 6, 14, WOOD, 2); dot(g, 59, 17, 9, SHADE); dot(g, 56, 14, 9, '#5f8f55'); dot(g, 54, 12, 5, '#7fae6d') })
    for (const a of [0, TAU / 8]) put(g, 0, 0, a, () => box(g, -20, -20, 40, 40, BLUE))
    dot(g, 0, 0, 18, CREAM); dot(g, 0, 0, 14.5, SKY); dot(g, 0, 0, 5, CREAM)
  },
  // Parked cars, with a yellow taxi or two
  parking(g, seed) {
    const r = dice(seed * 13 + 1), colors = ['#fffdf7', '#e9ecee', '#9db4c8', RED, '#2a6fb8', '#dfe3e6']
    box(g, -62, -30, 132, 70, SHADE, 5); box(g, -66, -35, 132, 70, '#5a6b7c', 5)
    for (let i = 0; i < 6; i++) line(g, [[-60 + i * 24, -29], [-60 + i * 24, 12]], 'rgba(251,243,226,.6)', 1.6)
    const taxi = Math.floor(r() * 4)
    for (let i = 0; i < 5; i++) if (i === taxi || r() < 0.75) car(g, -48 + i * 24, -8 + (r() - 0.5) * 4, r() < 0.5 ? TAU / 4 : -TAU / 4, i === taxi ? '#f5c21f' : colors[Math.floor(r() * 6)])
  },
  // The port of Sousse: a quay with containers and a crane, and a ship along it. The left end lies on land.
  port(g) {
    const colors = [RED, BLUE, '#e8833a', LEAF, SUN, '#fffdf7']
    box(g, -130, -42, 196, 46, 'rgba(3,20,60,.22)'); box(g, -134, -50, 196, 46, '#e3d8c0'); box(g, -134, -9, 196, 5, '#b9ab8d')
    line(g, [[-128, -18], [56, -18]], '#f2c14e', 2)
    for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) if ((i * 5 + j * 3) % 7) { const x = -118 + i * 19, y = -45 + j * 11; box(g, x + 2, y + 2, 17, 9, SHADE); box(g, x, y, 17, 9, colors[(i * 2 + j * 3) % 6]) }
    // the ship
    const hull = (d, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(-84 + d, 8 + d); g.lineTo(78 + d, 8 + d); g.quadraticCurveTo(112 + d, 14 + d, 124 + d, 26 + d); g.quadraticCurveTo(112 + d, 38 + d, 78 + d, 44 + d); g.lineTo(-84 + d, 44 + d); g.quadraticCurveTo(-92 + d, 26 + d, -84 + d, 8 + d); g.fill() }
    hull(6, 'rgba(3,20,60,.25)'); hull(0, '#b8283a')
    g.save(); g.translate(2, 2.6); g.scale(0.94, 0.9); hull(0, '#7c8a96'); g.restore()
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) box(g, -42 + i * 19, 11.5 + j * 10, 17.6, 9, colors[(i * 3 + j * 2 + 1) % 6])
    box(g, -78, 12, 26, 28, '#fffdf7', 2); box(g, -56, 15, 4, 22, '#20384e'); dot(g, -70, 26, 5, RED)
    // the crane
    line(g, [[14, -40], [14, 2]], SHADE, 8); line(g, [[10, -46], [10, 34]], '#f2c14e', 5); box(g, 2, -50, 16, 12, '#e0a21c', 2)
  },

  // A row of small shops. Their windows and awnings look down, to the street
  shops(g, look) {
    const r = dice(look * 23 + 4), colors = [RED, BLUE, LEAF, SUN, '#e8833a', SKY, '#8a4f9e'], goods = ['#f08a24', '#c8402a', '#6f9a3e', '#f2c14e', '#fff6df', SKY]
    for (let i = 0, last = -1; i < 5; i++) {
      const x = -84 + i * 33.6, deep = 36 + Math.floor(r() * 3) * 4
      let n = Math.floor(r() * 7)
      if (n === last) n = (n + 2) % 7
      last = n
      block(g, x + 1, 14 - deep, 31.6, deep, [WALL, CREAM, '#f6e7c8', '#fffaf0'][Math.floor(r() * 4)])
      if (r() < 0.4) { dot(g, x + 18, 2 - deep / 2, 6, '#e6d3ad'); dot(g, x + 16.6, 0.6 - deep / 2, 6, '#fff') } else if (r() < 0.5) box(g, x + 8, 20 - deep, 9, 7, '#c9ced2', 1)
      box(g, x + 4, 7, 25.6, 5, colors[n], 1) // the sign
      box(g, x + 5, 17, 28, 13, SHADE)
      for (let k = 0; k < 5; k++) box(g, x + 2 + k * 5.9, 13, 6, 12, k % 2 ? CREAM : colors[n])
      for (let k = 0; k < 4; k++) if (r() < 0.75) dot(g, x + 6 + k * 7, 28, 2.4, goods[Math.floor(r() * 6)])
    }
  },
  // the light of those shops after dark
  neon(g, look) {
    for (let i = 0; i < 5; i++) {
      const x = -84 + i * 33.6, c = NEON[(i * 2 + look) % 5], l = g.createLinearGradient(0, 22, 0, 58)
      l.addColorStop(0, `rgba(${c},.62)`); l.addColorStop(1, `rgba(${c},0)`)
      g.fillStyle = l
      g.beginPath(); g.moveTo(x + 3, 22); g.lineTo(x + 30, 22); g.lineTo(x + 37, 58); g.lineTo(x - 4, 58); g.fill()
      box(g, x + 4, 7, 25.6, 5, `rgb(${c})`, 2)
      box(g, x + 1, 4, 31.6, 11, `rgba(${c},.22)`, 4)
    }
  },
  // Somebody from above: shoulders and head
  body(g, [cloth, hair]) { oval(g, 2.5, 3.5, 4.4, 6.4, SHADE); dot(g, 2.6, -2.6, 2, INK); dot(g, -2.4, 2.6, 2, INK); oval(g, 0, 0, 3.5, 6, cloth); dot(g, 0.4, 0, 3.1, hair) },
  // A small cart that sells something to eat
  stand(g, [c]) {
    box(g, -12, -8, 30, 24, SHADE, 2); box(g, -15, -2, 30, 12, WOOD, 2)
    for (let k = 0; k < 6; k++) box(g, -16 + k * 5.4, -13, 5.5, 14, k % 2 ? CREAM : c)
    for (let k = 0; k < 4; k++) dot(g, -10 + k * 6.6, 5.5, 2.4, ['#f08a24', '#f2c14e', '#c8402a', '#fff6df'][k])
  },
  // Cars that drive, see streets.js. They look to the right
  car(g, [c, taxi]) {
    box(g, -15, -5, 33, 16, 'rgba(0,0,0,.24)', 5)
    for (const x of [-11, 6]) for (const y of [-9.4, 6.6]) box(g, x, y, 7, 2.8, '#1c232b', 1)
    box(g, -17, -8, 34, 16, c, 5)
    box(g, -10, -6.2, 18, 12.4, '#20384e', 3.5); box(g, -6.5, -6.2, 10, 12.4, c, 2)
    box(g, 14.4, -6.6, 2.2, 3.6, '#fff3c4', 1); box(g, 14.4, 3, 2.2, 3.6, '#fff3c4', 1)
    if (taxi) { box(g, -4, -3.4, 4, 6.8, '#fffdf7', 1); box(g, -17, -1.2, 5, 2.4, INK) }
  },
  beam(g) {
    for (const y of [-5, 5]) {
      const l = g.createRadialGradient(16, y, 1, 16, y, 54)
      l.addColorStop(0, 'rgba(255,236,180,.55)'); l.addColorStop(1, 'rgba(255,236,180,0)')
      g.fillStyle = l; g.beginPath(); g.moveTo(16, y); g.arc(16, y, 54, -0.26, 0.26); g.fill()
      dot(g, -17, y * 1.1, 2.1, '#ff3c32')
    }
  },
  halo(g) { const l = g.createRadialGradient(0, 0, 2, 0, 0, 62); l.addColorStop(0, 'rgba(255,208,120,.5)'); l.addColorStop(0.45, 'rgba(255,196,110,.2)'); l.addColorStop(1, 'rgba(255,196,110,0)'); g.fillStyle = l; g.fillRect(-62, -62, 124, 124) },

  // ---------- country ----------
  // A white farm around a yard, with a hedge of cactus
  farm(g) {
    box(g, -58, -44, 116, 90, '#eac27a', 8)
    block(g, -54, -42, 70, 30); block(g, -54, -12, 28, 46)
    dot(g, -40, 12, 9, '#e6d3ad'); dot(g, -41, 11, 9, '#fff')
    box(g, -22, -14, 9, 6, BLUE); box(g, 0, -14, 9, 6, BLUE)
    dot(g, 10, 20, 8, SHADE); dot(g, 8, 18, 8, '#d9c7a2'); dot(g, 8, 18, 4.6, '#3a6f94') // the well
    for (const [x, y] of [[34, -26], [44, -8], [30, 2]]) { dot(g, x + 2, y + 3, 9, SHADE); dot(g, x, y, 9, '#5f8f55'); dot(g, x - 2, y - 2, 5, '#7fae6d') }
    for (let i = 0; i < 7; i++) oval(g, -20 + i * 12, 42 + (i % 2) * 3, 6.5, 4.6, GREENS[i % 2], i)
  },
  // Round bales of hay
  hay(g) {
    for (const [x, y] of [[-17, -6], [12, -15], [8, 15]]) {
      dot(g, x + 3, y + 4, 12, SHADE); dot(g, x, y, 12, '#d99f35')
      g.strokeStyle = '#f3cd75'; g.lineWidth = 2
      for (const r of [8.5, 4.6]) { g.beginPath(); g.arc(x, y, r, 0.4, TAU - 0.5); g.stroke() }
    }
  },
  // Prickly pear, the hedge of the Tunisian countryside
  cactus(g, seed) {
    const r = dice(seed * 41 + 3)
    for (const pass of [0, 1]) {
      const q = dice(seed * 41 + 3)
      for (let i = 0; i < 9; i++) {
        const a = q() * TAU, d = 4 + q() * 17, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.8, t = q() * TAU
        if (!pass) oval(g, x + 3, y + 4, 9, 6.4, SHADE, t)
        else { oval(g, x, y, 9, 6.4, GREENS[i % 2], t); oval(g, x - 1, y - 1, 5.5, 3.4, 'rgba(160,214,150,.45)', t); if (r() < 0.6) dot(g, x + Math.cos(t) * 8, y + Math.sin(t) * 8, 2.5, RED) }
      }
    }
  },
  // The platform of a small station, next to the rails
  station(g) {
    box(g, -86, -9, 180, 24, SHADE); box(g, -90, -13, 180, 24, '#f1e2c2'); box(g, -90, -13, 180, 3.5, '#f2c14e')
    block(g, -34, 0, 68, 26); box(g, -30, -8, 60, 12, '#12a0a0', 2)
    for (const x of [-74, -56, 50, 68]) box(g, x, 0, 12, 4, WOOD, 1)
  },

  // ---------- the coast ----------
  // Straw parasols in rows, with loungers
  straw(g) {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const x = -34 + i * 34, y = -20 + j * 40
      lounger(g, x - 9, y + 13, 0, j ? RED : CREAM); lounger(g, x + 9, y + 13, 0)
      dot(g, x + 3, y + 4, 13, SHADE); dot(g, x, y, 13, '#d3a04b')
      for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU; line(g, [[x + Math.cos(a) * 3, y + Math.sin(a) * 3], [x + Math.cos(a) * 11.5, y + Math.sin(a) * 11.5]], '#efc878', 1.5) }
      dot(g, x, y, 2.4, '#8c5a2c')
    }
  },
  // Beach volleyball. The players and the ball move, see folk.js
  volley(g) {
    box(g, -58, -33, 116, 66, '#f6d592', 3)
    g.strokeStyle = BLUE; g.lineWidth = 3; g.strokeRect(-50, -26, 100, 52)
    line(g, [[4, -28], [4, 34]], SHADE, 3); line(g, [[0, -32], [0, 32]], CREAM, 3.4)
    dot(g, 0, -32, 3.4, RED); dot(g, 0, 32, 3.4, RED)
  },
  // Kayaks pulled up on the sand
  kayaks(g) {
    [RED, SUN, BLUE, '#fffdf7', LEAF2].forEach((c, i) => put(g, -30 + i * 15, (i % 2) * 5 - 2, 0.12, () => { oval(g, 3, 4, 5.6, 25, SHADE); oval(g, 0, 0, 5.6, 25, c); oval(g, 0, 2, 2.8, 8, 'rgba(7,24,43,.55)') }))
  },
  // A white hotel around its pool
  hotel(g) {
    box(g, -78, -58, 156, 118, '#f3dca9', 8)
    block(g, -78, -58, 156, 32); block(g, -78, -26, 32, 78); block(g, 46, -26, 32, 78)
    for (let i = 0; i < 8; i++) box(g, -68 + i * 18, -29, 10, 5, i % 3 ? SKY : BLUE)
    for (let i = 0; i < 4; i++) { box(g, -49, -18 + i * 17, 5, 9, SKY); box(g, 44, -18 + i * 17, 5, 9, SKY) }
    for (const x of [-60, 0, 60]) { dot(g, x + 2, -44, 8, '#e6d3ad'); dot(g, x, -46, 8, '#fff') }
    box(g, -27, -12, 54, 38, CREAM, 13); box(g, -23, -8, 46, 30, '#39a5d8', 10); box(g, -15, -3, 26, 4, 'rgba(255,255,255,.6)', 2); box(g, -6, 8, 20, 3, 'rgba(255,255,255,.5)', 2)
    for (const x of [-30, -10, 10, 30]) lounger(g, x, 42, 0, x % 20 ? CREAM : SUN)
    parasol(g, -20, 38, 8, RED, CREAM); parasol(g, 21, 38, 8, BLUE, CREAM)
  },
  // A pool in a garden
  pool(g) {
    const shape = (k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(-40 * k, 2 * k); g.bezierCurveTo(-44 * k, -30 * k, -8 * k, -30 * k, 4 * k, -20 * k); g.bezierCurveTo(22 * k, -8 * k, 44 * k, -22 * k, 42 * k, 8 * k); g.bezierCurveTo(40 * k, 32 * k, 6 * k, 22 * k, -8 * k, 24 * k); g.bezierCurveTo(-28 * k, 28 * k, -38 * k, 22 * k, -40 * k, 2 * k); g.fill() }
    box(g, -62, -44, 124, 88, '#7dbb62', 26); box(g, -52, -36, 104, 72, '#8fc973', 22)
    shape(1.12, CREAM); shape(0.96, '#39a5d8')
    line(g, [[-24, -4], [-8, -8]], 'rgba(255,255,255,.7)', 2.6); line(g, [[10, 4], [26, 0]], 'rgba(255,255,255,.7)', 2.6)
    lounger(g, -20, 35, 0.1); lounger(g, -6, 36, 0); lounger(g, 30, -28, 0.4, SUN); parasol(g, 14, -33, 10, RED, CREAM)
    palm(g, -48, -30, 17); palm(g, 50, 30, 17)
  },
  // The golf course of El Kantaoui
  golf(g) {
    const blob = (k, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(-92 * k, 8 * k); g.bezierCurveTo(-100 * k, -44 * k, -46 * k, -62 * k, -10 * k, -44 * k); g.bezierCurveTo(26 * k, -28 * k, 60 * k, -62 * k, 88 * k, -26 * k); g.bezierCurveTo(112 * k, 12 * k, 66 * k, 62 * k, 24 * k, 46 * k); g.bezierCurveTo(-8 * k, 34 * k, -30 * k, 62 * k, -62 * k, 46 * k); g.bezierCurveTo(-82 * k, 38 * k, -90 * k, 30 * k, -92 * k, 8 * k); g.fill() }
    blob(1, '#5fa552')
    g.save(); g.beginPath(); g.rect(-110, -70, 220, 140); g.clip(); blob(0.84, '#86c765'); g.restore()
    oval(g, 62, -6, 21, 17, '#a9dc7d'); oval(g, -62, 6, 16, 13, '#a9dc7d')
    for (const [x, y, a, b, t] of [[34, 22, 13, 8, 0.4], [86, 12, 8, 12, 0.2], [-34, -24, 14, 8, -0.3]]) { oval(g, x, y, a, b, '#d9b878', t); oval(g, x + 1, y + 1.5, a - 2, b - 2, '#fbe8b9', t) }
    oval(g, -14, 10, 19, 11, '#e9d7a5', 0.2); oval(g, -14, 10, 16.5, 8.6, '#3fa6d6', 0.2)
    for (const [x, y] of [[4, -30], [-74, -24], [12, 32], [-48, 34]]) { dot(g, x + 2, y + 3, 8, 'rgba(20,50,10,.25)'); dot(g, x, y, 8, '#3f7f47'); dot(g, x - 2, y - 2, 4.6, '#5fa05c') }
    dot(g, 64, -4, 2, INK); line(g, [[64, -4], [64, -27]], CREAM, 1.8); g.fillStyle = RED; g.beginPath(); g.moveTo(64, -28); g.lineTo(49, -23); g.lineTo(64, -18); g.fill()
  },
  // A jetty with boats on both sides. The left end lies on land.
  marina(g) {
    const hulls = [['#fffdf7', SKY], [RED, CREAM], ['#fffdf7', WOOD], [BLUE, CREAM], ['#fffdf7', SUN], ['#fffdf7', RED], [SUN, WOOD], ['#fffdf7', BLUE]]
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const x = -64 + i * 46
      box(g, x - 2 + 3, s < 0 ? -38 : 6, 4, 34, 'rgba(3,20,60,.22)'); box(g, x - 2, s < 0 ? -41 : 4, 4, 37, '#d3a673')
      small(g, x + 13, s * 24, s < 0 ? 0.04 : Math.PI + 0.04, ...hulls[(i * 2 + (s > 0)) % 8])
      if (i !== 2 || s > 0) small(g, x + 31, s * 23, s < 0 ? -0.03 : Math.PI, ...hulls[(i * 3 + 4 + (s > 0)) % 8])
    }
    box(g, -116, -1, 238, 12, 'rgba(3,20,60,.22)'); box(g, -120, -6, 238, 12, '#c08a52')
    for (let x = -116; x < 118; x += 8) box(g, x, -6, 1.4, 12, 'rgba(90,50,10,.35)')
    box(g, 98, -15, 26, 30, '#c08a52', 3); dot(g, 111, 0, 8, CREAM); dot(g, 111, 0, 4.6, RED) // the light at the end
  },
  // A board with a sail
  surfer(g, [c]) {
    line(g, [[0, 20], [0, 34]], 'rgba(255,255,255,.6)', 3)
    oval(g, 4, 5, 5.4, 21, 'rgba(3,20,60,.22)'); oval(g, 0, 0, 5.4, 21, CREAM)
    g.fillStyle = c; g.beginPath(); g.moveTo(0, -14); g.quadraticCurveTo(24, 0, 20, 17); g.lineTo(0, 3); g.fill()
    line(g, [[0, -14], [0, 4]], INK, 1.8); dot(g, -3, 6, 3.6, '#5b3a22')
  },

  // ---------- old stones ----------
  // What is left of a Roman house: a floor of mosaic between columns
  ruin(g, look) {
    box(g, -62, -42, 132, 94, 'rgba(50,20,0,.2)'); box(g, -68, -48, 132, 94, '#d9ad72')
    for (const [x, y, w, h] of [[-68, -48, 92, 8], [-68, -48, 8, 94], [-68, 38, 58, 8], [56, -12, 8, 58]]) { box(g, x + 4, y + 5, w, h, 'rgba(50,20,0,.22)'); box(g, x, y, w, h, '#f5dcae') } // the walls
    box(g, -44, -28, 84, 54, '#f7ecd2')
    const tile = [BLUE, RED, SUN, '#7a4a2a'], a = tile[look % 2], b = tile[2 + (look % 2)]
    for (let x = 0; x < 14; x++) for (const y of [-28, 20]) box(g, -44 + x * 6, y, 6, 6, x % 2 ? a : CREAM)
    for (let y = 1; y < 8; y++) for (const x of [-44, 34]) box(g, x, -28 + y * 6, 6, 6, y % 2 ? a : CREAM)
    for (let i = 0; i < 3; i++) put(g, -24 + i * 22, -1, 0, () => { for (const t of [0, TAU / 8]) put(g, 0, 0, t, () => box(g, -7.4, -7.4, 14.8, 14.8, i === 1 ? a : b)); dot(g, 0, 0, 5, CREAM); dot(g, 0, 0, 2.4, i === 1 ? b : a) })
    for (const [x, y, r] of [[-54, -34, 6.5], [-18, -38, 6.5], [18, -38, 6.5], [50, -34, 6.5], [50, 34, 6.5], [14, 34, 6.5], [-54, 30, 4.4]]) { dot(g, x + 4, y + 5, r, 'rgba(50,20,0,.28)'); dot(g, x, y, r, '#fff1cf'); dot(g, x, y, r * 0.55, '#e6c388') }
    put(g, 72, -30, 0.7, () => { box(g, -14, -2, 32, 10, 'rgba(50,20,0,.25)', 4); box(g, -17, -6, 32, 10, '#fbe6bd', 4); for (const x of [-9, -1, 7]) box(g, x, -6, 1.6, 10, '#dcb679') }) // a fallen column
  },
  // A village on top of a rock, like Takrouna
  village(g) {
    const r = dice(77), edge = Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * TAU, q = 84 + r() * 20; return [Math.cos(a) * q, Math.sin(a) * q * 0.8] })
    const rock = (k, c, d = 0) => { g.fillStyle = c; g.beginPath(); edge.forEach(([x, y]) => g.lineTo(x * k + d, y * k + d * 1.3)); g.fill() }
    rock(1, 'rgba(50,20,0,.26)', 9); rock(1, '#8f4324'); rock(0.86, '#a95630'); rock(0.7, '#d08a55')
    for (const [x, y, w, h] of [[-50, -22, 26, 22], [-20, -40, 32, 24], [16, -34, 26, 22], [-52, 6, 24, 22], [-24, -10, 22, 26], [26, -6, 30, 24], [-22, 22, 28, 18], [12, 22, 24, 20]]) { block(g, x, y, w, h, [WALL, '#f6e7c8', CREAM][Math.abs(x) % 3]); box(g, x + w / 2 - 4, y + h - 3, 8, 6, BLUE) }
    dot(g, 14, 7, 12, SHADE); dot(g, 11, 3, 12, '#fff'); dot(g, 11, 3, 4.5, SKY)
  },

  // ---------- night ----------
  // A café terrace. Its strings of light are in folk.js
  cafe(g) {
    box(g, -62, -38, 134, 86, SHADE, 4); box(g, -68, -44, 134, 86, WOOD, 4)
    for (let y = -36; y < 42; y += 9) box(g, -68, y, 134, 1.4, 'rgba(60,30,5,.3)')
    block(g, -68, -60, 134, 22); box(g, -56, -40, 110, 8, RED); for (let i = 0; i < 7; i++) box(g, -48 + i * 16, -40, 8, 8, CREAM)
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const x = -48 + i * 32, y = -10 + j * 32
      for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + 0.5 + i, X = x + Math.cos(a) * 11, Y = y + Math.sin(a) * 11; dot(g, X, Y, 4, '#f6e7c8'); if ((i * 3 + j + k) % 3) { dot(g, X, Y, 4.4, [BLUE, RED, SUN, LEAF2][(i + k * 2 + j) % 4]); dot(g, X, Y, 2.8, '#4a2f1d') } }
      dot(g, x + 1.5, y + 2, 7.4, SHADE); dot(g, x, y, 7.4, CREAM); dot(g, x - 2, y, 1.8, '#8c3b1e'); dot(g, x + 2.4, y - 1.4, 1.8, LEAF)
    }
  },
  // A beach club: its floor lights up and people dance, see folk.js
  club(g) {
    box(g, -72, -48, 154, 108, SHADE, 6); box(g, -78, -54, 154, 108, '#e9d3a6', 6)
    box(g, -52, -32, 102, 68, INK, 3)
    box(g, -26, -50, 50, 13, '#20384e', 3); for (const x of [-40, 30]) box(g, x, -50, 10, 13, INK, 2) // the music
    box(g, 56, -34, 13, 70, WOOD, 3); for (let i = 0; i < 5; i++) dot(g, 51, -26 + i * 14, 3.4, CREAM)
    for (let i = 0; i < 4; i++) box(g, -72, -30 + i * 17, 13, 12, i % 2 ? '#8a4f9e' : RED, 3)
  },
}

const CLOTH = [RED, SUN, BLUE, '#e8833a']
export const ROOM = {
  souk: [106], plaza: [72], parking: [70, 1, 2, 3], port: [136], farm: [62], hay: [32], cactus: [32, 1, 2, 3], station: [94],
  straw: [58], volley: [60], kayaks: [42], hotel: [86], pool: [66], golf: [104], marina: [126], surfer: [38, ...CLOTH.map((c) => [c])], ruin: [84, 1, 2], village: [106], cafe: [72], club: [80],
  shops: [92, 1, 2, 3, 4, 5], stand: [24, [RED], [BLUE], [SUN]], car: [22, ['#f5c21f', true], ['#fffdf7'], ['#dfe3e6'], [RED], ['#2a6fb8'], ['#9db4c8'], ['#3d4a57']], beam: [72], halo: [60], neon: [92, 1, 2, 3, 4, 5],
  body: [10, [RED, '#3b2415'], [BLUE, '#1f1510'], ['#fffdf7', '#1f1510'], ['#e8833a', '#3b2415'], [SKY, '#6b4423'], ['#7b3fa0', '#1f1510'], [LEAF2, '#3b2415'], [SUN, CREAM], ['#fffdf7', RED]],
  flock: [52], tractor: [82], // drawn in folk.js
}
