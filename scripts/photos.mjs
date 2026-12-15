// Downloads every photograph once and writes sharp, light WebP versions into public/photos.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
const text = await readFile('src/photos.js', 'utf8'), done = {}
await mkdir('public/photos', { recursive: true })
for (const m of text.matchAll(/^ {2}(\w+): \{ \.\.\.(U|C)\((['"])(.+?)\3,/gm)) {
  const [, key, kind, , id] = m, url = kind === 'U' ? `https://images.unsplash.com/${id}?q=95&w=3840&fit=max&fm=jpg` : `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(id)}`
  const r = await fetch(url, { headers: { 'User-Agent': 'SousseSite/1.0 (AIESEC in Hadrumet)' } })
  if (!r.ok) { console.error(`Skipped ${key}: ${r.status}`); continue }
  const buf = Buffer.from(await r.arrayBuffer())
  for (const w of [960, 1280, 1920, 3840]) await sharp(buf).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 82 }).toFile(`public/photos/${key}-${w}.webp`)
  done[key] = true; console.log('Saved', key); await new Promise((r) => setTimeout(r, 800))
}
await writeFile('src/photos.local.json', JSON.stringify(done)); console.log('Done. The site now serves its own photos.')
