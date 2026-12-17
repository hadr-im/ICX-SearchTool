# Photo originals

Nothing in this folder is published with the site. `npm run photos` reads it.

- `medina.jpg`: not used any more. Original by Roquex, CC0, https://commons.wikimedia.org/wiki/File:Sousse2.jpg, colours warmed.
- `kantaoui-beach.jpg`: not used any more, only 1024 px wide. eugenijusr, CC BY 2.0, https://www.flickr.com/photos/24172628@N08/2512067430
- `sousse-first-version.jpg`: the first medina photo, 1200 px wide, photographer and licence unknown. Reference only, do not publish.

## `later/`: chosen by Selim, kept for another section

| File | Photographer | Licence | Wikimedia Commons file |
|---|---|---|---|
| `M3-medina-walls.jpg` | Sharon Hahn Darlin | CC BY 2.0 | Medina of Sousse, Sousse Governorate, Tunisia, January 2024 - Fortress against the sky.jpg |
| `R1-ribat-square.jpg` | Tony Hisgett | CC BY 2.0 | Town centre Sousse (239401090).jpg |
| `K2-kantaoui-gate.jpg` | Jorge Franganillo | CC BY 2.0 | Sousse Port El Kantaoui (16033242702).jpg |
| `K6-kantaoui-marina.jpg` | Tony Hisgett | CC BY 2.0 | Port El Kantaoui Marina, Sousse 2 (348984841).jpg |

To use one, add it to `src/photos.js` with its photographer and licence, then run `npm run photos`.

## `waiting/`: sent by Selim, not in git

`taxis.jpg`, `street.jpg`, `steps.jpg`, `corniche.jpg`, `party.jpg`, `avenue.jpg` (signed Hallouli), `saloon.jpg` (signed High Level). The photographers are unknown. Do not publish before they agree; then add their names in `src/photos.js` and remove the files from `.gitignore`.

## `logos/`: the official logos of the AIESEC programmes

Sent by Selim. `node scripts/programmes.mjs` cuts them into mark and name for the site, without changing shape or colour.
