// One-off: turns the committee's logo (white on clear, PNG) into vector pieces.
// Writes src/stage/logo.json for the intro and src/assets/logo.svg for the page. Needs `npm i --no-save potrace`.
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import sharp from 'sharp'
const potrace = createRequire(process.env.POTRACE || import.meta.url)('potrace')
const CX = 2126, CY = 2003, R = 1348 // the circle of the logo, in pixels of the enlarged picture
const png = await sharp('photos-src/logos/hadrumet.png').ensureAlpha().extractChannel('alpha').resize(4096, 4096, { kernel: 'lanczos3' }).negate().png().toBuffer()
const svg = await new Promise((ok, no) => potrace.trace(png, { threshold: 128, turdSize: 60, optTolerance: 0.6 }, (e, s) => (e ? no(e) : ok(s))))
const subs = svg.match(/ d="([^"]+)"/)[1].split(/(?=M)/).map((s) => s.trim()).filter(Boolean).map((s) => {
  const [...t] = s.matchAll(/([MLCZ])|(-?[\d.]+)/gi), pts = []
  let d = '', i = 0, len = 0, at, start, cmd, n = []
  const go = (p) => { if (at) len += Math.hypot(p[0] - at[0], p[1] - at[1]); at = p }
  for (const [, c, v] of t) {
    if (c) { cmd = c.toUpperCase(); d += cmd; i = 0; continue }
    const k = Math.round(+v - (n.length % 2 ? CY : CX)); d += (i++ ? ' ' : '') + k; n.push(k)
    if (n.length === (cmd === 'C' ? 6 : 2)) {
      const p = n.slice(-2)
      if (cmd === 'C') { const [a, b] = at; for (let u = 1; u <= 8; u++) { const x = u / 8, y = 1 - x; go([0, 1].map((j) => y ** 3 * [a, b][j] + 3 * y * y * x * n[j] + 3 * y * x * x * n[2 + j] + x ** 3 * n[4 + j])); pts.push(at) } } else { go(p); pts.push(p) }
      start ||= p; n = []
    }
  }
  go(start)
  const area = Math.abs(pts.reduce((a, q, j) => { const r = pts[(j + 1) % pts.length]; return a + q[0] * r[1] - r[0] * q[1] }, 0) / 2)
  return { d: d.endsWith('Z') ? d : d + 'Z', len: Math.round(len), pts, area, holes: [] }
})
const inside = (p, [x, y]) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c }
// a shape inside another one is a hole in it
for (const s of subs) { const o = subs.filter((q) => q !== s && q.area > s.area && inside(q.pts, s.pts[0])); if (o.length % 2) { s.hole = true; o.sort((a, b) => a.area - b.area)[0].holes.push(s) } }
const pieces = subs.filter((s) => !s.hole).map((s) => { const xs = s.pts.map((p) => p[0]), ys = s.pts.map((p) => p[1]); return { d: [s, ...s.holes].map((q) => q.d).join(''), len: s.len, x: Math.round((Math.min(...xs) + Math.max(...xs)) / 2), y: Math.round((Math.min(...ys) + Math.max(...ys)) / 2) } })
  .sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))
mkdirSync('src/assets', { recursive: true })
writeFileSync('src/stage/logo.json', JSON.stringify({ r: R, pieces }))
const all = pieces.map((p) => p.d).join('')
writeFileSync('src/assets/logo.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1400 -1860 2800 3720"><path fill="#fff" fill-rule="evenodd" d="${all}"/></svg>`)
writeFileSync('src/assets/icon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2000 -2000 4000 4000"><circle r="2000" fill="#07182b"/><path fill="#fff" fill-rule="evenodd" d="${all}"/></svg>`)
console.log(pieces.length, 'pieces', subs.filter((s) => s.hole).length, 'holes', JSON.stringify({ pieces }).length, 'bytes')
