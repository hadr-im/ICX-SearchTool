// The official logos of the three programmes: cuts each one into its round mark and its name, without touching shape or colour,
// so they stand in one line on the page. Run again if AIESEC sends new files: node scripts/programmes.mjs
import sharp from 'sharp'
for (const id of ['global-volunteer', 'global-talent', 'global-teacher']) {
  const { data, info } = await sharp(`photos-src/logos/${id}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info
  const ink = (x, y) => data[(y * w + x) * 4 + 3] > 8, rows = Array.from({ length: h }, (_, y) => { for (let x = 0; x < w; x++) if (ink(x, y)) return true; return false })
  let gap = Math.round(h * 0.55)
  while (rows[gap]) gap++ // the first empty row below the mark
  for (const [part, a, b] of [['mark', 0, gap], ['name', gap, h]]) {
    let x0 = w, x1 = 0, y0 = h, y1 = 0
    for (let y = a; y < b; y++) for (let x = 0; x < w; x++) if (ink(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
    const box = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }
    const out = await sharp(`photos-src/logos/${id}.png`).extract(box).webp({ lossless: true }).toFile(`src/assets/programmes/${id}-${part}.webp`)
    console.log(id, part, box, out.size)
  }
}
