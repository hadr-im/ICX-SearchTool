// What stands behind the lenses of the opportunities: the photo of a programme, sharp in the middle, soft and dark at the sides.
// Painted once into one picture, so showing it costs the graphics card nothing. (A CSS blur and a mask on three photos of the
// size of the screen had to be worked out again on every frame, and made the way there stutter.)
import { PHOTOS } from '../photos.js'

// They stay for the whole visit: whoever comes back from a programme finds them there. W, H: the size of the place they stand in
export const painted = {}
export const keyOf = (W, H) => [W, H, Math.min(devicePixelRatio || 1, innerWidth < 768 ? 2 : 1.5)].join()
export function behind(id, name, im, W, H) {
  const key = keyOf(W, H)
  if (painted[id]?.key !== key) painted[id] = { key, cv: paint(name, im, W, H, +key.split(',')[2]) }
  return painted[id].cv
}

const INK = '7,24,43'
const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; return g }

function paint(name, im, W, H, dpr) {
  const g = sheet(W * dpr, H * dpr), { width: X, height: Y } = g.canvas, f = PHOTOS[name]
  // the photo fills the screen around its focus point. grow: the soft one is a little larger, so its edges are never seen
  const photo = (to, x, y, grow = 1) => { const w = Math.max(x, y * f.r) * grow, h = w / f.r; to.drawImage(im, (x - w) * f.fx, (y - h) * f.fy, w, h) }
  g.fillStyle = `rgb(${INK})`
  g.fillRect(0, 0, X, Y)

  // soft: made very small, then large again in steps. Every browser can do this, and it is quick
  let small = sheet(W / 16, H / 16)
  photo(small, small.canvas.width, small.canvas.height, 1.08)
  for (const k of [8, 4]) { const up = sheet(W / k, H / k); up.drawImage(small.canvas, 0, 0, up.canvas.width, up.canvas.height); small = up }
  g.drawImage(small.canvas, 0, 0, X, Y)

  // sharp in an ellipse in the middle
  const mid = sheet(X, Y), oval = (to, rx, ry, stops, how) => {
    to.save()
    if (how) to.globalCompositeOperation = how
    to.translate(X / 2, Y * 0.52)
    to.scale(X * rx, Y * ry)
    const c = to.createRadialGradient(0, 0, 0, 0, 0, 1)
    stops.forEach(([at, v]) => c.addColorStop(at, v))
    to.fillStyle = c
    to.fillRect(-2, -2, 4, 4)
    to.restore()
  }
  photo(mid, X, Y)
  oval(mid, 0.46, 0.52, [[0.25, '#000'], [1, 'transparent']], 'destination-in')
  g.drawImage(mid.canvas, 0, 0)

  // the shade: darker towards the sides, the colour of the page at the top and the bottom
  oval(g, 0.75, 0.7, [[0.3, `rgba(${INK},0)`], [1, `rgba(${INK},0.7)`]])
  const down = g.createLinearGradient(0, 0, 0, Y)
  ;[[0, 1], [0.24, 0.55], [0.55, 0.42], [0.88, 0.75], [1, 1]].forEach(([at, a]) => down.addColorStop(at, `rgba(${INK},${a})`))
  g.fillStyle = down
  g.fillRect(0, 0, X, Y)
  g.getImageData(0, 0, 1, 1) // a drawing only happens when somebody looks: now, and not when it appears
  return g.canvas
}
