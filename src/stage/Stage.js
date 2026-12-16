// One canvas for the intro, the hero lens and the trail, so nothing ever cuts.
// globe > lens > louage > lens > ... > full screen
import { PHOTOS, src } from '../photos.js'
import { HERO, BENEFITS } from '../content.js'
import { drawIcon } from './icons.js'
import { Lens } from './lens.js'
import { intro, INTRO, WAIT, OPEN, TEXT } from './intro.js'

const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t
const seg = (t, a, b) => clamp((t - a) / (b - a))
const io = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), out = (t) => 1 - Math.pow(1 - t, 4), outX = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)), sm = (t) => t * t * (3 - 2 * t)
const GOLD = ['#fff3cf', '#e9c46f', '#a8752a'], gold = (a) => `rgba(240,205,125,${a})`
export { INTRO, WAIT, OPEN, TEXT }

const CHANGE = 1.1 // seconds to fade to the next place

// Scroll distance, in screens
const HOLD = 0.4, SWAP = 0.8, LEG = 1.7
export const SEGS = (() => { const s = []; let c = 0; const add = (o, len) => { s.push({ ...o, a: c, b: c + len }); c += len }; add({ k: 'hero' }, 0.25); BENEFITS.forEach((_, i) => { add({ k: 'leg', i }, LEG); add({ k: 'hold', i, beat: 0 }, HOLD); add({ k: 'swap', i }, SWAP); add({ k: 'hold', i, beat: 1 }, HOLD) }); add({ k: 'outro' }, 1.3); return Object.assign(s, { total: c }) })()
export const STOPS = SEGS.filter((s) => s.k === 'hold').map((s) => (s.a + s.b) / 2)

// Opens a photo away from the animation: from the file the browser does it in the background, from an <img> everything stops meanwhile
const unpack = (im, size) => fetch(im.src, { cache: 'force-cache' }).then((r) => r.blob()).then((file) => createImageBitmap(file, size)).catch(() => createImageBitmap(im, size))

export class Stage {
  constructor(cv, quiet) { this.cv = cv; this.g = cv.getContext('2d', { alpha: false }); this.low = {}; this.hi = {}; this.soft = {}; this.dpr = Math.min(devicePixelRatio || 1, 2); this.slow = 0; this.mx = this.my = this.tx = this.ty = 0; this.hero = { cur: 0, prev: 0, t0: -9, dir: 1, len: 0, want: null }; this.dirty = true
    try { this.lens = new Lens(quiet) } catch { this.lens = null } this.resize(); this.free = new Promise((r) => { this.release = r }); const first = HERO[0].photo; this.load(first); this.load(first, true); if (!quiet) this.rest() }
  // Every other photo waits for the end of the intro, then they come one at a time, so nothing disturbs the film
  async rest() { if (this.rested) return; this.rested = true; this.release(); const pause = () => new Promise((r) => setTimeout(r, 60)), low = [...new Set([...HERO.map((h) => h.photo), ...BENEFITS.flatMap((b) => b.shots.map((s) => s[0]))])]; for (const k of low) { await this.load(k); await pause() } for (const h of HERO) { await this.load(h.photo, true); await pause() } }
  load(k, big) { const set = big ? this.hi : this.low; if (set[k]) return; const hero = HERO.some((h) => h.photo === k), im = (set[k] = new Image()); im.decoding = 'async'; im.src = src(k, big ? hero ? Math.min(this.tall ? 1920 : 3840, Math.max(this.W, this.H * PHOTOS[k].r) * this.dpr) : Math.min(1920, this.hr * 2.3 * this.dpr * Math.max(1, PHOTOS[k].r)) : 960)
    const most = Math.min(2560, Math.round(Math.max(this.W, this.H * PHOTOS[k].r) * this.dpr * 1.1))
    return (this.lens ? new Promise((yes, no) => { im.onload = yes; im.onerror = no }) : im.decode()).then(async () => { im.bits = this.lens ? await unpack(im, im.naturalWidth > most ? { resizeWidth: most, resizeHeight: Math.round(most / (im.naturalWidth / im.naturalHeight)), resizeQuality: 'high' } : {}) : null; if (this.playing) await this.free; im.ok = true; if (im.bits && (big || !this.hi[k]?.ok)) this.lens.photo(k, im.bits); if (!big) this.makeSoft(k, im.bits || im); this.dirty = true }).catch(() => setTimeout(() => delete set[k], 4000)) }
  makeSoft(k, im) { let s = im; for (const w of [400, 140, 56, 110, 220, 440]) { const c = document.createElement('canvas'); c.width = w; c.height = Math.max(8, Math.round(w / PHOTOS[k].r)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, c.width, c.height); s = c } this.soft[k] = s }
  resize() { const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return; this.W = w; this.H = h; this.cv.width = Math.round(w * this.dpr); this.cv.height = Math.round(h * this.dpr); this.tall = w / h < 0.85; this.dirty = true
    this.vh = Math.min(h, innerHeight); const v = this.vh, t = this.tall
    this.hx = w / 2; this.hy = t ? v * 0.5 - 70 : v * 0.475; this.hr = t ? Math.min(w * 0.478, v * 0.28) : Math.min(v * 0.5, w * 0.3)
    this.at = BENEFITS.map((_, i) => (t ? { x: w / 2, y: v * 0.31, r: Math.min(w * 0.375, v * 0.205) } : i === 0 ? { x: w * 0.685, y: v * 0.5, r: Math.min(v * 0.3, w * 0.175) } : { x: w * (i % 2 ? 0.29 : 0.71), y: v * 0.5, r: Math.min(v * 0.34, w * 0.2) }))
    // the trail, in world pixels: each stop is down and across from the last
    this.nodes = [[0, 0]]; BENEFITS.forEach((_, i) => { const p = this.nodes[i]; this.nodes.push([p[0] + (i % 2 ? -1 : 1) * w * (t ? 0.75 : 0.62), p[1] + v * (t ? 1.35 : 1.25)]) })
    this.legs = BENEFITS.map((_, i) => { const a = this.nodes[i], b = this.nodes[i + 1], dy = b[1] - a[1], pts = []; for (let n = 0; n <= 120; n++) { const u = n / 120, q = 1 - u, c = [3 * q * q * u, 3 * q * u * u, u * u * u]; pts.push([a[0] * (q * q * q + c[0]) + b[0] * (c[1] + c[2]), q * q * q * a[1] + c[0] * (a[1] + dy * 0.75) + c[1] * (b[1] - dy * 0.75) + c[2] * b[1]]) } return pts }) }
  onLeg(i, u) { const p = this.legs[i], f = clamp(u) * (p.length - 1), n = Math.min(p.length - 2, Math.floor(f)), k = f - n; return { x: mix(p[n][0], p[n + 1][0], k), y: mix(p[n][1], p[n + 1][1], k), a: Math.atan2(p[n + 1][1] - p[n][1], p[n + 1][0] - p[n][0]) } }

