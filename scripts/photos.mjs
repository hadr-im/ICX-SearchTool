// Downloads every photograph once and writes sharp, light WebP versions into public/photos.
import { access, mkdir, readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
const text = await readFile('src/photos.js', 'utf8'), done = {}, waiting = {} // waiting: files of our own whose photographer is not named yet
await mkdir('public/photos', { recursive: true })
for (const m of text.matchAll(/^ {2}(\w+): \{ \.\.\.(U|C|L)\((['"])(.+?)\3,/gm)) {
  const [, key, kind, , id] = m, url = kind === 'U' ? `https://images.unsplash.com/${id}?q=95&w=3840&fit=max&fm=jpg` : `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(id)}`
  if (await access(`public/photos/${key}-3840.webp`).then(() => true, () => false)) { // already here: delete the file to fetch it again
    ;(kind === 'L' ? waiting : done)[key] = true
    if (!(await access(`public/photos/${key}-320.webp`).then(() => true, () => false))) await sharp(`public/photos/${key}-960.webp`).resize(320).webp({ quality: 82 }).toFile(`public/photos/${key}-320.webp`)
    continue
  }
  if (kind === 'L') { // our own file: enlarged with care when it is smaller than the screen
    const { width } = await sharp(id).metadata()
    for (const w of [320, 960, 1280, 1920, 3840]) {
      const to = Math.min(w, width * 2), grow = to > width
      let im = sharp(id).rotate().resize({ width: to, kernel: 'lanczos3' })
      if (grow) im = im.sharpen({ sigma: 1.1, m1: 0.4, m2: 1.6 })
      await im.webp({ quality: 84 }).toFile(`public/photos/${key}-${w}.webp`)
    }
    waiting[key] = true; console.log('Saved', key); continue
  }
  const r = await fetch(url, { headers: { 'User-Agent': 'photo-fetch/1.0' } })
  if (!r.ok) { console.error(`Skipped ${key}: ${r.status}`); continue }
  const buf = Buffer.from(await r.arrayBuffer())
  for (const w of [320, 960, 1280, 1920, 3840]) await sharp(buf).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 82 }).toFile(`public/photos/${key}-${w}.webp`)
  done[key] = true; console.log('Saved', key); await new Promise((r) => setTimeout(r, 800))
}
await writeFile('src/photos.local.json', JSON.stringify(done)); await writeFile('src/photos.waiting.json', JSON.stringify(waiting)); console.log('Done. The site now serves its own photos.')
