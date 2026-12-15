# Sousse website, AIESEC in Hadrumet

## What this is
A scroll-driven website that makes people want to visit Sousse, Tunisia, then come through AIESEC in Hadrumet (the local committee) as a Global Volunteer, Global Talent or Global Teacher. Design, interactivity and user experience matter most, equally on mobile and desktop. The owner is Selim, a software engineer and the committee's IM vice president.

Status: prototype 2. The concept is in place. What remains is polish, real phone testing and missing content.

## Direction set by the owner
- Inspired by the League of Legends champion select: gold lens, sharp centre, blurred sides, a ring that moves. Take the idea only. Never use Riot's art, names or logos.
- Real HD photographs of Sousse. Never replace them with drawn or 3D scenes: an illustrated 3D version was built and rejected. Small line drawings are fine as motion graphics in the intro and beside the road.
- One continuous, smooth story, light and fast. Not overdesigned, and nothing that looks generated.
- Rejected, don't bring back: travelling through arches and doors cut out of the photos. The cut-outs never lined up with the real arches, and fast scrolling skipped them.

## The story, in order
1. Intro, about 7 s, small and centred: click, globe, plane, Tunisia, pin on Sousse, monuments around the rim. Skippable.
2. Hero: the globe becomes the lens. Six places, changed by thumbnails, swipe, arrow keys or on a timer. The aperture shuts, the ring turns, the next photo opens.
3. Trail: the lens closes into a louage (the shared minibus, white with a red stripe) that drives a road as you scroll.
4. Six benefits, one per screen, two beats of text each, each with its own background colour: centre, transport, beaches, stones, sun, night.
5. The last lens opens to full screen, then: committee, opportunities, flight ticket. Each programme has its own page at `#global-volunteer`, `#global-talent` and `#global-teacher`.

## Stack
React 19, Vite, Tailwind 4 (theme in `src/index.css`), GSAP with ScrollTrigger, Lenis, d3-geo, Canvas 2D. Plain JavaScript.

## Where things live
- `src/content.js`: every word and fact. Edit copy here, not in components.
- `src/photos.js`: photos with author, licence, aspect ratio and focus point.
- `src/stage/Stage.js`: the film on one canvas. `intro`, `drawHero`, `lens`, `blades`, `ring`, `road`, `louage`, and `render` as the entry point.
- `src/sections/StageSection.jsx`: connects scroll to the stage, the text over it, the settle behaviour and the keyboard.
- `src/lib.js`: Lenis setup and the limit on how far one scroll gesture can jump.

## Settings that change the feel
| Setting | File | Now |
|---|---|---|
| `INTRO` | `Stage.js` | 7.4 s (the beats are hard-coded inside `intro`) |
| `HOLD`, `SWAP`, `LEG` | `Stage.js` | 0.4, 0.8, 1.7 screens of scroll |
| `cap` | `StageSection.jsx` | 1.55 screens per second, top speed |
| `scroll.guard` | `StageSection.jsx` | 0.3 of a screen ahead at most |
| `lerp` | `lib.js` | 0.09 |

## Rules
- Fast scrolling must never skip a benefit. Retest with hard wheel and touch flicks after any scroll change.
- Never set React state per frame. Draw on the canvas or write `transform` and `opacity` through refs.
- Render only when something changed, except in the intro and hero. `pace()` lowers resolution before frames drop.
- `prefers-reduced-motion`: no intro, no smooth scroll, jump between stops.
- Content is in English, with place names also in Arabic (`lang="ar" dir="rtl"`).
- Fonts: El Messiri for display, Alexandria for text. Both cover Arabic.
- Only use photos with a licence that allows it, or with the photographer's permission. Keep the credits in the footer. Photos of other Tunisian cities must not be presented as Sousse.
- Don't invent facts, numbers, testimonials or partners.

## Skills in `.claude/skills`
- `animate`, `choreograph`, `animation-performance`, `review-animations` (Emil Kowalski) and `motion-design` (LottieFiles): any motion work.
- `mobile-native`, `gestures`: touch work.
- `impeccable`: design review and polish. `/impeccable init` and `/impeccable hooks on` have not been run yet.

## Known gaps
- Never tested on a real phone. Only simulated desktop and mobile were tested.
- Photos load from Unsplash and Wikimedia. `npm run photos` should download them and serve them locally, but it has never been run.
- `Stage.js` and `StageSection.jsx` are written very densely. Format and split them before large changes, without changing behaviour.
- The medina lane photo is only 1800 px wide. It is currently unused.
- Missing: official AIESEC logo, contact details, team photos.
- "Browse" links go to the aiesec.org home page. The owner also wants a search tool for incoming opportunities (Volunteer, Talent, Teacher). It is not built.
- To confirm with the committee: programme durations and weekly hours, travel times, the 2 dinar metro fare, 3,200 hours of sun, 26 °C sea.
