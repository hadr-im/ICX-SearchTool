import { useEffect, useRef } from 'react'
import { PROGRAMMES } from '../content.js'
import { PHOTOS, src, srcSet } from '../photos.js'
import { gsap, reduced } from '../lib.js'
import Photo from '../Photo.jsx'
import Ring from '../Ring.jsx'

// The official logos, each cut into its round mark and its name by scripts/programmes.mjs. Never recolour them.
const LOGOS = import.meta.glob('../assets/programmes/*.webp', { eager: true, import: 'default' })
const logo = (id, part) => LOGOS[`../assets/programmes/${id}-${part}.webp`]

// The photo of the programme opens from its mark until it is the next page
function open(mark, id, done) {
  const b = mark.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const k = PROGRAMMES[id].photo, f = PHOTOS[k], v = document.createElement('div'), im = new Image()
  Object.assign(im, { sizes: '100vw', srcset: srcSet(k), src: src(k, 1920), alt: '' })
  im.style.cssText = `position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${f.fx * 100}% ${f.fy * 100}%`
  v.style.cssText = `position:fixed;inset:0;z-index:60;background:#07182b;clip-path:circle(0px at ${x}px ${y}px)`
  v.append(im)
  document.body.append(v)
  const start = () => gsap.timeline()
    .to(v, { clipPath: `circle(${far}px at ${x}px ${y}px)`, duration: 0.85, ease: 'power3.inOut' })
    .add(done)
    .to(v, { opacity: 0, duration: 0.35, delay: 0.12, onComplete: () => v.remove() })
  Promise.race([im.decode().catch(() => {}), new Promise((r) => setTimeout(r, 700))]).then(start) // never wait long for the photo
}

export default function Opportunities() {
  const root = useRef(), busy = useRef(false)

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

  const enter = (e, id) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || reduced()) return
    e.preventDefault()
    if (busy.current) return
    busy.current = true
    open(e.currentTarget.querySelector('.mark'), id, () => { location.hash = id })
  }

  return (
    <section ref={root} id="opportunities" className="overflow-hidden bg-ink py-20 text-white md:py-24">
      <h2 className="px-5 text-center text-[clamp(2.7rem,7vw,6.4rem)]">Choose how you stay</h2>
      <ul className="mx-auto mt-12 grid max-w-[84rem] gap-20 px-5 md:mt-12 md:grid-cols-3 md:gap-[3vw] md:px-10">
        {Object.entries(PROGRAMMES).map(([id, p]) => (
          <li key={id}>
            <a href={`#${id}`} onClick={(e) => enter(e, id)} className="opp block text-center [--lens:min(80vw,22rem)] [--mark:calc(var(--lens)*0.5)] md:[--lens:min(28vw,26rem,max(17rem,39svh))]" style={{ '--c': p.color }}>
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
              <span className="about mt-6 block">
                <span className="block font-display text-[1.5rem] font-[600] leading-tight">{p.stay}</span>
                <span className="mx-auto mt-2 block max-w-[21rem] text-balance text-[1.05rem] text-white/90">{p.line}</span>
                <span className="more mt-4 inline-block font-[500]">See the programme</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
