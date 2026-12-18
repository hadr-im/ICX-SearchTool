import { useEffect, useRef, useState } from 'react'
import { PROGRAMMES } from '../content.js'
import { PHOTOS, src } from '../photos.js'
import { gsap, reduced, ScrollTrigger } from '../lib.js'
import Photo from '../Photo.jsx'
import Ring from '../Ring.jsx'
import { enter as into, warm } from './cover.js'
import { logo } from './CoverWords.jsx'

const LIST = Object.entries(PROGRAMMES)

// Behind the lenses, like the champion select: the photo of the programme you point at, sharp in the middle, soft and dark at the sides.
// The top and bottom are the colour of the page, so the section still melts into the committee above it.
function Backdrop({ cur }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="sticky top-0 h-lvh overflow-hidden">
        {LIST.map(([id, p]) => (
          <div key={id} className={`backdrop absolute inset-0 ${id === cur ? 'on' : ''}`}>
            <img src={src(p.photo, 320)} alt="" loading="lazy" decoding="async" className="soft absolute inset-0 size-full object-cover" style={{ objectPosition: `${PHOTOS[p.photo].fx * 100}% ${PHOTOS[p.photo].fy * 100}%` }} />
            <Photo name={p.photo} alt="" sizes="100vw" className="sharp absolute inset-0 size-full" />
          </div>
        ))}
        <div className="backdrop-shade absolute inset-0" />
      </div>
    </div>
  )
}

export default function Opportunities() {
  const root = useRef(), busy = useRef(false)
  const [cur, setCur] = useState(LIST[0][0]), [hover] = useState(() => matchMedia('(hover: hover) and (pointer: fine)').matches)

  // Which photo is behind: with a mouse the one you point at. In one column, the lens in the middle of the screen.
  // Three in a row on a touch screen: they take turns.
  useEffect(() => {
    if (hover) return
    if (matchMedia('(min-width: 768px)').matches) {
      let n = 0
      const t = setInterval(() => { n = (n + 1) % LIST.length; setCur(LIST[n][0]) }, 5000)
      return () => clearInterval(t)
    }
    const ts = gsap.utils.toArray('.opp', root.current).map((el, i) => ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onToggle: (s) => s.isActive && setCur(LIST[i][0]) }))
    return () => ts.forEach((t) => t.kill())
  }, [hover])

  // Each mark is drawn along its own orbit, from the tail at the bottom round to the dot and on, then its name rises
  useEffect(() => {
    if (reduced()) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.opp').forEach((el, i) => {
        const mark = el.querySelector('.mark'), wide = innerWidth >= 768
        gsap.timeline({ scrollTrigger: { trigger: mark, start: 'top 80%', once: true }, delay: wide ? i * 0.14 : 0 })
          .fromTo(mark, { '--turn': '-40deg' }, { '--turn': '360deg', duration: 1.25, ease: 'power2.inOut', onComplete: () => mark.classList.add('done') })
          .from(el.querySelector('.name'), { yPercent: 105, duration: 0.8, ease: 'expo.out' }, 0.5)
          .from(el.querySelector('.about'), { opacity: 0, y: 14, duration: 0.6, ease: 'power2.out' }, 0.75)
      })
    }, root)
    return () => ctx.revert()
  }, [])

  // The way into a programme is made ready a screen before the lenses arrive, so a click starts at once
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && (warm(), io.disconnect()), { rootMargin: '100% 0px' })
    io.observe(root.current)
    return () => io.disconnect()
  }, [])

  const enter = (e, id) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || reduced()) return
    e.preventDefault()
    if (busy.current) return
    busy.current = true
    into(e.currentTarget, id, () => { location.hash = id })
  }

  return (
    <section ref={root} id="opportunities" className="relative overflow-clip bg-ink pb-28 pt-20 text-white md:flex md:min-h-svh md:flex-col md:justify-center md:py-24">
      <Backdrop cur={cur} />
      <h2 className="relative px-5 text-center text-[clamp(2.7rem,7vw,6.4rem)] [text-shadow:0_2px_30px_rgb(7_24_43/0.6)]">Choose how you stay</h2>
      <ul className="relative mx-auto mt-12 grid w-full max-w-[84rem] gap-20 px-5 md:mt-12 md:grid-cols-3 md:gap-[3vw] md:px-10">
        {LIST.map(([id, p]) => (
          <li key={id}>
            <a href={`#${id}`} onClick={(e) => enter(e, id)} onPointerEnter={(e) => e.pointerType === 'mouse' && setCur(id)} onFocus={() => setCur(id)} className={`opp block text-center [--lens:min(80vw,22rem)] [--mark:calc(var(--lens)*0.5)] md:[--lens:min(28vw,26rem,max(17rem,39svh))] ${!hover && cur === id ? 'near' : ''}`} style={{ '--c': p.color }}>
              <span className="lens relative mx-auto block aspect-square w-(--lens)">
                <span className="glass absolute inset-[7.2%] block overflow-hidden rounded-full">
                  <Photo name={p.photo} sizes="(min-width: 768px) 30vw, 90vw" className="size-full" />
                  <span className="veil absolute inset-0 bg-ink/80" />
                </span>
                <Ring id={id} />
                <img src={logo(id, 'mark')} alt="" width="676" height="685" className="mark absolute inset-0 m-auto w-[52%]" />
              </span>
              {/* the round mark is 676 units wide in every logo. w keeps the name at its true size beside it */}
              <span className="mx-auto mt-5 flex h-[calc(var(--mark)*0.512)] items-end justify-center overflow-hidden">
                <img src={logo(id, 'name')} alt={p.name} width={p.w} height="340" className="name h-auto max-w-none" style={{ width: `calc(${p.w} / 676 * var(--mark))` }} />
              </span>
              <span className="about mt-5 block font-display text-[1.5rem] font-[600] leading-tight [text-shadow:0_1px_16px_rgb(7_24_43/0.8)]">{p.stay}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
