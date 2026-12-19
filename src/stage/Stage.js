// One canvas for the intro, the hero lens and the trail, so nothing ever cuts.
import { PHOTOS, src } from '../photos.js'
import { HERO, BENEFITS, COMMITTEE } from '../content.js'
import { Lens } from './lens.js'
import { intro, INTRO, WAIT, OPEN, TEXT } from './intro.js'
import { trail, layout, where, SEGS, STOPS } from './trail.js'
import { prepare } from './map.js'

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const seg = (t, a, b) => clamp((t - a) / (b - a))
const sm = (t) => t * t * (3 - 2 * t)
export { INTRO, WAIT, OPEN, TEXT, SEGS, STOPS }

const CHANGE = 1.1 // seconds to fade to the next place

// Opens a photo away from the animation: from the file the browser does it in the background, from an <img> everything stops meanwhile
const unpack = (im, size) => fetch(im.src, { cache: 'force-cache' }).then((r) => r.blob()).then((file) => createImageBitmap(file, size)).catch(() => createImageBitmap(im, size))

// The lens of the hero, W wide and v high. The opening stands there too, on every page
export const heroLens = (W, v, tall) => ({ hx: W / 2, hy: tall ? v * 0.5 - 70 : v * 0.475, hr: tall ? Math.min(W * 0.478, v * 0.28) : Math.min(v * 0.5, W * 0.3) })

export class Stage {
  // quiet: the opening plays. first: the photo it opens into, or null when it lands somewhere else
  constructor(cv, quiet, first = HERO[0].photo) {
    this.cv = cv
    this.g = cv.getContext('2d', { alpha: false })
    this.low = {}
    this.hi = {}
    this.soft = {}
    this.dpr = Math.min(devicePixelRatio || 1, 2)
    this.slow = 0
    this.mx = this.my = this.tx = this.ty = 0
    this.hero = { cur: 0, prev: 0, t0: -9, dir: 1, len: 0, want: null }
    this.dirty = true
    try { this.lens = new Lens(quiet) } catch { this.lens = null }
    this.resize()
    this.free = new Promise((r) => { this.release = r })
    if (first) { this.load(first); this.load(first, true) }
    if (!quiet) this.rest()
  }

  // ---------- photos ----------
  // Every other photo waits for the end of the intro, then they come one at a time, so nothing disturbs the film
  async rest() {
    if (this.rested) return
    this.rested = true
    this.release()
    // asleep: the film is off the screen. Opening its photos then would only disturb what is on it.
    const pause = async (ms = 60) => { do await new Promise((r) => setTimeout(r, ms)); while (this.asleep) }
    await prepare(this.map, this.dpr, () => pause(12))
    for (const k of new Set([...HERO.map((h) => h.photo), ...BENEFITS.flatMap((b) => b.shots.map((x) => x[0]))])) { await this.load(k); await pause() }
    for (const h of HERO) { await this.load(h.photo, true); await pause() }
    await this.load(COMMITTEE.photo)
    for (const x of BENEFITS[0].shots) { await this.load(x[0], true); await pause() }
  }

  load(k, big) {
    const set = big ? this.hi : this.low
    if (set[k]) return set[k].done
    const im = (set[k] = new Image()), full = Math.max(this.W, this.H * PHOTOS[k].r) * this.dpr
    im.decoding = 'async'
    // the hero and the photo of the committee fill the screen, the others a circle
    const need = k === COMMITTEE.photo || HERO.some((h) => h.photo === k) ? full : Math.min(1920, this.map.r * 2.3 * this.dpr * Math.max(1, PHOTOS[k].r))
    im.src = src(k, big ? Math.min(this.tall ? 1920 : 3840, need) : 960)
    const most = Math.min(2560, Math.round(full * 1.1))
    return (im.done = (this.lens ? new Promise((yes, no) => { im.onload = yes; im.onerror = no }) : im.decode()).then(async () => {
      im.bits = this.lens ? await unpack(im, im.naturalWidth > most ? { resizeWidth: most, resizeHeight: Math.round(most / (im.naturalWidth / im.naturalHeight)), resizeQuality: 'high' } : {}) : null
      if (this.playing) await this.free
      im.ok = true
      if (im.bits && (big || !this.hi[k]?.ok)) this.lens.photo(k, im.bits)
      if (!big) this.soft[k] = true
      this.dirty = true
    }).catch(() => { setTimeout(() => delete set[k], 4000) }))
  }

  // The lens again, after the graphics card was lost. Its photos go back to the card when they are drawn.
  mend() {
    if (!this.lens?.lost) return
    try { this.lens = new Lens(); this.kept = null; this.dirty = true } catch { /* no card: photos stay flat */ }
  }

