// Every photograph on the site, with its author and licence.
// r: width divided by height.
// fx / fy: the point to keep in frame when the photo is cropped (0 to 1).
// max: the original is smaller than 3840 px, so the largest size serves the original file.
// Run `npm run photos` before launch: it downloads each one, resizes it and serves it from your own site.
const local = Object.values(import.meta.glob('./photos.local.json', { eager: true, import: 'default' }))[0]
const U = (id, by) => ({ u: id, by, lic: 'Unsplash License', link: 'https://unsplash.com/license' })
const C = (file, by, lic) => ({ c: file, by, lic, link: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file.replace(/ /g, '_'))}` })
// a file of our own, already in the project
const L = (file, by, lic) => ({ file, by, lic })
export const PHOTOS = {
  // the hero
  mosque: { ...C('Tunezja, Sousse Medina - panoramio.jpg', 'Mietek Ł', 'CC BY-SA 3.0'), alt: 'The round tower and wall of the Great Mosque between palm trees', r: 1.496, fx: 0.45, fy: 0.5, max: true },
  medina: { ...C('Grande Mosquée sousah.jpg', 'Ben guedria houcine', 'CC BY-SA 4.0'), alt: 'The courtyard of the Great Mosque, white houses and the port of Sousse from above', r: 1.5, fx: 0.42, fy: 0.55 },
  fort: { ...C('Ribat de Sousse 13.JPG', 'Fehmi bouguezzi', 'CC BY-SA 4.0'), alt: 'The gate and tower of the Ribat in warm light', r: 4 / 3, fx: 0.5, fy: 0.5 },
  shore: { ...C('Beb bhar souse.jpg', 'Oussema suifi', 'CC BY-SA 4.0'), alt: 'Waves breaking on golden rocks by the sea in Sousse', r: 4 / 3, fx: 0.5, fy: 0.5 },
  hergla: { ...C('Hergla Beach.jpg', 'HalloulimedAmeur', 'CC BY-SA 4.0'), alt: 'Two people in a small boat at sunrise off Hergla', r: 1.405, fx: 0.49, fy: 0.55 },
  quay: { ...C('Port El Kantaoui(js)2.jpg', 'Jerzystrzelecki', 'CC BY 3.0'), alt: 'Boats in front of the white houses of Port El Kantaoui', r: 1.5, fx: 0.45, fy: 0.55 },
  bay: { ...L('photos-src/kantaoui-beach.jpg', 'eugenijusr', 'CC BY 2.0'), link: 'https://www.flickr.com/photos/24172628@N08/2512067430', alt: 'A white beach and clear turquoise water at Port El Kantaoui', r: 1.59, fx: 0.62, fy: 0.6 },
  masts: { ...C('Port El Kantaoui - panoramio (31).jpg', 'Jorge Franganillo', 'CC BY 3.0'), alt: 'The marina of Port El Kantaoui as the lights come on', r: 1.5, fx: 0.35, fy: 0.4, max: true },
  fountain: { ...C('Fontaine Magique de Port Kantaoui.jpg', 'Monaam Ben Fredj', 'CC BY-SA 4.0'), alt: 'The fountain of Port El Kantaoui lit in colours at night', r: 1.5, fx: 0.52, fy: 0.55 },
  // the trail and the pages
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
}
const STEPS = [320, 960, 1280, 1920, 3840]
export const src = (k, w) => { const p = PHOTOS[k], s = STEPS.find((x) => x >= w) || 3840
  if (local?.[k]) return `${import.meta.env.BASE_URL}photos/${k}-${s}.webp`
  return p.u ? `https://images.unsplash.com/${p.u}?w=${s}&q=82&auto=format&fit=max` : `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(p.c)}${s > 1920 && p.max ? '' : `?width=${s}`}` }
export const srcSet = (k) => STEPS.map((s) => `${src(k, s)} ${s}w`).join(', ')
