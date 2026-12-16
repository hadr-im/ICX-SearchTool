// The opening: a short motion design film about Tunisia and Sousse. Every shot turns into the next one, and no movement is used twice.
// 1. Wall    tiles are laid from the edges of the screen to the middle
// 2. Gather  they fly together, and the committee's logo comes out of them
// 3. Melt    the letters run together into one drop, and the crescent and star of the flag open in it
// 4. Shrink  the red draws back into the shape of Tunisia, and the disc becomes the pin on Sousse
// 5. Fly     the camera flies down to Sousse, and the first photo comes towards it and settles
import geo from './geo.json'
import logo from './logo.json'

const TAU = Math.PI * 2
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const seg = (t, a, b) => clamp((t - a) / (b - a))
const mix = (a, b, t) => a + (b - a) * t
const soft = (t) => t * t * t * (t * (t * 6 - 15) + 10) // slow start, slow end
const snap = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)) // fast start, long end
const pop = (t) => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2) // goes a little too far, then settles

// when each scene starts, in seconds
const TURN = 1.12, FLOW = 0.66, MELT = 1.88, ARRIVE = 2.42
export const WAIT = 1.05 // the logo is complete, and it glows softly while the first photo is still loading
export const OPEN = ARRIVE // a skip runs the film fast until here
export const TEXT = ARRIVE + 0.6 // the places come in
export const INTRO = ARRIVE + 1.1

const NIGHT = '#07182b' // the same as the page, so nothing changes when the film starts
const GOLD = '#ecd08f', RED = '#e70013'
const CREAM = '#fbf3e2', BLUE = '#0a5cb8', SKY = '#58b4d9', SUN = '#f6c65b' // the tiles. Selim chose these, don't mute them
const SOUSSE = [10.64, 35.83] // longitude, latitude

export function intro(s, t, now, wait = 0) {
  const { W, H, hx: X, hy: Y, hr: R } = s
  if (s.ready !== R) prepare(s)
  if (!s.warm && s.playing && s.lens && !s.lens.lost) { // one hidden draw while the logo stands still, so the photo opens without a hitch
    s.warm = true
    s.drawLens(s.heroShot(0, 1), null, { r: 2, r0: R, edge: 0 })
  }
  const size = Math.hypot(Math.max(X, W - X), Math.max(Y, H - Y)) // a circle this big covers the screen
  if (t < MELT) flow(s, t, wait, size)
  else country(s, t, now, size)
  words(s, t)
}

