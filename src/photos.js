// Every photograph on the site, with its author and licence.
// r: width divided by height.
// fx / fy: the point to keep in frame when the photo is cropped (0 to 1).
// max: the original is smaller than 3840 px, so the largest size serves the original file.
// Run `npm run photos` before launch: it downloads each one, resizes it and serves it from your own site.
const local = Object.values(import.meta.glob('./photos.local.json', { eager: true, import: 'default' }))[0]
// Photos whose photographer has not agreed yet. This list and the files are not in git: without them the site shows the second choice.
const waiting = Object.values(import.meta.glob('./photos.waiting.json', { eager: true, import: 'default' }))[0]
export const allowed = (shot, instead) => (waiting?.[shot[0]] ? shot : instead)
const U = (id, by) => ({ u: id, by, lic: 'Unsplash License', link: 'https://unsplash.com/license' })
const C = (file, by, lic) => ({ c: file, by, lic, link: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}` })
// a file of our own, already in the project
const L = (file, by, lic) => ({ file, by, lic })
export const PHOTOS = {
  // the hero
  mosque: { ...C('Tunezja, Sousse Medina - panoramio.jpg', 'Mietek Ł', 'CC BY-SA 3.0'), alt: 'The round tower and wall of the Great Mosque between palm trees', r: 1.496, fx: 0.45, fy: 0.5, max: true },
  medina: { ...C('Grande Mosquée sousah.jpg', 'Ben guedria houcine', 'CC BY-SA 4.0'), alt: 'The courtyard of the Great Mosque, white houses and the port of Sousse from above', r: 1.5, fx: 0.42, fy: 0.55 },
  souk: { ...C('Medina Life.jpg', 'Hamed Gamaoun', 'CC BY-SA 4.0'), alt: 'People walking down a paved lane of the medina, beside a painted wall that says Welcome', r: 0.665, fx: 0.5, fy: 0.62 },
  market: { ...C('Tunezja, Sousse Medina - panoramio (6).jpg', 'Mietek Ł', 'CC BY-SA 3.0'), alt: 'Stalls of vegetables and fruit in the covered market of the medina', r: 1.449, fx: 0.5, fy: 0.55 },
  port: { ...C('Port of sousse 2.jpg', 'Med mhamdi', 'CC BY-SA 4.0'), alt: 'Fishing boats and nets in the port of Sousse as the lights come on', r: 1.743, fx: 0.5, fy: 0.45 },
  fort: { ...C('Ribat de Sousse 13.JPG', 'Fehmi bouguezzi', 'CC BY-SA 4.0'), alt: 'The gate and tower of the Ribat in warm light', r: 4 / 3, fx: 0.5, fy: 0.5 },
  shore: { ...C('Beb bhar souse.jpg', 'Oussema suifi', 'CC BY-SA 4.0'), alt: 'Waves breaking on golden rocks by the sea in Sousse', r: 4 / 3, fx: 0.5, fy: 0.5 },
  hergla: { ...C('Hergla Beach.jpg', 'HalloulimedAmeur', 'CC BY-SA 4.0'), alt: 'Two people in a small boat at sunrise off Hergla', r: 1.405, fx: 0.49, fy: 0.55 },
  quay: { ...C('Port El Kantaoui(js)2.jpg', 'Jerzystrzelecki', 'CC BY 3.0'), alt: 'Boats in front of the white houses of Port El Kantaoui', r: 1.5, fx: 0.45, fy: 0.55 },
  masts: { ...C('Port El Kantaoui - panoramio (31).jpg', 'Jorge Franganillo', 'CC BY 3.0'), alt: 'The marina of Port El Kantaoui as the lights come on', r: 1.5, fx: 0.35, fy: 0.4, max: true },
  fountain: { ...C('Fontaine Magique de Port Kantaoui.jpg', 'Monaam Ben Fredj', 'CC BY-SA 4.0'), alt: 'The fountain of Port El Kantaoui lit in colours at night', r: 1.5, fx: 0.52, fy: 0.55 },
  // sent by Selim, photographer still to be named (see photos-src/README.md): not in the credits and not in git until then. Use them with `allowed`
  taxis: { ...L('photos-src/waiting/taxis.jpg', null), alt: 'A long row of yellow shared taxis under the palm trees of Sousse', r: 1, fx: 0.4, fy: 0.5 },
  saloon: { ...L('photos-src/waiting/saloon.jpg', null), alt: 'A dancer under the neon lights of a pub at night', r: 1.498, fx: 0.5, fy: 0.45 },
  // the trail and the pages
  evening: { ...U('photo-1663075147136-0dd4eea46ffb', 'Sami Boudjelti'), alt: 'A yellow taxi in a street of Sousse with tall palm trees under a pink sky', r: 0.7, fx: 0.5, fy: 0.5 },
  stalls: { ...C('Ribat of Sousse, Feb 2025, 20250202 124322.jpg', "Habib M'henni", 'CC BY-SA 4.0'), alt: 'The market under the walls of the Ribat, white houses and a deep blue sky', r: 1.36, fx: 0.5, fy: 0.5 },
  kasbah: { ...U('photo-1665083767053-5e7ad680953d', 'HikerPort'), alt: 'The roofs of the medina of Sousse up to the tower of the Kasbah, in evening light', r: 1.567, fx: 0.8, fy: 0.5 },
  aerial: { ...U('photo-1624921768886-5d12e2cdc584', 'Amal Bourkhis'), alt: 'The Great Mosque, palm trees and port of Sousse from above', r: 4 / 3, fx: 0.55, fy: 0.5 },
  lane: { ...U('photo-1722192427929-fb316542df40', 'Shell Chapman'), alt: 'A cobbled lane with blue balconies in the medina', r: 0.45, fx: 0.5, fy: 0.55 },
  door: { ...U('photo-1695305968256-27efe95ec2ad', 'D Jonez'), alt: 'A cat sitting in front of a studded blue door', r: 0.806, fx: 0.4, fy: 0.6 },
  ribat: { ...U('photo-1605196562508-7b0773ab6a3a', 'JR Harris'), alt: 'The courtyard and tower of the Ribat', r: 1.494, fx: 0.45, fy: 0.3 },
  walls: { ...U('photo-1568632054492-c5398a6d5405', 'Albert Gubaydullin'), alt: 'People walking beside the walls of the Ribat', r: 4 / 3, fx: 0.6, fy: 0.6 },
  flowers: { ...U('photo-1685394396539-258c33f2ae0a', 'Markus Splisser'), alt: 'The Ribat gate behind red oleander flowers', r: 0.667, fx: 0.6, fy: 0.6 },
  roofs: { ...U('photo-1642796527967-cd8bbc3aa84a', 'Amal Bourkhis'), alt: 'Rooftops of the medina under a deep blue sky', r: 4 / 3, fx: 0.5, fy: 0.5 },
  beach: { ...C('Beach in Sousse.jpg', 'Sermal', 'Public domain'), alt: 'Clear water and palm trees at a beach in Sousse', r: 4 / 3, fx: 0.3, fy: 0.3, max: true },
  train: { ...C('SNCFT Hyundai Rotem EMU Sahline Sebkha.jpg', 'Kabelleger / David Gubler', 'CC BY-SA 4.0'), alt: 'A Sahel Metro train crossing the water near Sahline', r: 1.62, fx: 0.6, fy: 0.5 },
  takrouna: { ...C('Takrouna origine Berbère.jpg', 'Aliyazidi', 'CC BY-SA 4.0'), alt: 'Sunset from the top of Takrouna', r: 1.5, fx: 0.6, fy: 0.5 },
  gate: { ...C('Sousse Port El Kantaoui (16033885645).jpg', 'Jorge Franganillo', 'CC BY 2.0'), alt: 'The gate of Port El Kantaoui at night', r: 1.668, fx: 0.5, fy: 0.5 },
  concert: { ...C('Open Air Theatre of Sousse.jpg', 'Monaam Ben Fredj', 'CC BY-SA 4.0'), alt: 'A concert at the open air theatre of Sousse', r: 1.5, fx: 0.5, fy: 0.5 },
  coast: { ...C('Sousse, Tunisia (17207325001).jpg', 'Aleem Yousaf', 'CC BY-SA 2.0'), alt: 'The shadow of a plane on turquoise water off the coast', r: 4 / 3, fx: 0.5, fy: 0.7, max: true },
  marina: { ...C("Marina du port El Kantaoui, Tunisie 2013.jpg", "Habib M'henni", 'CC BY-SA 3.0'), alt: 'Boats in the marina of Port El Kantaoui', r: 1.549, fx: 0.35, fy: 0.6 },
  dusk: { ...C('Port El Kantaoui - panoramio (33).jpg', 'Jorge Franganillo', 'CC BY 3.0'), alt: 'Café terraces at Port El Kantaoui at dusk', r: 1.5, fx: 0.4, fy: 0.6, max: true },
  beacon: { ...C('Port ElKantaoui-Sousse.jpg', 'Houss 1993', 'CC BY-SA 3.0'), alt: 'The harbour entrance of Port El Kantaoui and its two small lighthouses at dusk', r: 4 / 3, fx: 0.5, fy: 0.6, max: true },
  fondouk: { ...C('Fondouk Daoui - actuellement musée Koubba 01.JPG', 'Fehmi bouguezzi', 'CC BY-SA 4.0'), alt: 'An open wooden door in a stone arch at Fondouk Daoui, in the medina', r: 4 / 3, fx: 0.58, fy: 0.55 },
  // the steps of the programme pages: they show the step itself, not Sousse
  notes: { ...C('Left-handed writing with wristwatch.jpg', 'Alejandro Escamilla', 'CC0'), alt: 'A hand writing in a notebook beside a laptop', r: 1.5, fx: 0.5, fy: 0.5 },
  suitcase: { ...C('At the Gdansk airport (Unsplash).jpg', 'Michał Parzuchowski', 'CC0'), alt: 'A suitcase standing in an airport terminal', r: 1.5, fx: 0.68, fy: 0.55 },
}
const STEPS = [320, 960, 1280, 1920, 3840]
export const src = (k, w) => { const p = PHOTOS[k], s = STEPS.find((x) => x >= w) || 3840
  if (local?.[k] || waiting?.[k]) return `${import.meta.env.BASE_URL}photos/${k}-${s}.webp`
  return p.u ? `https://images.unsplash.com/${p.u}?w=${s}&q=82&auto=format&fit=max` : `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.c)}${s > 1920 && p.max ? '' : `?width=${s}`}` }
export const srcSet = (k) => STEPS.map((s) => `${src(k, s)} ${s}w`).join(', ')
