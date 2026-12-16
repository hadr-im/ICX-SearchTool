import { useRef } from 'react'
import { HERO } from '../content.js'
import { src, PHOTOS } from '../photos.js'

const N = HERO.length

export function HeroText({ place, cur }) {
  return (
    <div className="absolute inset-x-5 top-[4.3rem] [text-shadow:0_1px_22px_rgb(2_11_21/0.75)] text-center wide:inset-x-auto wide:left-10 wide:top-[44svh] wide:w-[calc(50vw-min(52svh,31.2vw)-3.5rem)] wide:-translate-y-1/2 wide:text-left">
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
        <p data-name className="flex flex-wrap items-baseline justify-center gap-x-3 font-display text-[clamp(1.5rem,2.3vw,2.2rem)] font-[600] leading-tight">
          {place.name} <span lang="ar" dir="rtl" className="text-[0.78em] text-sun">{place.ar}</span>
        </p>
        <p className="mx-auto mt-1 max-w-[21rem] text-[0.98rem] text-white/90 wide:hidden">{place.line}</p>
      </div>

      <div className="mt-3 flex w-full max-w-[26rem] items-center gap-4 px-6" aria-hidden="true">
        <span className="h-px grow bg-gradient-to-r from-transparent to-sun/70" />
        {HERO.map((h, i) => <span key={h.photo} className={`size-1.5 rotate-45 border border-sun transition-[background-color,transform] duration-300 ${i === cur ? 'scale-150 bg-sun' : 'bg-transparent'}`} />)}
        <span className="h-px grow bg-gradient-to-l from-transparent to-sun/70" />
      </div>

      <div role="group" aria-label="Places in Sousse" className="mt-4 flex items-center">
        <Arrow side={-1} onClick={() => pick(cur - 1)} />
        <div className="relative h-[3.9rem] w-[min(66vw,17rem)] wide:h-[4.6rem] wide:w-[33rem]">
          {HERO.map((h, i) => {
            const at = ((i - cur + N + N / 2) % N) - N / 2, jump = Math.abs(at - (before.current[i] ?? at)) > 1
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
      <p className="mt-3 text-[0.9rem] text-white/85 wide:max-lg:hidden wide:absolute wide:bottom-0 wide:right-10 wide:mt-0">Scroll to take the road</p>
    </div>
  )
}

function Arrow({ side, onClick }) {
  return (
    <button onClick={onClick} aria-label={side < 0 ? 'Previous place' : 'Next place'} className="grid size-11 shrink-0 place-items-center text-sun transition-transform duration-150 active:scale-90">
      <svg width="16" height="22" viewBox="0 0 16 22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true" className={side > 0 ? 'rotate-180' : ''}>
        <path d="M9 2L2 11L9 20M15 4L9 11L15 18" />
      </svg>
    </button>
  )
}
