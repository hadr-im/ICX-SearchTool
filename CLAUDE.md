# ICX Searchtool, by AIESEC in Hadrumet

## What this is
The site is called ICX Searchtool (name given by Selim, `SITE` in `src/content.js`). Repository: https://github.com/hadr-im/ICX-SearchTool (public). A scroll-driven website that makes people want to visit Sousse, Tunisia, then come through AIESEC in Hadrumet (the local committee) as a Global Volunteer, Global Talent or Global Teacher. Design, interactivity and user experience matter most, equally on mobile and desktop. The owner is Selim, a software engineer and the committee's IM vice president.

Status: prototype 2. The concept is in place. What remains is polish, real phone testing and missing content.

## Direction set by the owner
- Inspired by the League of Legends champion select: a lens, sharp centre, sides that blur more and more, a ring that moves. Take the idea only. Never use Riot's art, names or logos.
- Real HD photographs of Sousse. Never replace them with drawn or 3D scenes: an illustrated 3D version was built and rejected. Flat motion design is fine in the intro and on the map of the trail.
- One continuous, smooth story, light and fast. Not overdesigned, and nothing that looks generated.
- Rejected, don't bring back: travelling through arches and doors cut out of the photos. The cut-outs never lined up with the real arches, and fast scrolling skipped them.
- Also rejected, in the hero and intro: aperture blades, 3D metal arcs (Three.js), a plain glass edge, rays and diamonds around the dial, monuments, plane and cursor, a camera pan between photos, rings of glass that twist the photo, a heavy even blur, a globe intro, an illustrated sunrise over the sea, a blue map, a muted version of the tiles (soft blue, ring circles, or tiles on the night), a red ring around the photo, a lone gold tile star as the opening, a camera that pulls back, a logo that only draws its outline, logo strokes that spin in as coloured pieces, rings of bright colour, a star-shaped window onto the photo or the map, a star that turns into a circle, a logo that only writes itself in ink on an empty screen (too weak as a hook), a logo that fills with plain red, a second wall of tiles after the logo (repeats the first), scene after scene opening as a circle (boring), a logo that flips like a coin, a flag that sweeps in as a waving cloth, a photo that comes into focus behind the map, the photo inside the shape of the country, several waves, the gold frame around the logo. In the navbar and hero: a filled gold button with brackets, arrows inside a diamond (too much, they take the attention).
- Also rejected, for the trail: "One day in Sousse" (full screen photos, a clock and a sun on a gold arc). Selim tried it and preferred the road. And the first version of the trail: an empty blue blur as ground, small photos, a minibus that comes from nowhere, about 20 screens of scroll.
- When a direction is unclear, ask Selim short questions before building.

## The story, in order
1. Intro, about 3.5 s, a flat motion design film. Every shot turns into the next one, and no movement is used twice. Wall: bright blue and yellow Tunisian tiles on cream are laid from the edges of the screen to the middle. Gather: they fly together and the committee's logo comes out of them in cream, with the loading count below (0 to 100 %). Selim approved these two, don't change them. Melt, quick (0.66 s): the gaps between the letters close like a liquid while the long strokes slide back and a red light grows behind, and before the last gaps are gone the crescent and star open from a thin line, so the logo becomes the disc of the flag, which has the same size. Shrink, quick (0.42 s): the red draws back into the shape of Tunisia and the disc becomes the pin on Sousse. Fly: the camera flies down to Sousse, the first photo comes towards it and settles, and the gold frame of the hero draws itself. Selim approved the whole intro on 16 December 2026, don't change it without asking. Any tap, key or scroll runs it fast to the end.
2. Hero: one photo fills the screen, sharp inside the lens, blur growing towards the sides. The frame has a gold arc on each side, a hairline outside it and fine marks inside, open at the top and bottom. Eleven places, changed by thumbnails, arrows, swipe, arrow keys or on a timer. Photos fade into each other while the arcs draw in and open again and a light runs along them.
3. Trail, chosen by Selim in December 2026: the camera rises from the hero until its photo is one stop on a bright map, flat and seen from above, in the colours of the tiles. A louage (the shared minibus, white with a red stripe) waits beside it and drives along the coast as you scroll. It stays on the screen all the time. Selim loves this version (16 December 2026): improve it, don't replace it.
4. Six benefits, one per stop: a large round photo in a dark rim, the road passing it, the words on the sea or on clear ground. Two beats each, with a second photo. Every stop has its own ground: town, yellow fields with the metro crossing, beach, red stone with the Ribat, orange, and night with lamps and headlights.
5. The last lens opens to full screen, then: committee, opportunities, flight ticket. Each programme has its own page at `#global-volunteer`, `#global-talent` and `#global-teacher`.

## Stack
React 19, Vite, Tailwind 4 (theme in `src/index.css`), GSAP with ScrollTrigger, Lenis, Canvas 2D, and one small WebGL2 shader for the lens. Plain JavaScript.

