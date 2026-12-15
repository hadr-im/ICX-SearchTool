// One canvas for the intro, the hero lens and the trail, so nothing ever cuts.
// click > globe > lens > louage > lens > ... > full screen
import { geoOrthographic, geoPath, geoGraticule10 } from 'd3-geo'
import geo from './geo.json'
import { PHOTOS, src } from '../photos.js'
import { HERO, BENEFITS } from '../content.js'
import { drawIcon } from './icons.js'

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t
const seg = (t, a, b) => clamp((t - a) / (b - a))
const io = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), out = (t) => 1 - Math.pow(1 - t, 4), outX = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)), sm = (t) => t * t * (3 - 2 * t)
const GOLD = ['#fff3cf', '#e9c46f', '#a8752a'], gold = (a) => `rgba(240,205,125,${a})`
export const INTRO = 7.4, SOUSSE = [10.64, 35.83]

// Scroll distance, in screens
const HOLD = 0.4, SWAP = 0.8, LEG = 1.7
export const SEGS = (() => { const s = []; let c = 0; const add = (o, len) => { s.push({ ...o, a: c, b: c + len }); c += len }; add({ k: 'hero' }, 0.25); BENEFITS.forEach((_, i) => { add({ k: 'leg', i }, LEG); add({ k: 'hold', i, beat: 0 }, HOLD); add({ k: 'swap', i }, SWAP); add({ k: 'hold', i, beat: 1 }, HOLD) }); add({ k: 'outro' }, 1.3); return Object.assign(s, { total: c }) })()
export const STOPS = SEGS.filter((s) => s.k === 'hold').map((s) => (s.a + s.b) / 2)

export class Stage {
  constructor(cv) { this.cv = cv; this.g = cv.getContext('2d', { alpha: false }); this.low = {}; this.hi = {}; this.soft = {}; this.dpr = Math.min(devicePixelRatio || 1, 2); this.slow = 0; this.mx = this.my = this.tx = this.ty = 0; this.hero = { cur: 0, prev: 0, t0: -9, dir: 1, rot: 0 }; this.dirty = true
    this.proj = geoOrthographic().clipAngle(90); this.grat = geoGraticule10(); this.resize(); const all = [...HERO.map((h) => h.photo), ...BENEFITS.flatMap((b) => b.shots.map((s) => s[0]))]; [...new Set(all)].forEach((k, i) => setTimeout(() => this.load(k), i * 90)); setTimeout(() => HERO.forEach((h) => this.load(h.photo, true)), 900) }
  load(k, big) { const set = big ? this.hi : this.low; if (set[k]) return; const im = (set[k] = new Image()); im.decoding = 'async'; im.src = src(k, big ? Math.min(3840, this.hr * 2.3 * this.dpr * Math.max(1, PHOTOS[k].r)) : 960); im.decode().then(() => { im.ok = true; if (!big) this.makeSoft(k, im); this.dirty = true }).catch(() => setTimeout(() => delete set[k], 4000)) }
  makeSoft(k, im) { let s = im; for (const w of [160, 28, 60, 130, 280]) { const c = document.createElement('canvas'); c.width = w; c.height = Math.max(8, Math.round(w / PHOTOS[k].r)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, c.width, c.height); s = c } this.soft[k] = s }
  resize() { const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return; this.W = w; this.H = h; this.cv.width = Math.round(w * this.dpr); this.cv.height = Math.round(h * this.dpr); this.tall = w / h < 0.85; this.dirty = true
    this.vh = Math.min(h, innerHeight); const v = this.vh, t = this.tall
    this.hx = w / 2; this.hy = t ? v * 0.4 : v * 0.445; this.hr = t ? Math.min(w * 0.43, v * 0.26) : Math.min(v * 0.36, w * 0.23)
    this.at = BENEFITS.map((_, i) => (t ? { x: w / 2, y: v * 0.31, r: Math.min(w * 0.375, v * 0.205) } : i === 0 ? { x: w * 0.685, y: v * 0.5, r: Math.min(v * 0.3, w * 0.175) } : { x: w * (i % 2 ? 0.29 : 0.71), y: v * 0.5, r: Math.min(v * 0.34, w * 0.2) }))
    // the trail, in world pixels: each stop is down and across from the last
    this.nodes = [[0, 0]]; BENEFITS.forEach((_, i) => { const p = this.nodes[i]; this.nodes.push([p[0] + (i % 2 ? -1 : 1) * w * (t ? 0.75 : 0.62), p[1] + v * (t ? 1.35 : 1.25)]) })
    this.legs = BENEFITS.map((_, i) => { const a = this.nodes[i], b = this.nodes[i + 1], dy = b[1] - a[1], pts = []; for (let n = 0; n <= 120; n++) { const u = n / 120, q = 1 - u, c = [3 * q * q * u, 3 * q * u * u, u * u * u]; pts.push([a[0] * (q * q * q + c[0]) + b[0] * (c[1] + c[2]), q * q * q * a[1] + c[0] * (a[1] + dy * 0.75) + c[1] * (b[1] - dy * 0.75) + c[2] * b[1]]) } return pts }) }
  onLeg(i, u) { const p = this.legs[i], f = clamp(u) * (p.length - 1), n = Math.min(p.length - 2, Math.floor(f)), k = f - n; return { x: mix(p[n][0], p[n + 1][0], k), y: mix(p[n][1], p[n + 1][1], k), a: Math.atan2(p[n + 1][1] - p[n][1], p[n + 1][0] - p[n][0]) } }