  ratio(k) { return PHOTOS[k].r }
  sharp(k) { return this.hi[k]?.ok ? this.hi[k] : this.low[k]?.ok ? this.low[k] : null }
  // A photo that is ready to draw, or nothing while it loads
  picture(k, rect) { const im = this.sharp(k); return im && { key: k, image: im.bits || im, rect } }

  resize() {
    const w = this.cv.clientWidth, h = this.cv.clientHeight
    if (!w || !h) return
    this.W = w
    this.H = h
    this.cv.width = Math.round(w * this.dpr)
    this.cv.height = Math.round(h * this.dpr)
    const t = (this.tall = w / h < 0.85), v = (this.vh = Math.min(h, innerHeight))
    this.dirty = true
    Object.assign(this, heroLens(w, v, t))
    const size = [w, h, v].join() // a lower resolution keeps the map and its pictures: planning it again would stop everything for a second on a slow phone
    if (this.size !== size) this.map = layout(this)
    this.size = size
  }

  // ---------- the lens ----------
  heroShot(i, z) { const h = HERO[i], v = (this.tall && h.tall) || h; return Object.assign([h.photo, ...v.f, v.z * z], { sky: v.sky || 0 }) }
  // Where a photo of the hero lies: its focus point sits in the centre of the lens.
  // On a phone it stops where the dark floor begins, so the subject is not cropped too tightly.
  cover(shot) {
    const { W } = this, H = this.tall ? this.hy + this.hr * 1.3 : this.H, r = PHOTOS[shot[0]].r, w = Math.max(W, H * r) * shot[3], h = w / r
    return [clamp(this.hx - shot[1] * w - this.mx * 14, W - w, 0), clamp(this.hy - shot[2] * h - this.my * 10, H - h, (shot.sky || 0) * h), w, h]
  }

  // ---------- the committee ----------
  // Its lens stands beside the words, or above them on a phone. top: where the words begin there, measured by StageSection
  get home() {
    const { W, vh: v, tall } = this, top = this.top || v * 0.56, r = tall ? clamp((top - 76) / 2 - 10, 40, W * 0.42) : Math.min(v * 0.38, W * 0.23)
    return { x: tall ? W / 2 : W * 0.72, y: tall ? (76 + top) / 2 : v * 0.52, r, floor: tall ? (76 + top) / 2 + r * 1.3 : v + r * 0.1 }
  }
  get homeShot() { return (this.tall && COMMITTEE.tall) || COMMITTEE }
  homeRect() {
    const { W, home: h, homeShot: { f, z } } = this, H = this.tall ? h.y + h.r * 1.4 : this.H, r = PHOTOS[COMMITTEE.photo].r, w = Math.max(W, H * r) * z, q = w / r
    return [clamp(h.x - f[0] * w - this.mx * 14, W - w, 0), clamp(h.y - f[1] * q - this.my * 10, H - q, 0), w, q]
  }
  drawHome(now) {
    const { x, y, r, floor } = this.home, k = COMMITTEE.photo, look = { x, y, r, r0: r, edge: 1e5, foot: 1, floor, open: 1 }
    this.load(k) // a visitor who jumped past the trail comes back here without them
    this.load(k, true)
    const pic = this.picture(k, this.homeRect())
    if (!this.resting(pic, look, now)) this.drawLens(pic, null, { ...look, ...this.motion(now) })
  }
  // While the photo stands still it is kept as a picture and only the gold frame is drawn again: its soft sides are heavy for a small graphics card
  resting(pic, look, now) {
    const { g, W, H, dpr, lens } = this
    if (!pic || !lens || lens.lost) return false
    const id = [W, H, dpr, look.x, look.y, look.r, look.floor, pic.image.width, ...pic.rect.map((v) => v.toFixed(2))].join(), s = (this.stood ??= {})
    if (s.id !== id) { s.id = id; s.full = false; return false }
    if (!s.full) {
      s.cv ??= document.createElement('canvas')
      s.cv.width = Math.round(W * dpr)
      s.cv.height = Math.round(H * dpr)
      this.g = s.cv.getContext('2d')
      this.g.setTransform(dpr, 0, 0, dpr, 0, 0)
      this.drawLens(pic, null, { ...look, frame: 0 })
      this.g = g
      s.full = true
    }
    g.drawImage(s.cv, 0, 0, W, H)
    lens.size(W, H, dpr)
    lens.draw(g, { x: look.x, y: look.y, r: look.r, ...this.motion(now) })
    return true
  }

