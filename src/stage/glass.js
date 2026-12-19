// The frosted glass over the last photo of a programme page.
// The photo stands still while the panes travel over it, so each of them always shows the part that is really behind it.
// No CSS backdrop-filter: that blurs the screen again on every frame, for every pane. Here the blur is painted once, very small, and
// a pane only moves its copy of it.
const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; return g }
const SHADE = [[0, 0.7], [0.3, 0.5], [0.65, 0.44], [1, 0.72]] // how dark the photo is from the top to the bottom, so the title can be read
export const NIGHT = `linear-gradient(${SHADE.map(([at, a]) => `rgb(7 16 24 / ${a}) ${at * 100}%`).join()})`

// im: the photo, rect: where it lies on a screen of W × H. back: what is behind everything, frost: what a pane shows
export function pictures(im, rect, W, H) {
  const put = (g, k = 1, grow = 0) => g.drawImage(im, (rect[0] - grow) * k, (rect[1] - grow) * k, (rect[2] + grow * 2) * k, (rect[3] + grow * 2) * k)
  const frost = sheet(W / 8, H / 8), back = sheet(W, H)

  // soft: made very small, then larger again in steps
  let soft = sheet(W / 40, H / 40)
  put(soft, 1 / 40, 20)
  for (const k of [20]) { const up = sheet(W / k, H / k); up.drawImage(soft.canvas, 0, 0, up.canvas.width, up.canvas.height); soft = up }
  const { width: fw, height: fh } = frost.canvas
  frost.drawImage(soft.canvas, 0, 0, fw, fh)
  frost.globalCompositeOperation = 'multiply' // white words stand on it, also over the beach
  frost.fillStyle = '#93a3aa'
  frost.fillRect(0, 0, fw, fh)

  // behind: sharp in the middle, soft towards the sides like every photo here, and dark enough for the title
  back.drawImage(soft.canvas, 0, 0, W, H)
  const mid = sheet(W, H), round = mid.createRadialGradient(0, 0, 0, 0, 0, 1)
  put(mid)
  mid.globalCompositeOperation = 'destination-in'
  mid.translate(W / 2, H * 0.55)
  mid.scale(W * 0.56, H * 0.68)
  round.addColorStop(0.35, '#000')
  round.addColorStop(1, 'transparent')
  mid.fillStyle = round
  mid.fillRect(-2, -2, 4, 4)
  back.drawImage(mid.canvas, 0, 0)
  const night = back.createLinearGradient(0, 0, 0, H)
  SHADE.forEach(([at, a]) => night.addColorStop(at, `rgba(7,16,24,${a})`))
  back.fillStyle = night
  back.fillRect(0, 0, W, H)
  for (const g of [frost, back]) g.getImageData(0, 0, 1, 1) // painted now, not when it is first seen
  return { W, H, frost: frost.canvas, back: back.canvas }
}

export class Glass {
  constructor(root) {
    this.panes = root.getElementsByClassName('frost') // live: the cards come and go with the filters
    this.lid = root.querySelector('.lid')
  }

  // The lid shows the photo as it is behind the cards, so that they vanish under the title. on: something has scrolled there
  cover(pics, on) {
    const { lid } = this, cv = lid.firstChild
    if (lid.on !== on) lid.toggleAttribute('data-on', (lid.on = on))
    if (!on) return
    const b = lid.getBoundingClientRect(), tall = Math.min(pics.H, Math.ceil(b.height) + 40)
    if (cv.from !== pics || cv.height < tall) {
      cv.from = pics
      cv.width = pics.back.width
      cv.height = tall
      cv.getContext('2d').drawImage(pics.back, 0, 0)
      Object.assign(cv.style, { width: `${pics.W}px`, height: `${tall}px` })
    }
    const at = `translate(${-b.left.toFixed(1)}px,${-b.top.toFixed(1)}px)`
    if (cv.at !== at) cv.style.transform = cv.at = at
  }

  // Called on every frame while the panes can be on the screen. It only does something for those that moved.
  draw(pics) {
    if (!pics) return
    const { W, H } = pics
    for (const cv of this.panes) {
      const b = cv.parentElement.getBoundingClientRect()
      if (b.bottom < -40 || b.top > H + 40 || !b.width) continue
      if (cv.from !== pics) {
        cv.from = pics
        cv.width = pics.frost.width
        cv.height = pics.frost.height
        cv.getContext('2d').drawImage(pics.frost, 0, 0)
        Object.assign(cv.style, { width: `${W}px`, height: `${H}px` })
        cv.at = null
      }
      const at = `translate3d(${-b.left.toFixed(1)}px,${-b.top.toFixed(1)}px,0)`
      if (cv.at !== at) cv.style.transform = cv.at = at
    }
  }
}