## Where things live
- `src/content.js`: every word and fact. Edit copy here, not in components.
- `src/photos.js`: photos with author, licence, aspect ratio and focus point.
- `src/stage/Stage.js`: the one canvas: loading photos, the hero, the lens, and `render` as the entry point.
- `src/stage/trail.js`: the stops and their scroll distance (`LONG`), the camera, the photos, the minibus, the opening of the last photo.
- `src/stage/map.js`: the world under the camera. `road`, `coast` and `scatter` give everything its place once per screen size, `drawMap` and `drawClouds` draw it. `LAND` holds the ground of every stop and what stands on it. Text, photos and road always stay clear.
- `src/stage/life.js`: what moves by itself: one wind from the sea (palms, trees, parasols, wind lines, cloud shadows, flag, gulls), the surf, boats that sail, light on the water, and at night windows, lamps and stage lights.
- `src/stage/sprites.js`: the small pictures on the map (houses, palms, boats, Ribat, metro, louage). What the wind moves is cut in layers (`LAYERS` in `map.js`).
- `src/stage/intro.js`: the opening film. `TURN`, `MELT` and `ARRIVE` are its beats, `FLOW` is how long the melt takes. `gather` is the wall and how it pulls together, `mark` the logo, `flow` the liquid: `distances` turns a shape into a grid of distances to its edge, `between` mixes the grids of the logo and the flag, `outline` draws where the mix is zero. `emblem` is the disc of the flag, `country` the shrink and the flight.
- `src/stage/logo.json`, `src/assets/logo.svg`, `src/assets/icon.svg`: the committee's logo in vectors, made from `public/photos/hadrumet.png` by `scripts/logo.mjs`. Don't redraw or recolour it.
- `src/stage/lens.js`: the lens, its frame, the fade and the blur around it, in one shader. `LOOK` holds the sizes of the frame, the fine one, chosen by Selim. Drawn off screen, then copied onto the stage.
- `src/stage/geo.json`: the outline of Tunisia for the intro, made by `scripts/geo.mjs`.
- `src/sections/Header.jsx`: `Bar` is the navbar, also used on the programme pages: the logo, a thin line and "Hadrumet / Search Tool" together on the left, "Opportunities" as plain text on the right. Selim wants it quiet, the logo next to the name, and no underline. Over the map the bar is dark, because the map is bright and the logo is white.
- `src/sections/Hero.jsx`: the hero text and the strip of places.
- `src/sections/StageSection.jsx`: connects scroll to the stage, the text over it, the settle behaviour and the keyboard. `place` puts the words of `TrailText.jsx` beside the photo, clear of road and beach.
- `src/lib.js`: Lenis setup and the limit on how far one scroll gesture can jump.

## Settings that change the feel
| Setting | File | Now |
|---|---|---|
| `INTRO`, `WAIT`, `OPEN` | `intro.js` | 3.5 s, holds on the logo at 1.05 s until the first photo is ready, opens onto the hero from 2.42 s |
| `CHANGE` | `Stage.js` | 1.1 s to fade from one place to the next |
| `LONG` | `trail.js` | rise 1.5, leg 0.95, hold 0.3, swap 0.45, open 1 screens of scroll, 13.6 in all |
| `HIGH` | `trail.js` | 0.62, how small the map gets when the camera is highest |
| `CAP` | `StageSection.jsx` | 1.6 screens per second, top speed |
| `AHEAD` | `StageSection.jsx` | 0.3 of a screen ahead at most |
| `lerp` | `lib.js` | 0.09 |

## Rules
- Fast scrolling must never skip a benefit. Retest with hard wheel and touch flicks after any scroll change.
- Never set React state per frame. Draw on the canvas or write `transform` and `opacity` through refs.
- Render only when something changed, except in the intro and hero. On the map it always moves: on a phone 30 times a second at a stop. Draw only the stretch of coast and road on the screen (`stretch`), and draw new pictures ahead of time (`prepare`), or scrolling stutters on slow phones. `pace()` lowers resolution before frames drop.
- `prefers-reduced-motion`: no intro, no smooth scroll, jump between stops.
- Content is in English, with place names also in Arabic (`lang="ar" dir="rtl"`).
- Fonts: El Messiri for display, Alexandria for text. Both cover Arabic.
- Only use photos with a licence that allows it, or with the photographer's permission. Keep the credits in the footer. Photos of other Tunisian cities must not be presented as Sousse.
- Don't invent facts, numbers, testimonials or partners.

## Skills in `.claude/skills`
- `impeccable`: design review and polish. `/impeccable init` and `/impeccable hooks on` have not been run yet.
- Not installed, although earlier notes listed them: `animate`, `choreograph`, `animation-performance`, `review-animations`, `motion-design`, `mobile-native`, `gestures`.

## Known gaps
- Never tested on a real phone. Only simulated desktop and mobile were tested.
- Photos are served locally from `public/photos` (`npm run photos` was run on 16 December 2026). Run it again after adding a photo.
- The medina lane photo is only 1800 px wide. It is currently unused.
- Very hard wheel scrolling can leave the film before the last photo has opened. All twelve texts are shown (tested).
- Going home from the bottom of the page replays the whole film backwards (about 14 s).
- `photos-src/medina.jpg`, our colour-adjusted copy of a CC0 photo, is no longer used: Selim chose another medina picture. Selim's first medina picture stays out of the published site: its photographer and licence are unknown.
- Four photos Selim chose for a later section are in `photos-src/later`, with credits in `photos-src/README.md`.
- Selim has the coat of arms of the city of Sousse (an SVG of the municipal flag). Not used: ask the city before showing it, as it can look like an official partnership.
- Missing: official AIESEC logo (the committee has its own, in use), contact details, team photos.
- "Browse" links go to the aiesec.org home page. The owner also wants a search tool for incoming opportunities (Volunteer, Talent, Teacher). It is not built.
- To confirm with the committee: programme durations and weekly hours, travel times, the 2 dinar metro fare, 3,200 hours of sun, 26 °C sea.