  // ---------- pieces ----------
  photo(k, x, y, w, h, f, zoom) { const im = this.hi[k]?.ok ? this.hi[k] : this.low[k]?.ok ? this.low[k] : null, r = PHOTOS[k].r, W = Math.max(w, h * r) * zoom, H = W / r, g = this.g; if (!im) { g.fillStyle = '#12304a'; g.fillRect(x, y, w, h); return } g.drawImage(im, x + clamp(w / 2 - f[0] * W, w - W, 0), y + clamp(h / 2 - f[1] * H, h - H, 0), W, H) }
  backdrop(k, alpha = 1, zoom = 1.15) { const s = this.soft[k]; if (!s) return; const r = PHOTOS[k].r, { W, H, g } = this, w = Math.max(W, H * r) * zoom, h = w / r; g.globalAlpha *= alpha; g.drawImage(s, (W - w) * (0.5 + this.mx * 0.15), (H - h) * 0.5, w, h); g.globalAlpha = 1 }
  metal(x, y, r) { const l = this.g.createLinearGradient(x - r, y - r, x + r, y + r); l.addColorStop(0, GOLD[0]); l.addColorStop(0.3, GOLD[1]); l.addColorStop(0.55, GOLD[2]); l.addColorStop(0.8, GOLD[1]); l.addColorStop(1, GOLD[0]); return l }
  vignette(a = 0.6) { const { g, W, H } = this, v = g.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.25, W / 2, H / 2, Math.hypot(W, H) * 0.56); v.addColorStop(0, 'rgba(4,12,24,0)'); v.addColorStop(1, `rgba(4,12,24,${a})`); g.fillStyle = v; g.fillRect(0, 0, W, H) }
  // A louage from above: white, red stripe, sign on the roof
  louage(x, y, a, s, night) { if (s <= 0.01) return; const g = this.g, rr = (X, Y, w, h, r) => { g.beginPath(); g.roundRect(X, Y, w, h, r); g.fill() }; g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s)
    if (night > 0.01) { const l = g.createRadialGradient(30, 0, 2, 60, 0, 120); l.addColorStop(0, `rgba(255,230,160,${0.55 * night})`); l.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = l; g.beginPath(); g.moveTo(26, -8); g.lineTo(165, -52); g.lineTo(165, 52); g.lineTo(26, 8); g.fill() }
    g.fillStyle = 'rgba(0,0,0,.28)'; rr(-27, -11, 58, 29, 9); g.fillStyle = '#20252c'; for (const wx of [-19, 11]) { rr(wx, -15.5, 11, 4, 2); rr(wx, 11.5, 11, 4, 2) } g.fillStyle = '#fbfaf5'; rr(-29, -14, 58, 28, 8); g.fillStyle = '#d02231'; g.fillRect(-25, -13.6, 47, 3.2); g.fillRect(-25, 10.4, 47, 3.2); g.fillStyle = '#20384e'; g.beginPath(); g.moveTo(13, -9.5); g.quadraticCurveTo(23, -8, 23, 0); g.quadraticCurveTo(23, 8, 13, 9.5); g.quadraticCurveTo(15.5, 0, 13, -9.5); g.fill(); rr(-26, -8.5, 3.6, 17, 1.6); g.fillStyle = '#e9eaea'; rr(-19, -8.5, 29, 17, 4); g.fillStyle = '#f2c14e'; rr(-4, -5.5, 5, 11, 1.8); g.fillStyle = '#ffe9a8'; rr(26, -11, 3, 4.4, 1.4); rr(26, 6.6, 3, 4.4, 1.4); g.restore() }

  heroShade() { const { g, W, H } = this, a = g.globalAlpha; g.fillStyle = 'rgba(2,11,21,.5)'; g.fillRect(0, 0, W, H); this.vignette(0.85); g.globalAlpha = a }
  sharp(k) { return this.hi[k]?.ok ? this.hi[k] : this.low[k]?.ok ? this.low[k] : null }
  heroShot(i, z) { const h = HERO[i], v = (this.tall && h.tall) || h; return Object.assign([h.photo, ...v.f, v.z * z], { pin: 'hero', sky: v.sky || 0 }) }
  // Where a photo lies when it fills the screen. In the hero, its focus point sits in the centre of the lens.
  // On a phone it stops where the dark floor begins, so the subject is not cropped too tightly.
  cover(shot) { const { W } = this, page = shot.pin === 'page', H = this.tall && !page ? this.hy + this.hr * 1.3 : this.H, r = PHOTOS[shot[0]].r, w = Math.max(W, H * r) * shot[3], h = w / r; return page ? [(W - w) * shot[1], (H - h) * shot[2], w, h] : [clamp(this.hx - shot[1] * w - this.mx * 14, W - w, 0), clamp(this.hy - shot[2] * h - this.my * 10, H - h, (shot.sky || 0) * h), w, h] }
  // Where a photo lies when it fills a circle
  fit(shot, x, y, r) { const q = PHOTOS[shot[0]].r, w = Math.max(2 * r, 2 * r * q) * shot[3], h = w / q; return [x - r + clamp(r - (shot[1] + this.mx * 0.012) * w, 2 * r - w, 0), y - r + clamp(r - (shot[2] + this.my * 0.012) * h, 2 * r - h, 0), w, h] }
  // A, B: shots. o: see Lens.draw. Without `at` the photos fill the screen, as in the hero.
  drawLens(A, B, o) { const { g, W, H, lens } = this, v = { x: this.hx, y: this.hy, r: this.hr, r0: this.hr, floor: this.tall ? this.hy + this.hr * 1.22 : this.vh - 30, ...o }, rect = (s) => (s.pin ? this.cover(s) : this.fit(s, v.x, v.y, v.r)), pic = (s) => { if (s.image) return s; const im = this.sharp(s[0]); return im && { key: s[0], image: im.bits, rect: rect(s) } }
    if (v.r < 1) return; const a = A && pic(A), b = B && pic(B); if (A && !a) return
    if (lens && !lens.lost) { lens.size(W, H, this.dpr); lens.draw(g, { ...v, a, b }); return }
    // no graphics card: the same picture, drawn flat
    const s = b && (v.m || 0) > 0.5 ? B : A, c = rect(s); if (v.edge) { g.fillStyle = '#020911'; g.fillRect(0, 0, W, H); if (this.soft[s[0]]) g.drawImage(this.soft[s[0]], ...c); this.heroShade() } g.save(); g.beginPath(); g.arc(v.x, v.y, v.r, 0, TAU); g.clip(); g.drawImage(this.sharp(s[0]), ...c); g.restore() }

  // How the frame moves. m: progress of a change of photo. At rest the marks drift and a soft light passes over the arcs now and then.
  motion(now, m = 0, dir = 1) { const e = sm(m), k = Math.sin(Math.PI * m), idle = this.still ? -9 : 1.6 - 3.2 * (((now - (this.t1 || 0)) % 7) / 1.9); return { rot: (this.still ? 0 : now * 0.022) + dir * 0.3 * e, span: 1 - 0.4 * k * k, glint: m > 0 && m < 1 ? 1.2 - 2.4 * e : idle } }

  // ---------- hero ----------
  // A choice made during a fade waits for it, and then goes faster
  go(i, now) { const h = this.hero, n = HERO.length; i = (i + n) % n; if (i === (h.want ?? h.cur)) return false; if (now - h.t0 < h.len) { h.want = i; return true } const d = (i - h.cur + n) % n; h.dir = d <= n / 2 ? 1 : -1; h.z0 = this.drift(now); h.prev = h.cur; h.cur = i; h.t0 = now; h.len = CHANGE; return true }
  get place() { return this.hero.want ?? this.hero.cur }
  drift(now) { return 1 + 0.04 * clamp((now - this.hero.t0 - 1.4) / 9) } // a slow push in while a photo is up
  drawHero(now, o) { const h = this.hero; if (h.want != null && now - h.t0 >= h.len) { const i = h.want; h.want = null; const len = CHANGE * 0.7; if (this.go(i, now)) h.len = len }
    const m = this.still ? 1 : seg(now, h.t0, h.t0 + h.len), busy = m < 1; this.drawLens(this.heroShot(busy ? h.prev : h.cur, busy ? h.z0 || 1 : this.still ? 1 : this.drift(now)), busy ? this.heroShot(h.cur, this.drift(now)) : null, { m, dir: h.dir, edge: 1e5, foot: 1, open: 1, ...this.motion(now, busy ? m : 0, h.dir), ...o }) }

  // ---------- trail ----------
  ground(i, j, m, now, lens) { const { g, W, H } = this, put = (n, a) => { if (a <= 0) return; g.globalAlpha = a; if (n < 0) { this.drawHero(now, lens); g.globalAlpha = 1; return } const b = BENEFITS[n]; g.fillStyle = `rgb(${b.tint})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'soft-light'; g.globalAlpha = a * 0.85; this.backdrop(b.shots[0][0]); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1 }; put(i, 1); if (m > 0) put(j, sm(m)); if (i >= 0 || m > 0) this.vignette(i < 0 ? 0.5 * m : 0.5) }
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
    if (t !== null && t < INTRO) return intro(this, t, now, this.stall || 0)
    const S = SEGS.find((s) => p <= s.b) || SEGS[SEGS.length - 1], u = clamp((p - S.a) / (S.b - S.a)); this.S = S; this.u = u
    if (S.k === 'hero') return this.drawHero(now)
    for (const b of [BENEFITS[(S.i ?? 5)], BENEFITS[(S.i ?? 4) + 1]]) b?.shots.forEach((s) => this.load(s[0], true))
    if (S.k === 'leg') { const i = S.i, c = this.camera(i, u); const lead = [c.ax + (this.nodes[i][0] - c.x) * c.s, c.ay + (this.nodes[i][1] - c.y) * c.s], q = io(seg(u, 0.02, 0.24)); const lens = { x: lead[0], y: lead[1], r: mix(this.hr, 2, q), r0: this.hr, foot: 1 - seg(u, 0, 0.16), twist: 0, soft: 0.3 * q, open: 1 - seg(u, 0, 0.1) }; this.ground(i - 1, i, seg(u, 0.3, 0.72), now, lens); this.road(c, i, c.e, seg(u, 0, 0.2) * (1 - seg(u, 0.84, 1)) * 0.75 + 0.25 * (this.tall ? 0.4 : 1)); if (i === 0 && u < 0.24) this.drawHero(now, { ...lens, edge: 0, foot: 0 }) // the road passes under the glass
      const spot = (n) => { const w = this.nodes[n]; return [c.ax + (w[0] - c.x) * c.s, c.ay + (w[1] - c.y) * c.s] }, A = spot(i), B = spot(i + 1), a = i === 0 ? { r: this.hr } : this.at[i - 1], b = this.at[i]
      const rA = mix(a.r, 5, io(seg(u, 0.02, 0.24))), dot = (x, y, al) => { g.globalAlpha = al; g.fillStyle = this.metal(x, y, 10); g.beginPath(); g.arc(x, y, 9, 0, TAU); g.fill(); g.strokeStyle = gold(0.6); g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 17, 0, TAU); g.stroke(); g.globalAlpha = 1 }
      if (u >= 0.24) dot(A[0], A[1], 1); else if (i > 0) this.drawLens(BENEFITS[i - 1].shots[1], null, { x: A[0], y: A[1], r: rA, r0: rA, twist: 0.8 * sm(seg(u, 0, 0.2)), ...this.motion(u, 0), glint: -9, rot: u * 2 })
      if (u <= 0.78) dot(B[0], B[1], seg(u, 0.4, 0.5))
      const ret = io(seg(u, 0.16, 0.34)) * (1 - io(seg(u, 0.7, 0.84))); if (ret > 0) { const q = (this.tall ? 70 : 112) * mix(0.6, 1, ret); g.globalAlpha = 0.4 * ret; g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.arc(c.ax, c.ay, q, 0, TAU); g.stroke(); g.globalAlpha = 1 }
      this.louage(c.ax, c.ay, c.a, (this.tall ? 1.15 : 1.75) * out(seg(u, 0.18, 0.28)) * (1 - io(seg(u, 0.8, 0.88))), i === 5 ? seg(u, 0.4, 0.7) : 0)
      if (u > 0.78) { const e = seg(u, 0.78, 1); const r = mix(5, b.r, out(seg(e, 0, 0.85))); this.drawLens(BENEFITS[i].shots[0], null, { x: B[0], y: B[1], r, r0: r, twist: 1 - sm(e), span: mix(0.15, 1, out(seg(e, 0.25, 1))), rot: 1.6 * (1 - out(e)), glint: 1.2 - 2.4 * e }); this.gauge(B[0], B[1], r, (BENEFITS[i].gauge || 0) * io(seg(u, 0.9, 1)) * 0.3) } return }
    if (S.k === 'hold' || S.k === 'swap') { const i = S.i, n = this.at[i], b = BENEFITS[i], w = S.k === 'swap' ? u : S.beat, cam = { x: this.nodes[i + 1][0], y: this.nodes[i + 1][1], s: 1, ax: n.x, ay: n.y }; this.ground(i, i, 0); this.road(cam, Math.min(i, 5), 1, 0.25 * (this.tall ? 0.4 : 1))
      this.drawLens(b.shots[0], b.shots[1], { x: n.x, y: n.y, r: n.r, r0: n.r, m: S.k === 'swap' ? seg(u, 0.04, 0.96) : S.beat, ...this.motion(0, S.k === 'swap' ? seg(u, 0.04, 0.96) : 0), ...(S.k === 'swap' ? {} : { glint: -9 }) }); this.gauge(n.x, n.y, n.r, (b.gauge || 0) * mix(0.3, 1, io(seg(w, 0.4, 0.95)))); this.cities(i, S.k === 'swap' ? seg(u, 0.55, 1) : S.beat); return }
    // outro: the last lens opens until it is the whole screen
    const n = this.at[5], e = io(seg(u, 0.3, 0.95)), far = Math.hypot(this.W, this.H) * 0.62, x = mix(n.x, this.W / 2, e), y = mix(n.y, this.H / 2, e), r = mix(n.r, far, e); this.ground(5, 5, 0)
    this.load('roofs', true); this.drawLens(BENEFITS[5].shots[1], Object.assign(['roofs', 0.5, 0.5, 1], { pin: 'page' }), { x, y, r, r0: r, m: seg(u, 0, 0.5), glass: 1 - seg(u, 0.7, 0.92), ...this.motion(0, seg(u, 0, 0.5)) }) }
  // sunshine hours, as light around the lens
  gauge(x, y, r, q) { if (!q) return; const g = this.g; g.save(); g.strokeStyle = '#ffd76b'; g.lineWidth = 6 * clamp(r / 320, 0.42, 1.15); g.lineCap = 'round'; g.beginPath(); g.arc(x, y, r * 1.075 + g.lineWidth, -Math.PI / 2, -Math.PI / 2 + TAU * q); g.stroke(); g.restore() }
  // Give up resolution before giving up frames
  pace(ms) { this.slow = clamp(this.slow + (ms > 21 ? 1 : -0.4), 0, 40); if (this.slow > 28 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.25); this.slow = 0; this.resize() } }
}