// ---------- 1 and 2. the wall and the logo ----------
const whole = new Path2D(logo.pieces.map((p) => p.d).join(''))
// The wall is laid tile by tile from the edges of the screen, then every tile flies to the middle and gets smaller
function gather(s, t, size) {
  const { g, W, H, hx: X, hy: Y, hr: R } = s, q = R * 0.186, nx = Math.ceil(Math.max(X, W - X) / (2 * q) + 0.5), ny = Math.ceil(Math.max(Y, H - Y) / (2 * q) + 0.5)
  const part = (x, y, turn, draw) => {
    const far = Math.hypot(x, y), d = Math.min(1, far / size), a = 0.3 * (1 - d), u = 1 - Math.pow(1 - seg(t, a, a + 0.36), 4), go = seg(t, 0.5 + 0.12 * (1 - d), 0.84 + 0.1 * (1 - d)), e = go * go * (3 - 2 * go)
    if (u <= 0 || e >= 1) return
    const pull = 1 - e * (1 - Math.min(1, s.mark / (far || 1))) * 0.8, k = u * (1 - e)
    g.save()
    g.translate(X + x * pull, Y + y * pull)
    g.rotate(turn * (1 - u + e))
    draw(k)
    g.restore()
  }
  const all = (draw) => { for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) draw(i * 2 * q, j * 2 * q) }
  const put = (img, r) => (k) => g.drawImage(img, -r * k, -r * k, 2 * r * k, 2 * r * k)
  const side = q + 0.5 // a hair more, so there are no seams
  g.fillStyle = CREAM
  all((x, y) => part(x, y, 0, (k) => g.fillRect(-side * k, -side * k, 2 * side * k, 2 * side * k)))
  const flower = put(s.petals, q), star = put(s.star, q * 0.35), disc = put(s.disc, q * 0.65)
  all((x, y) => {
    part(x, y, -TAU / 4, flower)
    part(x, y, TAU / 8, star)
    part(x + q, y + q, 0, disc)
  })
}
// The logo. While the tiles gather, it comes out of them as a ring that closes on the middle
function mark(s, t, size, wait) {
  const { g, hx: X, hy: Y } = s, k = s.mark / logo.r, ring = soft(seg(t, 0.5, 0.92)), out = s.mark * 1.5
  const glow = 1 - 0.4 * Math.pow(Math.sin((Math.PI * wait) / 1.6), 2) * seg(t, 0.95, 1.02) * (1 - seg(t, WAIT, TURN)) // a slow pulse while it waits
  g.fillStyle = NIGHT
  g.fillRect(0, 0, s.W, s.H)
  if (ring < 1) gather(s, t, size)
  if (ring <= 0) return
  g.save()
  if (ring < 1) {
    g.beginPath()
    g.arc(X, Y, out, 0, TAU)
    g.arc(X, Y, out * (1 - ring), 0, TAU, true)
    g.clip()
    g.fillStyle = NIGHT
    g.fillRect(X - out, Y - out, 2 * out, 2 * out)
  }
  g.translate(X, Y)
  g.scale(k, k)
  g.globalAlpha = glow
  g.fillStyle = CREAM
  g.fill(whole, 'evenodd')
  g.restore()
}

