// What the pictures on the map share: the colours of the tiles of the intro, and a few simple shapes.
export const TAU = Math.PI * 2
export const CREAM = '#fbf3e2', BLUE = '#0a5cb8', SKY = '#58b4d9', SUN = '#f6c65b', INK = '#07182b'
export const RED = '#d8303a', LEAF = '#2f8a5d', LEAF2 = '#4cae78', SHADE = 'rgba(70,40,10,.2)'

export const NEON = ['255,206,110', '255,110,160', '110,214,255', '255,170,80', '140,240,190'] // the lights of the shops

// The same numbers every time, so the map never changes
export const dice = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill() }
export const oval = (g, x, y, rx, ry, c, a = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); g.fill() }
export const box = (g, x, y, w, h, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
export const line = (g, pts, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); for (const [x, y] of pts) g.lineTo(x, y); g.stroke() }
// draws something at (x, y), turned by a
export const put = (g, x, y, a, draw) => { g.save(); g.translate(x, y); g.rotate(a); draw(); g.restore() }
