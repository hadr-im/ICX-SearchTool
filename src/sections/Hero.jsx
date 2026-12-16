import { useRef } from 'react'
import { HERO } from '../content.js'
import { src, PHOTOS } from '../photos.js'

const N = HERO.length, HALF = Math.floor(N / 2)

export function HeroText({ place, cur }) {
  return (
    <div className="absolute inset-x-5 top-[5.8rem] max-md:top-[4.9rem] [text-shadow:0_1px_22px_rgb(2_11_21/0.75)] text-center wide:inset-x-auto wide:left-10 wide:top-[44svh] wide:w-[calc(50vw-min(52svh,31.2vw)-3.5rem)] wide:-translate-y-1/2 wide:text-left">
      <h1 data-title className="text-[clamp(2.6rem,min(4.7vw,12svh),6.5rem)] leading-[0.95]">Sousse</h1>
      <p key={cur} className="page-in mt-4 hidden max-w-[19rem] text-[1.05rem] text-white/90 wide:block">{place.line}</p>
    </div>
  )
}

// The strip of places. The chosen one is always in the middle, the others wait on both sides.
export function Places({ cur, pick }) {
  const before = useRef({}), place = HERO[cur]
  return (
    <div className="absolute inset-x-0 bottom-[max(0.9rem,2.2svh)] flex flex-col items-center text-center [text-shadow:0_1px_16px_rgb(2_11_21/0.85)]">
      <div key={cur} className="page-in pointer-events-none px-6">
        <p data-name className="flex flex-wrap items-baseline justify-center gap-x-3 font-display text-[clamp(1.75rem,2.7vw,2.6rem)] font-[600] leading-tight">
          {place.name} <span lang="ar" dir="rtl" className="text-[0.78em] text-sun [@media(min-height:700px)_and_(max-aspect-ratio:85/100)]:basis-full">{place.ar}</span>
        </p>
        <p className="mx-auto mt-1 max-w-[22rem] text-[1.08rem] leading-[1.5] text-white/90 wide:hidden">{place.line}</p>
      </div>

      <div className="mt-3 flex w-full max-w-[26rem] items-center gap-4 px-6" aria-hidden="true">
        <span className="h-px grow bg-gradient-to-r from-transparent to-sun/70" />
        {HERO.map((h, i) => <span key={h.photo} className={`size-1.5 rotate-45 border border-sun transition-[background-color,transform] duration-300 ${i === cur ? 'scale-150 bg-sun' : 'bg-transparent'}`} />)}
        <span className="h-px grow bg-gradient-to-l from-transparent to-sun/70" />
      </div>

      <div role="group" aria-label="Places in Sousse" className="mt-4 flex items-center gap-2.5 wide:gap-6">
        <Arrow side={-1} onClick={() => pick(cur - 1)} />
        <div className="relative h-[3.9rem] w-[min(62vw,15.5rem)] wide:h-[4.6rem] wide:w-[35rem]">
          {HERO.map((h, i) => {
            const at = ((i - cur + N + HALF) % N) - HALF, jump = Math.abs(at - (before.current[i] ?? at)) > 1
            before.current[i] = at
            return (
              <button key={h.photo} onClick={() => pick(i)} aria-label={h.name} aria-pressed={i === cur} tabIndex={Math.abs(at) > 2 ? -1 : 0} data-at={Math.abs(at)} data-jump={jump ? '' : undefined} style={{ '--at': at, '--side': Math.sign(at) }} className="place">
                <img src={src(h.photo, 320)} alt="" draggable="false" style={{ objectPosition: `${PHOTOS[h.photo].fx * 100}% ${PHOTOS[h.photo].fy * 100}%` }} />
              </button>
            )
          })}
        </div>
        <Arrow side={1} onClick={() => pick(cur + 1)} />
      </div>
      <p className="mt-3 text-[1rem] text-white/85 wide:max-lg:hidden wide:absolute wide:bottom-0 wide:right-10 wide:mt-0">Scroll to take the road</p>
    </div>
  )
}

// Two arrowheads, the second one fainter
function Arrow({ side, onClick }) {
  return (
    <button onClick={onClick} aria-label={side < 0 ? 'Previous place' : 'Next place'} className="arrow">
      <svg width="22" height="26" viewBox="0 0 22 26" fill="none" stroke="currentColor" aria-hidden="true" className={side > 0 ? 'rotate-180' : ''}>
        <path strokeWidth="2" d="M12 2L3 13L12 24" /><path strokeWidth="1.25" opacity="0.55" d="M19 5L12.5 13L19 21" />
      </svg>
    </button>
  )
}
