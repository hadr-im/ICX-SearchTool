// One-off: trims public map data down to what the intro needs
import { readFileSync, writeFileSync } from 'node:fs'
import { feature, mesh } from 'topojson-client'
const r = (c) => (typeof c[0] === 'number' ? c.map((x) => Math.round(x * 100) / 100) : c.map(r)), J = (f) => JSON.parse(readFileSync(`node_modules/world-atlas/${f}`))
const land = J('land-110m.json'), c50 = J('countries-50m.json')
const L = feature(land, land.objects.land), T = feature(c50, c50.objects.countries.geometries.find((g) => g.properties.name === 'Tunisia'))
const near = ['Algeria', 'Libya', 'Italy', 'Malta'].map((n) => feature(c50, c50.objects.countries.geometries.find((g) => g.properties.name === n)).geometry)
writeFileSync('src/stage/geo.json', JSON.stringify({ land: { type: 'GeometryCollection', geometries: (L.features || [L]).map((f) => ({ type: f.geometry.type, coordinates: r(f.geometry.coordinates) })) }, tunisia: { type: T.geometry.type, coordinates: r(T.geometry.coordinates) }, near: { type: 'GeometryCollection', geometries: near.map((g) => ({ type: g.type, coordinates: r(g.coordinates) })) } }))