// ---------- 3. from the logo to the flag ----------
// Both shapes are kept as a grid of distances to their edge: above zero inside, below zero outside. Between two such grids
// there is a smooth way, and at every moment the line where it is zero is the edge of the liquid.
const CELL = 10, GW = 284, GH = 380 // in units of the logo, whose circle has a radius of 1348
function distances(draw) {
  const c = document.createElement('canvas'), n = GW * GH, FAR = 1e9
  c.width = GW
  c.height = GH
  const g = c.getContext('2d', { willReadFrequently: true })
  g.translate((GW - 1) / 2 + 0.5, (GH - 1) / 2 + 0.5)
  g.scale(1 / CELL, 1 / CELL)
  draw(g)
  const px = g.getImageData(0, 0, GW, GH).data, out = new Float64Array(n), into = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const v = px[i * 4 + 3] / 255, e = 0.5 - v // the soft pixels of the edge tell where in the cell it runs
    out[i] = v >= 1 ? 0 : v <= 0 ? FAR : Math.max(0, e) ** 2
    into[i] = v >= 1 ? FAR : v <= 0 ? 0 : Math.max(0, -e) ** 2
  }
  const m = Math.max(GW, GH), v = new Int32Array(m), z = new Float64Array(m + 1), row = new Float64Array(m)
  const line = (d, at, step, len) => { // exact squared distance along one line
    for (let q = 0; q < len; q++) row[q] = d[at + q * step]
    v[0] = 0
    z[0] = -FAR
    z[1] = FAR
    for (let q = 1, k = 0; q < len; q++) {
      let s
      do s = (row[q] - row[v[k]] + q * q - v[k] * v[k]) / (q - v[k]) / 2
      while (s <= z[k] && --k > -1)
      v[++k] = q
      z[k] = s
      z[k + 1] = FAR
    }
    for (let q = 0, k = 0; q < len; q++) {
      while (z[k + 1] < q) k++
      d[at + q * step] = row[v[k]] + (q - v[k]) ** 2
    }
  }
  for (const d of [out, into]) {
    for (let x = 0; x < GW; x++) line(d, x, GW, GH)
    for (let y = 0; y < GH; y++) line(d, y * GW, 1, GW)
  }
  return Float32Array.from(out, (o, i) => (Math.sqrt(into[i]) - Math.sqrt(o)) * CELL)
}
// The same grid with its details rounded off, as a liquid would
function round(d, reach) {
  let from = d.slice(), to = new Float32Array(d.length)
  for (let pass = 0; pass < 6; pass++) {
    const step = pass % 2 ? GW : 1, len = pass % 2 ? GH : GW, lines = pass % 2 ? GW : GH, jump = pass % 2 ? 1 : GW
    for (let l = 0; l < lines; l++) for (let q = 0, at = l * jump, sum = from[at] * (2 * reach + 1); q < len; q++) {
      if (q === 0) for (let k = 1; k <= reach; k++) sum += from[at + k * step] - from[at]
      else sum += from[at + Math.min(len - 1, q + reach) * step] - from[at + Math.max(0, q - reach - 1) * step]
      to[at + q * step] = sum / (2 * reach + 1)
    }
    ;[from, to] = [to, from]
  }
  return from
}
// The line where the grid is zero, as a path
const T = 0, E = 1, B = 2, L = 3, WAYS = [[], [L, T], [T, E], [L, E], [E, B], [L, T, E, B], [T, B], [L, B], [B, L], [B, T], [T, E, B, L], [B, E], [E, L], [E, T], [T, L], []]
function outline(d, next) {
  const path = new Path2D(), id = (i, side) => (side === T ? 2 * i : side === L ? 2 * i + 1 : side === B ? 2 * (i + GW) : 2 * (i + 1) + 1), from = []
  next.fill(-1)
  for (let y = 0; y < GH - 1; y++) for (let x = 0, i = y * GW; x < GW - 1; x++, i++) {
    const m = (d[i] > 0 ? 1 : 0) | (d[i + 1] > 0 ? 2 : 0) | (d[i + GW + 1] > 0 ? 4 : 0) | (d[i + GW] > 0 ? 8 : 0)
    if (m === 0 || m === 15) continue
    const w = WAYS[m]
    for (let k = 0; k < w.length; k += 2) from.push((next[id(i, w[k])] = id(i, w[k + 1]), id(i, w[k])))
  }
  for (const a of from) {
    let e = a, first = true
    while (next[e] >= 0) {
      const i = e >> 1, down = e & 1, f = d[i] / (d[i] - d[i + (down ? GW : 1)]), x = ((i % GW) + (down ? 0 : f) - (GW - 1) / 2) * CELL, y = (Math.floor(i / GW) + (down ? f : 0) - (GH - 1) / 2) * CELL
      path[first ? 'moveTo' : 'lineTo'](x, y)
      first = false
      const to = next[e]
      next[e] = -1
      e = to
    }
    if (!first) path.closePath()
  }
  return path
}
const ease = (t) => t * t * (3 - 2 * t)
const DEPTH = 250 // a little more than the thickest part of the crescent
function between({ logo: a, melted, disc, signs, d, next, late, live }, u) {
  const open = DEPTH * (1 - ease(seg(u, 0.14, 1))), away = 620 * (1 - ease(seg(u, 0, 0.52)))
  for (const i of live) {
    const e = ease(clamp(u * 1.55 - late[i])), m = Math.min(1, e * 5), from = a[i] + (melted[i] - a[i]) * m, rim = disc[i]
    let v
    if (rim > 0) { // inside the circle the gaps close, the narrow ones first
      const near = Math.min(1, rim / 60)
      v = from + (Math.min(rim, 70) - from) * e + 36 * e * (1 - e) * near
      const sign = open - signs[i] // the crescent and the star start as a thin line and get thicker
      if (sign < v) v = sign
    } else { // outside it the long strokes slide back into the drop, with a round tip
      const tip = rim + away, h = Math.max(0, 1 - Math.abs(from - tip) / 50)
      v = Math.min(from, tip) - 12.5 * h * h
    }
    d[i] = v
  }
  return outline(d, next)
}
function flow(s, t, wait, size) {
  const u = seg(t, TURN, TURN + FLOW)
  if (u <= 0) {
    if (t > 0.95) between(s.liquid, t % 1) // not shown: the browser gets quick at it while the logo stands still
    return mark(s, t, size, wait)
  }
  const { g, W, H, hx: X, hy: Y } = s, r = s.mark
  // a red light grows behind it, without an edge
  const red = ease(seg(u, 0.04, 0.85)), reach = size * 2.6 * red
  g.fillStyle = NIGHT
  g.fillRect(0, 0, W, H)
  if (red > 0) {
    const light = g.createRadialGradient(X, Y, 0, X, Y, Math.max(1, reach))
    light.addColorStop(0, 'rgba(231,0,19,1)')
    light.addColorStop(0.4, 'rgba(231,0,19,1)')
    light.addColorStop(0.7, 'rgba(231,0,19,0.45)')
    light.addColorStop(1, 'rgba(231,0,19,0)')
    g.globalAlpha = ease(seg(u, 0.04, 0.4))
    g.fillStyle = light
    g.fillRect(0, 0, W, H)
    g.globalAlpha = 1
  }
  if (u >= 1) return emblem(s, r)
  const k = (r / logo.r) * (1 - 0.035 * Math.sin(Math.PI * ease(u))) // it draws in a little while it melts
  g.save()
  g.translate(X, Y)
  g.scale(k, k)
  g.fillStyle = `rgb(${mix(251, 255, u)}, ${mix(243, 255, u)}, ${mix(226, 255, u)})`
  g.fill(between(s.liquid, u), 'evenodd')
  g.restore()
}