  // A, B: shots of the hero, or pictures. o: see Lens.draw.
  drawLens(A, B, o) {
    const { g, W, H, lens } = this, v = { x: this.hx, y: this.hy, r: this.hr, r0: this.hr, floor: this.tall ? this.hy + this.hr * 1.22 : this.vh - 30, ...o }
    if (v.r < 1) return
    const pic = (s) => (s.key ? s : this.picture(s[0], this.cover(s))), a = A && pic(A), b = B && pic(B)
    if (!a) return
    if (lens && !lens.lost) { lens.size(W, H, this.dpr); lens.draw(g, { ...v, a, b }); return }
    // no graphics card: the same photo, drawn flat
    const c = b && (v.m || 0) > 0.5 ? b : a, im = this.sharp(c.key)
    if (v.edge) { g.fillStyle = '#020911'; g.fillRect(0, 0, W, H); g.globalAlpha = 0.35; g.drawImage(im, ...c.rect); g.globalAlpha = 1 }
    g.save()
    g.beginPath()
    g.arc(v.x, v.y, v.r, 0, Math.PI * 2)
    g.clip()
    g.drawImage(im, ...c.rect)
    g.restore()
  }

  // The same for a photo on the map. While nothing about it changes it is kept as a finished picture, so the graphics card can rest.
  drawPhoto(A, B, o) {
    const { dpr, g } = this, tell = (p) => p && [p.key, p.image.width, ...p.rect.map((v) => v.toFixed(1))], id = [tell(A), tell(B), dpr, ...['x', 'y', 'r', 'm', 'twist'].map((k) => (o[k] || 0).toFixed(3))].join(' '), k = (this.kept ??= {})
    if (!A || k.id !== id) { k.id = id; k.full = false; this.drawLens(A, B, o); return }
    const x = Math.floor((o.x - o.r) * dpr) - 2, y = Math.floor((o.y - o.r) * dpr) - 2, size = Math.ceil(o.r * 2 * dpr) + 6
    if (!k.full) {
      k.cv ??= document.createElement('canvas')
      k.cv.width = k.cv.height = size
      this.g = k.cv.getContext('2d')
      this.g.setTransform(dpr, 0, 0, dpr, -x, -y)
      this.drawLens(A, B, o)
      this.g = g
      k.full = true
    }
    g.drawImage(k.cv, x / dpr, y / dpr, size / dpr, size / dpr)
  }

  // How the frame moves. m: progress of a change of photo. At rest the marks drift and a soft light passes over the arcs now and then.
  motion(now, m = 0, dir = 1) {
    const e = sm(m), k = Math.sin(Math.PI * m), idle = this.still ? -9 : 1.6 - 3.2 * (((now - (this.t1 || 0)) % 7) / 1.9)
    return { rot: (this.still ? 0 : now * 0.022) + dir * 0.3 * e, span: 1 - 0.4 * k * k, glint: m > 0 && m < 1 ? 1.2 - 2.4 * e : idle }
  }

  // ---------- hero ----------
  // A choice made during a fade waits for it, and then goes faster
  go(i, now) {
    const h = this.hero, n = HERO.length
    i = (i + n) % n
    if (i === (h.want ?? h.cur)) return false
    if (now - h.t0 < h.len) { h.want = i; return true }
    const d = (i - h.cur + n) % n
    h.dir = d <= n / 2 ? 1 : -1
    h.z0 = this.drift(now)
    h.prev = h.cur
    h.cur = i
    h.t0 = now
    h.len = CHANGE
    return true
  }
  busy(now) { return now - this.hero.t0 < this.hero.len }
  get place() { return this.hero.want ?? this.hero.cur }
  drift(now) { return 1 + 0.04 * clamp((now - this.hero.t0 - 1.4) / 9) } // a slow push in while a photo is up
  drawHero(now) {
    const h = this.hero
    if (h.want != null && now - h.t0 >= h.len) { const i = h.want; h.want = null; if (this.go(i, now)) h.len = CHANGE * 0.7 }
    const m = this.still ? 1 : seg(now, h.t0, h.t0 + h.len), busy = m < 1
    this.drawLens(this.heroShot(busy ? h.prev : h.cur, busy ? h.z0 || 1 : this.still ? 1 : this.drift(now)), busy ? this.heroShot(h.cur, this.drift(now)) : null, { m, dir: h.dir, edge: 1e5, foot: 1, open: 1, ...this.motion(now, busy ? m : 0, h.dir) })
  }

  // ---------- frame ----------
  // t: seconds since the page opened the intro (or null), p: position on the page in screens
  render(now, t, p) {
    this.mx += (this.tx - this.mx) * 0.07
    this.my += (this.ty - this.my) * 0.07
    this.g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0)
    this.g.globalAlpha = 1
    if (t !== null && t < INTRO) return intro(this, t, now, this.stall || 0)
    this.S = where(p)
    if (this.S.k === 'hero') this.drawHero(now)
    else trail(this, p, now)
  }

  // Give up resolution before giving up frames
  pace(ms) {
    this.slow = clamp(this.slow + (ms > 21 ? 1 : -0.4), 0, 40)
    if (this.slow > 28 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.25); this.slow = 0; this.resize() }
  }
}
