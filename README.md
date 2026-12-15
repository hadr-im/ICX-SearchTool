# Sousse, by AIESEC in Hadrumet

React, Tailwind, GSAP and Lenis. One canvas draws the intro, the hero lens and the trail, so nothing cuts.

    npm install
    npm run dev      # work on it
    npm run photos   # before launch: downloads every photo and serves it from your own site
    npm run build    # production files in dist/

## Where things live
- `src/content.js`: every word and fact, the hero places, the benefits, their photos and background colours
- `src/photos.js`: each photo with its author and licence
- `src/stage/Stage.js`: the film. `intro()` is the globe, `lens()` and `blades()` are the lens, `road()` and `louage()` are the trail
- `src/stage/icons.js`: the line drawings
- `src/lib.js`: smooth scrolling and the limit that stops fast scrolling from skipping a benefit
- `src/sections/`: the rest of the page

## Tune the feel
- Intro length: `INTRO` and the times inside `intro()` in `Stage.js`
- Scroll distance per drive and per benefit: `HOLD`, `SWAP` and `LEG` in `Stage.js`
- Top speed on the trail: `cap` in `StageSection.jsx`

## Design skills, already in `.claude/skills`
Emil Kowalski's set, LottieFiles motion-design and Impeccable. In Claude Code, run `/impeccable init`, then `/impeccable hooks on`.

## Check before launch
- Programme durations and weekly hours come from general AIESEC sources. Confirm them for this committee.
- Travel times, the metro fare, sunshine hours and sea temperature come from travel sites. Confirm them.
- Add the official AIESEC logo and your contact details.
- Keep the photo credits in the footer. Cropped versions of CC BY-SA photos keep the same licence.