// ---------- the tiles ----------
// An eight-pointed star in a ring of petals, and a disc where four tiles meet
function petals(g, q, color = BLUE) {
  g.fillStyle = color
  for (let k = 0; k < 4; k++) {
    g.rotate(TAU / 4)
    g.beginPath()
    g.moveTo(q * 0.3, 0)
    g.quadraticCurveTo(q * 0.66, -q * 0.3, q, 0)
    g.quadraticCurveTo(q * 0.66, q * 0.3, q * 0.3, 0)
    g.fill()
  }
}
function star8(g, r, color = SUN) {
  g.fillStyle = color
  for (let k = 0; k < 2; k++) {
    g.fillRect(-r, -r, 2 * r, 2 * r)
    g.rotate(TAU / 8)
  }
  g.rotate(-TAU / 4)
}
// Everything heavy is drawn once, before the film needs it
function prepare(s) {
  const { hr: R, dpr } = s, q = R * 0.3, page = (w, draw) => {
    const c = document.createElement('canvas')
    c.width = c.height = Math.ceil(w * dpr)
    const g = c.getContext('2d')
    g.scale(c.width / w, c.width / w)
    g.translate(w / 2, w / 2)
    draw(g)
    return c
  }
  s.ready = R
  s.mark = Math.min(R * 0.62, (wordLine(s) - (s.name?.size || 32) * 1.5 - s.hy) / 1.37) // the logo leaves room for the count
  s.petals = page(2 * q, (g) => petals(g, q))
  s.disc = page(1.3 * q, (g) => { for (const [r, c] of [[0.62, BLUE], [0.36, SKY]]) { g.fillStyle = c; g.beginPath(); g.arc(0, 0, q * r, 0, TAU); g.fill() } })
  s.star = page(q * 0.7, (g) => star8(g, q * 0.235))
  if (!s.liquid) {
    const r = logo.r, n = GW * GH, letters = distances((g) => g.fill(whole, 'evenodd')), melted = round(letters.map((v) => Math.max(-70, Math.min(70, v))), 7)
    const signs = distances((g) => { // the red on the disc
      const ring = (x, r, hole) => { g.globalCompositeOperation = hole ? 'destination-out' : 'source-over'; g.beginPath(); g.arc(x, 0, r, 0, TAU); g.fill() }
      ring(0, r * 0.75)
      ring(r * 0.2, r * 0.6, true)
      g.globalCompositeOperation = 'source-over'
      g.beginPath()
      STAR.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * r, y * r))
      g.fill()
    })
    const disc = new Float32Array(n), late = new Float32Array(n), live = []
    for (let i = 0; i < n; i++) {
      const far = Math.hypot((i % GW) - (GW - 1) / 2, Math.floor(i / GW) - (GH - 1) / 2) * CELL
      disc[i] = r - far
      late[i] = 0.1 * Math.min(1, far / r) // the middle goes first
      if (far < r + 2 * CELL || letters[i] > -3 * CELL) live.push(i) // the rest always stays outside
    }
    s.liquid = { logo: letters, melted, disc, signs, late, live: Int32Array.from(live), d: new Float32Array(n).fill(-70), next: new Int32Array(2 * GW * (GH + 1)) }
  }
  s.land = new Path2D()
  for (const ring of rings) ring.forEach(([lon, lat], i) => s.land[i ? 'lineTo' : 'moveTo']((lon - SOUSSE[0]) * COAST, SOUSSE[1] - lat))
  // the letters, so their first appearance costs nothing
  page(8, (g) => { for (const [size, text] of [[s.name?.size || 32, 'Tunisia تونس 0123456789%'], [s.title?.size || 60, 'Sousse']]) { g.font = `600 ${size}px "El Messiri V"`; g.fillText(text, 0, 0) } })
}
// ---------- 3. the flag ----------
// Official proportions, with the disc as the unit
const STAR = [[-0.25, 0], [0.061, 0.428], [0.564, 0.2645], [0.564, -0.2645], [0.061, -0.428]].flatMap(([x, y], i) => { // five points, and the five corners between them
  const a = Math.PI + ((i * 2 + 1) * -TAU) / 10
  return [[x, y], [0.2 + 0.171 * Math.cos(a), 0.171 * Math.sin(a)]]
})
function emblem(s, r, g = s.g, X = s.hx, Y = s.hy) {
  const disc = (x, r, fill) => {
    g.fillStyle = fill
    g.beginPath()
    g.arc(x, 0, r, 0, TAU)
    g.fill()
  }
  g.save()
  g.translate(X, Y)
  disc(0, r, '#fff')
  disc(0, r * 0.75, RED)
  disc(r * 0.2, r * 0.6, '#fff')
  g.fillStyle = RED
  g.beginPath()
  STAR.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * r, y * r))
  g.fill()
  g.restore()
}

