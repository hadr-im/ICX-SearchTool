// One-off: trims public map data (Natural Earth, 1:10m) down to the outline of Tunisia, for the intro
import { readFileSync, writeFileSync } from 'node:fs'
import { feature } from 'topojson-client'
const round = (c) => (typeof c[0] === 'number' ? c.map((x) => Math.round(x * 1000) / 1000) : c.map(round))
const world = JSON.parse(readFileSync('node_modules/world-atlas/countries-10m.json'))
const T = feature(world, world.objects.countries.geometries.find((g) => g.properties.name === 'Tunisia'))
writeFileSync('src/stage/geo.json', JSON.stringify({ tunisia: { type: T.geometry.type, coordinates: round(T.geometry.coordinates) } }))