  // ---------- pieces ----------
  photo(k, x, y, w, h, f, zoom) { const im = this.hi[k]?.ok ? this.hi[k] : this.low[k]?.ok ? this.low[k] : null, r = PHOTOS[k].r, W = Math.max(w, h * r) * zoom, H = W / r, g = this.g; if (!im) { g.fillStyle = '#12304a'; g.fillRect(x, y, w, h); return } g.drawImage(im, x + clamp(w / 2 - f[0] * W, w - W, 0), y + clamp(h / 2 - f[1] * H, h - H, 0), W, H) }
  backdrop(k, alpha = 1, zoom = 1.15) { const s = this.soft[k]; if (!s) return; const r = PHOTOS[k].r, { W, H, g } = this, w = Math.max(W, H * r) * zoom, h = w / r; g.globalAlpha *= alpha; g.drawImage(s, (W - w) * (0.5 + this.mx * 0.15), (H - h) * 0.5, w, h); g.globalAlpha = 1 }
  metal(x, y, r) { const l = this.g.createLinearGradient(x - r, y - r, x + r, y + r); l.addColorStop(0, GOLD[0]); l.addColorStop(0.3, GOLD[1]); l.addColorStop(0.55, GOLD[2]); l.addColorStop(0.8, GOLD[1]); l.addColorStop(1, GOLD[0]); return l }
  ring(x, y, r, rot, o = {}) { const g = this.g, { alpha = 1, grow = 1, gauge = 0 } = o, k = clamp(r / 300, 0.35, 1.15); if (r < 6 || alpha <= 0) return; g.save(); g.globalAlpha = alpha; g.strokeStyle = this.metal(x, y, r)
    g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r + 3 * k, -Math.PI / 2, -Math.PI / 2 + TAU * grow); g.stroke()
    // two heavy arcs that swing with the focus
    g.lineWidth = 6 * k; g.lineCap = 'butt'; for (const s of [0, Math.PI]) { g.beginPath(); g.arc(x, y, r + 13 * k, s - 0.98 * grow + rot * 0.35, s + 0.98 * grow + rot * 0.35); g.stroke() }
    g.lineWidth = 1; for (const s of [0, Math.PI]) { g.beginPath(); g.arc(x, y, r + 21 * k, s - 1.12 * grow + rot * 0.35, s + 1.12 * grow + rot * 0.35); g.stroke() }
    // focus scale
    const n = r < 140 ? 72 : 144, m = Math.round(n * grow); g.beginPath(); for (let i = 0; i < m; i++) { const a = rot + (i / n) * TAU, L = i % 12 === 0 ? 17 : i % 6 === 0 ? 11 : 7, c = Math.cos(a), s = Math.sin(a), q = r + 29 * k; g.moveTo(x + c * q, y + s * q); g.lineTo(x + c * (q + L * k), y + s * (q + L * k)) } g.globalAlpha = alpha * 0.75; g.stroke(); g.globalAlpha = alpha
    if (gauge) { g.lineWidth = 7 * k; g.lineCap = 'round'; g.strokeStyle = '#ffe08a'; g.shadowColor = '#ffc44d'; g.shadowBlur = 18; g.beginPath(); g.arc(x, y, r + 36 * k, -Math.PI / 2, -Math.PI / 2 + TAU * gauge); g.stroke() }
    g.restore() }
  // Nine blades, like the inside of a real lens. open: 0 shut, 1 wide
  blades(x, y, r, open, rot) { if (open >= 1) return; const g = this.g, n = 9, h = Math.max(0.5, r * open * 1.04), v = [], e = []; for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU + (1 - open) * 1.1; v.push([Math.cos(a) * h, Math.sin(a) * h]) }
    for (let i = 0; i < n; i++) { const a = v[(i + n - 1) % n], b = v[i], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, d = b[0] * ux + b[1] * uy, t = -d + Math.sqrt(Math.max(0, d * d - (h * h - r * r * 1.02))); e.push([b[0] + ux * t, b[1] + uy * t]) }
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.translate(x, y)
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, a0 = Math.atan2(e[i][1], e[i][0]), a1 = Math.atan2(e[j][1], e[j][0]); g.beginPath(); g.moveTo(v[i][0], v[i][1]); g.lineTo(e[i][0], e[i][1]); g.arc(0, 0, r * 1.02, a0, a1); g.lineTo(v[j][0], v[j][1]); g.closePath(); const s = 0.5 + 0.5 * Math.cos(a0 + 0.8); g.fillStyle = `rgb(${Math.round(13 + s * 24)},${Math.round(27 + s * 30)},${Math.round(48 + s * 36)})`; g.fill(); g.strokeStyle = gold(0.5); g.lineWidth = 1; g.beginPath(); g.moveTo(v[i][0], v[i][1]); g.lineTo(e[i][0], e[i][1]); g.stroke() }
    g.restore() }
  lens(x, y, r, shot, open, rot, o = {}) { if (r < 4) return; const g = this.g; g.save(); g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 50; g.shadowOffsetY = 18; g.fillStyle = '#0a1a2c'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore()
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); if (open > 0.005) this.photo(shot[0], x - r, y - r, 2 * r, 2 * r, [shot[1] + this.mx * 0.012, shot[2] + this.my * 0.012], shot[3] * (o.zoom || 1))
    const v = g.createRadialGradient(x, y, r * 0.72, x, y, r); v.addColorStop(0, 'rgba(5,14,26,0)'); v.addColorStop(1, 'rgba(5,14,26,.5)'); g.fillStyle = v; g.fillRect(x - r, y - r, 2 * r, 2 * r); if (o.caption) { const c = g.createLinearGradient(0, y + r * 0.1, 0, y + r); c.addColorStop(0, 'rgba(5,14,26,0)'); c.addColorStop(1, `rgba(5,14,26,${0.88 * o.caption})`); g.fillStyle = c; g.fillRect(x - r, y, 2 * r, r) } g.restore()
    this.blades(x, y, r, open, rot * 0.5); this.ring(x, y, r, rot, o) }
  vignette(a = 0.6) { const { g, W, H } = this, v = g.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.25, W / 2, H / 2, Math.hypot(W, H) * 0.56); v.addColorStop(0, 'rgba(4,12,24,0)'); v.addColorStop(1, `rgba(4,12,24,${a})`); g.fillStyle = v; g.fillRect(0, 0, W, H) }
  plane(x, y, a, s) { const g = this.g; g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = '#fff8e2'; g.strokeStyle = '#8a5d1c'; g.lineWidth = 0.8; g.lineJoin = 'round'; g.beginPath(); for (const [i, p] of [[17, 0], [13, -2.4], [4, -2.6], [-5, -15], [-9, -15], [-4, -2.5], [-11, -2], [-14.5, -6.5], [-17, -6.5], [-15, 0], [-17, 6.5], [-14.5, 6.5], [-11, 2], [-4, 2.5], [-9, 15], [-5, 15], [4, 2.6], [13, 2.4]].entries()) g[i ? 'lineTo' : 'moveTo'](p[0], p[1]); g.closePath(); g.fill(); g.stroke(); g.restore() }
  // A louage from above: white, red stripe, sign on the roof
  louage(x, y, a, s, night) { if (s <= 0.01) return; const g = this.g, rr = (X, Y, w, h, r) => { g.beginPath(); g.roundRect(X, Y, w, h, r); g.fill() }; g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s)
    if (night > 0.01) { const l = g.createRadialGradient(30, 0, 2, 60, 0, 120); l.addColorStop(0, `rgba(255,230,160,${0.55 * night})`); l.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(26, -8); g.lineTo(165, -52); g.lineTo(165, 52); g.lineTo(26, 8); g.fill() }
    g.fillStyle = 'rgba(0,0,0,.28)'; rr(-27, -11, 58, 29, 9); g.fillStyle = '#20252c'; for (const wx of [-19, 11]) { rr(wx, -15.5, 11, 4, 2); rr(wx, 11.5, 11, 4, 2) } g.fillStyle = '#fbfaf5'; rr(-29, -14, 58, 28, 8); g.fillStyle = '#d02231'; g.fillRect(-25, -13.6, 47, 3.2); g.fillRect(-25, 10.4, 47, 3.2); g.fillStyle = '#20384e'; g.beginPath(); g.moveTo(13, -9.5); g.quadraticCurveTo(23, -8, 23, 0); g.quadraticCurveTo(23, 8, 13, 9.5); g.quadraticCurveTo(15.5, 0, 13, -9.5); g.fill(); rr(-26, -8.5, 3.6, 17, 1.6); g.fillStyle = '#e9eaea'; rr(-19, -8.5, 29, 17, 4); g.fillStyle = '#f2c14e'; rr(-4, -5.5, 5, 11, 1.8); g.fillStyle = '#ffe9a8'; rr(26, -11, 3, 4.4, 1.4); rr(26, 6.6, 3, 4.4, 1.4); g.restore() }

  // ---------- intro ----------
  intro(t) { const { g, W, H, hx: X, hy: Y } = this, G = Math.min(W * 0.27, this.vh * 0.17, 150); g.fillStyle = '#06111f'; g.fillRect(0, 0, W, H); const gl = g.createRadialGradient(X, Y, 0, X, Y, G * 4.5); gl.addColorStop(0, '#12355a'); gl.addColorStop(1, 'rgba(6,17,31,0)'); g.globalAlpha = seg(t, 0.2, 1.6); g.fillStyle = gl; g.fillRect(0, 0, W, H); g.globalAlpha = 1
    const photoIn = seg(t, 6.15, 7.2); if (photoIn > 0) { this.backdrop(HERO[0].photo, sm(photoIn)); g.globalAlpha = photoIn; this.heroShade(); g.globalAlpha = 1 }
    const grow = io(seg(t, 5.95, INTRO)), R = mix(mix(20, G, out(seg(t, 1.05, 1.9))), this.hr, grow), press = seg(t, 0.95, 1.05) * (1 - seg(t, 1.05, 1.2))
    for (const d of [0, 0.16]) { const u = seg(t, 1.02 + d, 1.95 + d); if (u > 0 && u < 1) { g.strokeStyle = gold(0.8 * (1 - u)); g.lineWidth = 2 * (1 - u) + 0.4; g.beginPath(); g.arc(X, Y, 20 + out(u) * G * 2.1, 0, TAU); g.stroke() } }
    const turn = io(seg(t, 1.1, 3.9)), zoom = io(seg(t, 3.55, 4.85)), lon = mix(165, SOUSSE[0] - 1.2, turn), lat = mix(8, mix(26, 34, zoom), turn), K = R * Math.pow(11, zoom), P = this.proj.rotate([-lon, -lat]).scale(K).translate([X, Y]), path = geoPath(P, g)
    const orb = mix(-2.6, 4.05, io(seg(t, 1.45, 3.75))), tilt = -0.42, pos = (a) => { const ex = Math.cos(a) * R * 1.42, ey = Math.sin(a) * R * 0.46; return [X + ex * Math.cos(tilt) - ey * Math.sin(tilt), Y + ex * Math.sin(tilt) + ey * Math.cos(tilt), Math.sin(a)] }
    const pin = P(SOUSSE) || [X, Y], land = io(seg(t, 3.75, 4.85)), orbitOn = seg(t, 1.5, 1.8) * (1 - seg(t, 3.7, 4.3))
    const trail = (front) => { if (orbitOn <= 0) return; for (let i = 0; i < 44; i++) { const a = orb - i * 0.042, p = pos(a), q = pos(a - 0.042); if (p[2] > 0 !== front) continue; g.strokeStyle = gold(orbitOn * (1 - i / 44) * 0.9); g.lineWidth = 2.4 * (1 - i / 44) + 0.3; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke() } }
    const fly = () => { const a = pos(orb), b = pos(orb + 0.03); let x = a[0], y = a[1], an = Math.atan2(b[1] - a[1], b[0] - a[0]), s = mix(0.62, 1.05, (a[2] + 1) / 2) * seg(t, 1.5, 1.8); if (land > 0) { const c = [X - R * 1.2, Y - R * 1.5], q = 1 - land, nx = q * q * x + 2 * q * land * c[0] + land * land * pin[0], ny = q * q * y + 2 * q * land * c[1] + land * land * pin[1], dx = 2 * q * (c[0] - x) + 2 * land * (pin[0] - c[0]), dy = 2 * q * (c[1] - y) + 2 * land * (pin[1] - c[1]); x = nx; y = ny; an = Math.atan2(dy, dx); s *= 1 - land * 0.55 } if (t < 4.9) this.plane(x, y, an, s * (1 - seg(t, 4.75, 4.9))) ; return a[2] }
    const front = pos(orb)[2] > 0 || land > 0; trail(false); if (!front) fly()
    const body = seg(t, 1.05, 1.35)
    if (body > 0 && t < 6.35) { g.save(); g.globalAlpha = body; g.beginPath(); g.arc(X, Y, R, 0, TAU); g.clip(); const oc = g.createRadialGradient(X - R * 0.35, Y - R * 0.4, R * 0.1, X, Y, R * 1.05); oc.addColorStop(0, '#1f5f97'); oc.addColorStop(1, '#0a2543'); g.fillStyle = oc; g.fillRect(X - R, Y - R, 2 * R, 2 * R)
      g.strokeStyle = gold(0.16 * (1 - zoom)); g.lineWidth = 0.7; g.beginPath(); path(this.grat); g.stroke()
      if (zoom < 0.75) { g.globalAlpha = body * (1 - seg(zoom, 0.45, 0.75)); g.fillStyle = '#c79a4a'; g.strokeStyle = '#f5dda0'; g.lineWidth = 0.6; g.beginPath(); path(geo.land); g.fill(); g.stroke(); g.globalAlpha = body }
      if (zoom > 0.3) { g.globalAlpha = seg(zoom, 0.3, 0.6); g.fillStyle = '#4d4a44'; g.strokeStyle = 'rgba(245,221,160,.3)'; g.beginPath(); path(geo.near); g.fill(); g.stroke(); g.fillStyle = '#e3b55c'; g.strokeStyle = '#fff3cf'; g.lineWidth = 1.4; g.beginPath(); path(geo.tunisia); g.fill(); g.stroke(); g.globalAlpha = 1 }
      const sh = g.createRadialGradient(X - R * 0.3, Y - R * 0.35, R * 0.5, X, Y, R); sh.addColorStop(0, 'rgba(3,10,20,0)'); sh.addColorStop(1, 'rgba(3,10,20,.62)'); g.fillStyle = sh; g.fillRect(X - R, Y - R, 2 * R, 2 * R)
      if (t > 4.8) { const u = seg(t, 4.8, 5.15), r = 6 * out(u); for (const d of [0, 0.35]) { const w = seg(t, 4.85 + d, 5.6 + d); if (w > 0 && w < 1) { g.strokeStyle = `rgba(207,31,60,${1 - w})`; g.lineWidth = 2; g.beginPath(); g.arc(pin[0], pin[1], 6 + w * 34, 0, TAU); g.stroke() } } g.fillStyle = '#cf1f3c'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(pin[0], pin[1], r, 0, TAU); g.fill(); g.stroke() }
      g.restore() }
    if (t < 1.15) { g.globalAlpha = seg(t, 0, 0.35) * (1 - seg(t, 1.05, 1.15)); g.fillStyle = this.metal(X, Y, 20); g.beginPath(); g.arc(X, Y, 20 * (1 - press * 0.22) * (0.94 + 0.06 * Math.sin(t * 7)), 0, TAU); g.fill(); g.globalAlpha = 1 }
    trail(true); if (front) fly()
    // Sousse draws itself around the rim
    const names = ['boat', 'dome', 'ribat', 'palm', 'door'], gone = seg(t, 5.9, 6.3); names.forEach((n, i) => { const k = i - 2, a = -Math.PI / 2 + k * 0.56, d = 4.7 + Math.abs(k) * 0.13, rr = R + 16 - gone * 20, u = seg(t, d, d + 0.95); g.globalAlpha = 1 - gone; drawIcon(g, n, X + Math.cos(a) * rr, Y + Math.sin(a) * rr, G * (n === 'ribat' ? 0.66 : 0.5), a + Math.PI / 2, u, '#f3d693', 1.7); g.globalAlpha = 1 })
    const shut = 1 - io(seg(t, 5.85, 6.2)), open = io(seg(t, 6.3, INTRO)), h = HERO[0]
    if (t >= 6.2) this.lens(X, Y, R, [h.photo, ...h.f, h.z], open, (1 - open) * 1.6, { zoom: mix(1.25, 1, open), alpha: 1, caption: open }); else { if (t > 5.85) this.blades(X, Y, R, shut, 0.8); if (t > 1.5) this.ring(X, Y, R, 1.6 - 1.2 * seg(t, 1.5, 4), { grow: out(seg(t, 1.5, 2.3)), alpha: seg(t, 1.5, 1.8) }) }
    const la = seg(t, 4.95, 5.35) * (1 - seg(t, 5.75, 6)); if (la > 0) { g.globalAlpha = la; g.fillStyle = '#fff6dc'; g.textAlign = 'center'; g.font = `600 ${Math.round(G * 0.27)}px "El Messiri V"`; g.fillText('Sousse, Tunisia', X, Y + R + G * 0.52 + (1 - out(la)) * 10); g.globalAlpha = 1 }
    if (t < 1.5) { const u = io(seg(t, 0.15, 0.9)), x = mix(X + 210, X + 7, u), y = mix(Y + 170, Y + 7, u), s = (1 - press * 0.16) * 1.25; g.globalAlpha = seg(t, 0.1, 0.35) * (1 - seg(t, 1.15, 1.45)); g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#fff'; g.strokeStyle = '#06111f'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 19); g.lineTo(4.6, 14.8); g.lineTo(7.8, 22); g.lineTo(11, 20.6); g.lineTo(7.9, 13.6); g.lineTo(14, 13.2); g.closePath(); g.fill(); g.stroke(); g.restore(); g.globalAlpha = 1 } }
  heroShade() { const { g, W, H } = this; g.fillStyle = 'rgba(6,24,48,.3)'; g.fillRect(0, 0, W, H); const a = g.globalAlpha; this.vignette(0.8); g.globalAlpha = a }

  // ---------- hero ----------
  go(i, now) { const h = this.hero, n = HERO.length; i = (i + n) % n; if (i === h.cur) return false; if (now - h.t0 < 0.45) return false; h.dir = i > h.cur || (h.cur === n - 1 && i === 0) ? 1 : -1; h.prev = h.cur; h.cur = i; h.t0 = now; h.rot0 = h.rot; return true }
  heroLens(now) { const h = this.hero, u = seg(now, h.t0, h.t0 + 1.15), busy = u < 1, open = !busy ? 1 : u < 0.36 ? 1 - io(u / 0.36) : io((u - 0.36) / 0.64), s = HERO[u < 0.36 ? h.prev : h.cur]; h.rot = busy ? (h.rot0 || 0) + h.dir * 1.15 * io(u) : h.rot; const age = now - h.t0; return { shot: [s.photo, ...s.f, s.z], open, rot: h.rot + this.mx * 0.12, zoom: 1.0 + 0.16 * (1 - outX(seg(age, 0.4, 2.4))) + 0.035 * Math.min(1, age / 9), busy, u } }
  drawHero(now) { const { g } = this, h = this.hero, L = this.heroLens(now); this.backdrop(HERO[h.prev].photo); this.backdrop(HERO[h.cur].photo, L.busy ? sm(seg(L.u, 0.2, 0.75)) : 1); this.heroShade(); this.lens(this.hx, this.hy, this.hr, L.shot, L.open, L.rot, { zoom: L.zoom, caption: 1 }) }

  // ---------- trail ----------
  ground(i, j, m) { const { g, W, H } = this, put = (n, a) => { if (a <= 0) return; g.globalAlpha = a; if (n < 0) { g.fillStyle = '#071a30'; g.fillRect(0, 0, W, H); this.g.globalAlpha = a; this.backdrop(HERO[this.hero.cur].photo); g.globalAlpha = a; this.heroShade(); g.globalAlpha = 1; return } const b = BENEFITS[n]; g.fillStyle = `rgb(${b.tint})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = a * 0.85; this.backdrop(b.shots[0][0]); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 }; put(i, 1); if (m > 0) put(j, sm(m)); this.vignette(0.5) }
  road(cam, from, u, alpha) { const { g } = this, L = (i) => this.legs[i]; g.save(); g.translate(cam.ax, cam.ay); g.scale(cam.s, cam.s); g.translate(-cam.x, -cam.y); g.lineCap = 'round'; g.lineJoin = 'round'
    for (let i = Math.max(0, from - 1); i <= Math.min(this.legs.length - 1, from + 1); i++) { const p = L(i), done = i < from ? 1 : i > from ? 0 : u, n = Math.round(done * (p.length - 1)), line = (a, b) => { g.beginPath(); for (let k = a; k <= b; k++) g[k === a ? 'moveTo' : 'lineTo'](p[k][0], p[k][1]); g.stroke() }
      g.globalAlpha = alpha; g.strokeStyle = 'rgba(4,14,26,.3)'; g.lineWidth = 34; line(0, p.length - 1); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.setLineDash([12, 16]); line(0, p.length - 1); g.setLineDash([])
      if (n > 0) { g.strokeStyle = gold(0.22); g.lineWidth = 12; line(0, n); g.strokeStyle = '#f0cd7d'; g.lineWidth = 3; line(0, n) }
      const b = BENEFITS[i]; [0.4, 0.66].forEach((at, k) => { const q = this.onLeg(i, at), side = k ? -1 : 1, up = { x: q.x + side * Math.sin(q.a) * (this.tall ? 130 : 265), y: q.y - side * Math.cos(q.a) * (this.tall ? 130 : 265) + (this.tall ? 60 : 110) }; g.globalAlpha = alpha; drawIcon(g, b.icons[k], up.x, up.y, this.tall ? 130 : 225, 0, seg(done, at - 0.3, at + 0.02), '#f6dc9c', 2.2) }) }
    g.restore() }
  camera(i, u) { // i: leg index, u: 0 at the stop before, 1 at the stop after
    const a = i === 0 ? { x: this.hx, y: this.hy } : this.at[i - 1], b = this.at[i], e = io(seg(u, 0.15, 0.85)), p = this.onLeg(i, e), m = Math.sin(Math.PI * e), mid = { x: this.W / 2, y: this.vh * 0.5 }; return { x: p.x, y: p.y, a: p.a, e, s: 1 - 0.2 * m, ax: mix(mix(a.x, b.x, e), mid.x, m * 0.7), ay: mix(mix(a.y, b.y, e), mid.y, m * 0.7) } }
  cities(i, show) { const b = BENEFITS[i]; if (!b.list || this.tall || show <= 0) return; const { g } = this, n = this.at[i], k = clamp(n.r / 300, 0.35, 1.15); g.save(); g.font = '520 15px "Alexandria V"'; b.list.forEach(([c, t, deg], j) => { const u = out(seg(show, j * 0.13, j * 0.13 + 0.6)); if (u <= 0) return; const a = ((deg - 90) * Math.PI) / 180, r0 = n.r + 30 * k, r1 = r0 + 44 * u, c0 = Math.cos(a), s0 = Math.sin(a), x = n.x + c0 * r1, y = n.y + s0 * r1; g.globalAlpha = u; g.strokeStyle = '#ffe9b5'; g.lineWidth = 2; g.beginPath(); g.moveTo(n.x + c0 * r0, n.y + s0 * r0); g.lineTo(x, y); g.stroke(); g.fillStyle = '#ffe9b5'; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); const side = Math.abs(c0) < 0.4 ? 1 : Math.sign(c0); g.textAlign = side > 0 ? 'left' : 'right'; g.fillStyle = '#fff'; g.font = '600 19px "El Messiri V"'; g.fillText(c, x + side * 12, y + 1); g.fillStyle = '#ffe9b5'; g.font = '420 14px "Alexandria V"'; g.fillText(t, x + side * 12, y + 20) }); g.restore() }

  // ---------- frame ----------
  // t: seconds since the page opened the intro (or null), p: position on the trail in screens
  render(now, t, p) { this.mx += (this.tx - this.mx) * 0.07; this.my += (this.ty - this.my) * 0.07; const { g } = this; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.globalAlpha = 1
    if (t !== null && t < INTRO) return this.intro(t)
    const S = SEGS.find((s) => p <= s.b) || SEGS[SEGS.length - 1], u = clamp((p - S.a) / (S.b - S.a)); this.S = S; this.u = u
    if (S.k === 'hero') return this.drawHero(now)
    for (const b of [BENEFITS[(S.i ?? 5)], BENEFITS[(S.i ?? 4) + 1]]) b?.shots.forEach((s) => this.load(s[0], true))
    if (S.k === 'leg') { const i = S.i, c = this.camera(i, u); this.ground(i - 1, i, seg(u, 0.3, 0.72)); this.road(c, i, c.e, seg(u, 0, 0.2) * (1 - seg(u, 0.84, 1)) * 0.75 + 0.25 * (this.tall ? 0.4 : 1))
      const spot = (n) => { const w = this.nodes[n]; return [c.ax + (w[0] - c.x) * c.s, c.ay + (w[1] - c.y) * c.s] }, A = spot(i), B = spot(i + 1), a = i === 0 ? { r: this.hr } : this.at[i - 1], b = this.at[i]
      const H = i === 0 ? this.heroLens(now) : null, shotA = H ? H.shot : BENEFITS[i - 1].shots[1], openA = 1 - io(seg(u, 0, 0.14)), rA = mix(a.r, 9, io(seg(u, 0.1, 0.25))), dot = (x, y, al) => { g.globalAlpha = al; g.fillStyle = this.metal(x, y, 10); g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); g.strokeStyle = gold(0.6); g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 17, 0, TAU); g.stroke(); g.globalAlpha = 1 }
      if (u < 0.25) this.lens(A[0], A[1], rA, shotA, openA, (H ? H.rot : 0) - 2.4 * io(seg(u, 0, 0.25)), { zoom: 1 + 0.2 * seg(u, 0, 0.14), caption: i === 0 ? 1 - seg(u, 0, 0.1) : 0 }); else dot(A[0], A[1], 1)
      const gB = outX(seg(u, 0.78, 0.96)), openB = io(seg(u, 0.84, 1)); if (u <= 0.78) dot(B[0], B[1], seg(u, 0.4, 0.5))
      const ret = io(seg(u, 0.16, 0.34)) * (1 - io(seg(u, 0.7, 0.84))); if (ret > 0) { const rr = (this.tall ? 74 : 118) * mix(0.6, 1, ret); g.save(); g.translate(c.ax, c.ay); g.globalAlpha = ret; g.strokeStyle = gold(0.9); g.lineWidth = 2; const sp = c.a + c.e * 3.2; for (const q of [0, Math.PI]) { g.beginPath(); g.arc(0, 0, rr, sp + q - 0.62, sp + q + 0.62); g.stroke() } g.lineWidth = 1; g.beginPath(); for (let k = 0; k < 60; k++) { const a = -c.e * 5 + (k / 60) * TAU, l = k % 5 ? 5 : 11; g.moveTo(Math.cos(a) * (rr + 9), Math.sin(a) * (rr + 9)); g.lineTo(Math.cos(a) * (rr + 9 + l), Math.sin(a) * (rr + 9 + l)) } g.globalAlpha = ret * 0.55; g.stroke(); g.restore() }
      this.louage(c.ax, c.ay, c.a, (this.tall ? 1.15 : 1.75) * out(seg(u, 0.18, 0.28)) * (1 - io(seg(u, 0.8, 0.88))), i === 5 ? seg(u, 0.4, 0.7) : 0)
      if (u > 0.78) this.lens(B[0], B[1], mix(9, b.r, gB), BENEFITS[i].shots[0], openB, 2.4 * (1 - io(seg(u, 0.78, 1))), { zoom: 1 + 0.25 * (1 - openB), gauge: (BENEFITS[i].gauge || 0) * io(seg(u, 0.9, 1)) * 0.3 }); return }
    if (S.k === 'hold' || S.k === 'swap') { const i = S.i, n = this.at[i], b = BENEFITS[i], w = S.k === 'swap' ? u : S.beat, open = S.k === 'swap' ? (u < 0.5 ? 1 - io(seg(u, 0.12, 0.45)) : io(seg(u, 0.5, 0.88))) : 1, cam = { x: this.nodes[i + 1][0], y: this.nodes[i + 1][1], s: 1, ax: n.x, ay: n.y }; this.ground(i, i, 0); this.road(cam, Math.min(i, 5), 1, 0.25 * (this.tall ? 0.4 : 1)); const slow = S.k === 'hold' ? (S.beat ? 1 : 0) + u * 0.4 : 0
      this.lens(n.x, n.y, n.r, b.shots[w < 0.5 ? 0 : 1], open, -1.3 * io(w) , { zoom: 1 + 0.2 * (1 - open), gauge: (b.gauge || 0) * mix(0.3, 1, io(seg(w, 0.4, 0.95))) }); this.cities(i, S.k === 'swap' ? seg(u, 0.55, 1) : S.beat); return }
    // outro: the last lens opens until it is the whole screen
    const n = this.at[5], e = io(seg(u, 0.3, 0.95)), far = Math.hypot(this.W, this.H) * 0.62, x = mix(n.x, this.W / 2, e), y = mix(n.y, this.H / 2, e), r = mix(n.r, far, e); this.ground(5, 5, 0)
    if (u < 0.22) this.lens(n.x, n.y, n.r, BENEFITS[5].shots[1], 1 - io(seg(u, 0.02, 0.2)), -1.3 - io(seg(u, 0, 0.2))); else { const o = io(seg(u, 0.24, 0.55)); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); this.load('roofs', true); this.photo('roofs', 0, 0, this.W, this.H, [0.5, 0.5], 1); g.restore(); this.blades(x, y, r, o, 1); this.ring(x, y, r, -2.3 + e * 1.2, { alpha: 1 - seg(u, 0.75, 0.95) }) } }
  // Give up resolution before giving up frames
  pace(ms) { this.slow = clamp(this.slow + (ms > 21 ? 1 : -0.4), 0, 40); if (this.slow > 28 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.25); this.slow = 0; this.resize() } }
}