// ---------- 4 and 5. the country ----------
// Sousse stands in the middle of the screen from the start, right where the disc of the flag is
const rings = geo.tunisia.coordinates.map((p) => p[0])
const COAST = Math.cos((34 * Math.PI) / 180)
// How wide the edge of the country must be to just cover the screen, so the red moves from the first frame
function cover(s, k) {
  const { W, H, hx: X, hy: Y } = s, key = [W, H, X, Y, k].join()
  if (s.redEdge?.key === key) return s.redEdge.far
  let far = 0
  for (let i = 0; i <= 8; i++) for (const [x, y] of [[(W * i) / 8, 0], [(W * i) / 8, H], [0, (H * i) / 8], [W, (H * i) / 8]]) {
    let near = Infinity
    for (const ring of rings) for (const [lon, lat] of ring) near = Math.min(near, Math.hypot((lon - SOUSSE[0]) * COAST * k + X - x, (SOUSSE[1] - lat) * k + Y - y))
    far = Math.max(far, near)
  }
  s.redEdge = { key, far }
  return far
}
function country(s, t, now, size) {
  const { g, W, H, hx: X, hy: Y, hr: R } = s, melt = ease(seg(t, MELT, MELT + 0.42)), u = t - ARRIVE
  const k0 = Math.min(R * 0.46, (X - 16) / 2.62), fly = Math.pow(clamp(u / 0.5), 2.4), k = k0 * Math.pow(40, fly) // pixels per degree. The west stays on a phone screen
  const photo = (zoom) => s.drawLens(s.heroShot(0, zoom), null, { r: R, r0: R, shade: 0, open: 1, foot: 1, edge: size * 2.1, rot: s.motion(now).rot, span: Math.max(0.001, soft(seg(u, 0.4, 1.05))), frame: u > 0.4 ? 1 : 0, glint: -9 })
  const map = () => {
    g.save()
    g.translate(X, Y)
    g.scale(k, k)
    g.fillStyle = g.strokeStyle = RED
    g.fill(s.land)
    if (melt < 1) { // the country with a very wide edge, which gets thinner until only the country is left
      g.lineJoin = 'round'
      g.lineWidth = (2 * cover(s, k0) * (1 - melt)) / k
      g.stroke(s.land)
    }
    g.restore()
  }
  const pin = (a) => a > 0 && emblem(s, mix(s.mark, Math.max(R * 0.05, 11), melt) * a)
  const seen = soft(seg(u, 0.26, 0.48))
  if (seen < 1) {
    g.fillStyle = NIGHT
    g.fillRect(0, 0, W, H)
    map()
    pin(1 - soft(seg(u, 0.05, 0.3)))
  }
  if (seen > 0) {
    g.globalAlpha = seen
    photo(mix(0.74, 1, 1 - Math.pow(1 - seg(u, 0.26, 1.08), 4)))
    g.globalAlpha = 1
  }
}

