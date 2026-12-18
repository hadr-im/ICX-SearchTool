import { useEffect, useRef } from 'react'
import { PROGRAMMES, SITE, OPENINGS, WAY } from '../content.js'
import { gsap, leap, reduced, scroll } from '../lib.js'
import { SEGS } from '../stage/journey.js'
import Photo from '../Photo.jsx'
import Header from './Header.jsx'
import ProgrammeFilm from './ProgrammeFilm.jsx'
import Skip from './Skip.jsx'
import { pass, places } from './cover.js'

const RISE = SEGS.find((s) => s.k === 'rise'), DIVE = SEGS.find((s) => s.k === 'dive')

// ---------- one open opportunity, from a row of the sheet ----------
const day = (d, year) => new Date(`${d}T12:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(year && { year: 'numeric' }) })
const dates = (a, b) => `${day(a, a.slice(0, 4) !== b.slice(0, 4))} – ${day(b, true)}`
const plain = (v) => (v ? v.replace(/ & /g, ' and ').toLowerCase().replace(/^./, (c) => c.toUpperCase()) : 'Not listed')
const meals = (v) => { const n = parseInt(v, 10); return Number.isNaN(n) ? plain(v) : n ? `${n} meal${n > 1 ? 's' : ''}` : 'No meals' }
const ICON = {
  stay: 'M3 19v-7.5A1.5 1.5 0 0 1 4.5 10h15a1.5 1.5 0 0 1 1.5 1.5V19M3 16h18M6.5 10V7.5h4.5V10',
  food: 'M7 3v18M4.5 3v4.5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2.2 1.2-3 4-3 6.5 0 1.7 1.3 2.5 3 2.5',
  move: 'M5 17V6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5V17zM5 11.5h14M7.5 17v2.5M16.5 17v2.5M8 14.5h.01M16 14.5h.01',
}
function Places({ left, of }) {
  const r = 25, c = 2 * Math.PI * r
  return (
    <div className="flex items-center gap-3.5">
      <span className="relative block size-16 shrink-0">
        <svg viewBox="0 0 64 64" fill="none" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="32" cy="32" r="31" stroke="#e9c46f" strokeOpacity=".55" strokeWidth=".8" />
          <circle cx="32" cy="32" r={r} stroke="rgb(255 255 255 / .13)" strokeWidth="4" />
          <circle className="left" cx="32" cy="32" r={r} stroke="var(--c)" strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - left / of)} />
        </svg>
        <span className="absolute inset-0 grid place-items-center font-display text-[1.45rem] font-[600] leading-none">{left}</span>
      </span>
      <span className="text-[0.92rem] leading-snug text-white/80">of {of}<br />{left === 1 ? 'place left' : 'places left'}</span>
    </div>
  )
}
function Opening({ o }) {
  const [, name, length] = o.project.match(/^(.*?)\s*(?:\[(.+)\])?$/), full = o.available < 1
  const rows = [['stay', 'Housing', plain(o.accommodation), o.accommodation], ['food', 'Food', meals(o.food), parseInt(o.food, 10) > 0], ['move', 'Transport', plain(o.transport), o.transport]]
  return (
    <li className="card flex w-[min(84vw,22rem)] shrink-0 snap-start md:w-auto">
      <a href={o.link} target="_blank" rel="noreferrer" className="opening group flex w-full flex-col rounded-[1.5rem] bg-[#0c2742] p-6 ring-1 ring-white/10 md:p-7">
        <div className="flex items-start justify-between gap-4">
          <Places left={o.available} of={o.total} />
          <span className="flex items-center gap-2 rounded-full bg-white/8 px-3 py-1 text-[0.85rem] capitalize"><span className="size-1.5 rounded-full bg-(--c)" />{full ? 'Full' : o.status}</span>
        </div>
        <h3 className="mt-6 text-[1.9rem]">{name}</h3>
        <p className="mt-1 text-white/75">{o.provider}{length && <> · {length}</>}</p>
        <p className="mt-4 font-display text-[1.2rem] font-[600]">{dates(o.start, o.end)}{o.dates && <span className="ml-2 font-sans text-[0.85rem] font-[400] text-white/70">{o.dates}</span>}</p>
        <dl className="mt-5 grid gap-3 border-t border-white/12 pt-5 text-[0.95rem]">
          {rows.map(([k, label, text, on]) => {
            const yes = on && !/^(not|no) /i.test(text)
            return (
              <div key={k} className="grid grid-cols-[1.4rem_4.7rem_1fr] items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={`size-5 ${yes ? 'text-(--c)' : 'text-white/45'}`} aria-hidden="true"><path d={ICON[k]} /></svg>
                <dt className="text-white/65">{label}</dt>
                <dd className={yes ? '' : 'text-white/60'}>{text}</dd>
              </div>
            )
          })}
        </dl>
        <div className="mt-auto flex items-end justify-between gap-4 pt-7">
          <p className="leading-tight"><span className="block text-[0.85rem] text-white/65">Fee</span><span className="font-display text-[1.65rem] font-[600]">{o.discount ? <><s className="mr-2 text-[1.1rem] text-white/50">{o.fee} €</s>{o.discount} €</> : `${o.fee} €`}</span></p>
          <span className="flex min-h-11 items-center gap-2 font-[500] text-(--c)">Apply<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="size-4 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true"><path d="M4 10h11M11 5.5 15.5 10 11 14.5" /></svg></span>
        </div>
      </a>
    </li>
  )
}

export default function ProgrammePage({ id, nav }) {
  const p = PROGRAMMES[id], root = useRef(), skip = useRef(), free = places(), others = Object.entries(PROGRAMMES).filter(([k]) => k !== id)
  const shots = [[p.photo, ...p.f, 1.1], ...WAY]
  // The skip button, shown from the first step until the dive: straight to the open opportunities, without running through the film.
  // The film learns of a jump through scroll.leap. Until ProgrammeFilm sets its own, the number of free places stands in: its click
  // already makes the film jump to the opportunities (`toCards`), and leap then goes on to the place it was asked for.
  useEffect(() => {
    const el = root.current, b = skip.current, track = el.querySelector('#journey')
    const mine = () => el.querySelector('.free')?.click()
    if (!scroll.leap) scroll.leap = mine
    let top = 0, tall = 0, on = null
    const look = () => {
      const t = Math.min(1, Math.max(0, (scrollY - top) / Math.max(1, tall - innerHeight))) * SEGS.total, v = t > RISE.a + 0.3 && t < DIVE.a + (DIVE.b - DIVE.a) * 0.2
      if (v !== on) { on = v; b.dataset.on = v ? '1' : '' }
    }
    const size = () => { top = track.getBoundingClientRect().top + scrollY; tall = track.offsetHeight; look() }
    const go = (e) => { const h = el.querySelector('#open-now'); leap(h.getBoundingClientRect().top + scrollY - 24); if (!e.detail) h.focus({ preventScroll: true }) }
    size()
    b.addEventListener('click', go)
    addEventListener('scroll', look, { passive: true })
    addEventListener('resize', size)
    return () => {
      if (scroll.leap === mine) scroll.leap = null
      b.removeEventListener('click', go)
      removeEventListener('scroll', look)
      removeEventListener('resize', size)
    }
  }, [])
  useEffect(() => {
    document.title = `${p.name} in Sousse | ${SITE}`
    const ctx = gsap.context(() => {
      if (reduced()) return
      // the cards come in one after the other, and the ring of each one fills up to its free places
      gsap.from('.card', { opacity: 0, y: 28, duration: 0.7, stagger: 0.07, ease: 'power3.out', scrollTrigger: { trigger: '.cards', start: 'top 80%', once: true } })
      gsap.utils.toArray('.card .left').forEach((c) => gsap.from(c, { strokeDashoffset: c.getAttribute('stroke-dasharray'), duration: 1.2, ease: 'power2.inOut', scrollTrigger: { trigger: c, start: 'top 90%', once: true } }))
    }, root)
    return () => { ctx.revert(); document.title = `${SITE} | Sousse, Tunisia` }
  }, [])
  return (
    <div ref={root} className={`programme text-white ${pass.on ? '' : 'page-in'}`} style={{ '--c': p.color }}>
      <Header nav={nav} show film="journey" />
      <ProgrammeFilm id={id} p={p} shots={shots} free={free}>
        {/* over the last photo of the film, soft and dark */}
        <section className="cards relative z-10 pb-20 pt-[16svh] md:pb-28" aria-labelledby="open-now">
          {/* fixed to the screen; it stands here so the cards come next for the keyboard */}
          <Skip ref={skip} label="Skip to the opportunities" name="Skip to the opportunities" className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-30 -translate-x-1/2 wide:bottom-7 wide:left-auto wide:right-8 wide:translate-x-0" />
          <h2 id="open-now" tabIndex={-1} className="mx-auto max-w-[78rem] px-5 text-[clamp(2.3rem,5vw,4.2rem)] outline-none md:px-10">Open opportunities</h2>
          {/* in one row that slides sideways on a phone, in a grid from a tablet up */}
          <ul data-lenis-prevent-horizontal className="mx-auto mt-8 flex max-w-[78rem] snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] md:mt-12 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-10 lg:grid-cols-3">
            {OPENINGS.map((o, i) => <Opening key={i} o={o} />)}
          </ul>
        </section>
      </ProgrammeFilm>
      <section className="relative z-10 grid md:grid-cols-2" aria-label="Other ways to come">
        {others.map(([k, o]) => (
          <a key={k} href={`#${k}`} className="other group relative block h-[30svh] min-h-[14rem] max-h-[20rem] overflow-hidden text-white" style={{ '--o': o.color }}>
            <Photo name={o.photo} sizes="(min-width: 768px) 50vw, 100vw" className="absolute inset-0 size-full transition-transform duration-700 ease-(--ease-out) group-hover:scale-105" />
            <span className="absolute inset-0 bg-[linear-gradient(to_top,color-mix(in_srgb,var(--o)_74%,var(--color-ink))_0%,color-mix(in_srgb,var(--o)_42%,transparent)_48%,transparent_88%)]" />
            <span className="absolute inset-x-5 bottom-6 md:inset-x-10 md:bottom-8"><span className="block text-[clamp(2rem,3.4vw,3rem)] font-display font-[600] leading-none">{o.name}</span><span className="mt-2 block">{o.stay}</span></span>
          </a>
        ))}
      </section>
    </div>
  )
}