// ---------- words ----------
// The count and "Tunisia" stand where the name of the place will be, "Sousse" where the title is, so the hero only takes over
// On a low screen that is too close to the middle, so the words go below the flag
const wordLine = (s) => { const size = s.name?.size || 32; return Math.min(s.H - size * 0.5, Math.max(s.name?.y || 0, s.hy + s.hr * 0.62 + size * 1.25)) }
function words(s, t) {
  const { g, hx: X } = s, size = s.name?.size || 32, y = wordLine(s)
  const rise = (a, b, draw) => { // comes up from behind a straight edge, and leaves the same way
    const i = snap(seg(t, a, a + 0.45)), o = seg(t, b, b + 0.18)
    if (i <= 0 || o >= 1) return
    g.save()
    g.beginPath()
    g.rect(0, y - size * 1.05, s.W, size * 1.5)
    g.clip()
    g.translate(0, (1 - i) * size * 1.5 - o * o * size * 1.5)
    draw()
    g.restore()
  }
  rise(0.7, TURN - 0.05, () => {
    const text = String(Math.round(100 * seg(t, 0.1, WAIT + 0.05))), cell = size * 0.62
    g.textAlign = 'center'
    g.fillStyle = CREAM
    g.font = `600 ${size}px "El Messiri V"`
    ;[...text].forEach((d, i) => g.fillText(d, X + (i - (text.length - 1) / 2) * cell, y))
    g.font = `600 ${size * 0.6}px "El Messiri V"`
    g.textAlign = 'left'
    g.fillText('%', X + (text.length * cell) / 2 + size * 0.08, y)
  })
  rise(TURN + 0.4, MELT, () => {
    g.fillStyle = '#fff'
    g.font = `600 ${size}px "El Messiri V"`
    const a = g.measureText('Tunisia').width, gap = size * 0.4
    g.font = `600 ${size * 0.9}px "El Messiri V"`
    const b = g.measureText('تونس').width, x = X - (a + gap + b) / 2
    g.textAlign = 'left'
    g.fillText('تونس', x + a + gap, y)
    g.font = `600 ${size}px "El Messiri V"`
    g.fillText('Tunisia', x, y)
  })
  const h = s.title, i = snap(seg(t, MELT + 0.22, MELT + 0.68))
  if (h && i > 0) {
    g.save()
    g.beginPath()
    g.rect(h.x - h.size, h.y - h.size * 1.02, h.w + 2 * h.size, h.size * 1.4)
    g.clip()
    g.fillStyle = '#fff'
    g.textAlign = 'left'
    g.font = `600 ${h.size}px "El Messiri V"`
    g.letterSpacing = `${-0.02 * h.size}px`
    g.fillText('Sousse', h.x, h.y + (1 - i) * h.size * 1.3)
    g.restore()
  }
}
