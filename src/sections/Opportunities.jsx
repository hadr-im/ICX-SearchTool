import { useEffect, useRef } from 'react'
import { PROGRAMMES } from '../content.js'
import { gsap, reduced } from '../lib.js'
import Photo from '../Photo.jsx'
import Ring from '../Ring.jsx'
export default function Opportunities() {
  const busy = useRef(false), root = useRef()
  useEffect(() => { const ctx = gsap.context(() => { if (matchMedia('(hover: none)').matches) gsap.utils.toArray('.opp').forEach((d) => gsap.timeline({ scrollTrigger: { trigger: d, start: 'top 55%', end: 'bottom 45%', toggleClass: { targets: d, className: 'near' } } })); if (!reduced()) gsap.utils.toArray('.opp .disc').forEach((d, i) => gsap.fromTo(d, { clipPath: 'circle(4% at 50% 50%)' }, { clipPath: 'circle(50% at 50% 50%)', ease: 'power2.inOut', scrollTrigger: { trigger: d, start: `top ${92 - i * 5}%`, end: `center ${62 - i * 5}%`, scrub: 0.4 } })) }, root); return () => ctx.revert() }, [])
  // the lens you choose opens until its photo is the next page
  const enter = (e, id) => { if (e.metaKey || e.ctrlKey || reduced()) return; e.preventDefault(); if (busy.current) return; busy.current = true; const im0 = e.currentTarget.querySelector('img'), b = e.currentTarget.querySelector('.disc').getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2, v = document.createElement('div'), im = im0.cloneNode(); im.className = ''; im.loading = 'eager'; im.sizes = '100vw'; Object.assign(im.style, { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }); v.append(im); const far = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy)); v.style.cssText = `position:fixed;inset:0;z-index:60;clip-path:circle(${b.width / 2}px at ${cx}px ${cy}px)`; document.body.append(v)
    gsap.timeline().fromTo(v, { opacity: 0 }, { opacity: 1, duration: 0.15 }).to(v, { clipPath: `circle(${far}px at ${cx}px ${cy}px)`, duration: 0.75, ease: 'power3.inOut' }, 0.05).add(() => { location.hash = id }).to(v, { opacity: 0, duration: 0.35, delay: 0.12, onComplete: () => v.remove() }) }
  return (
    <section ref={root} id="opportunities" className="overflow-hidden bg-ink py-20 text-white md:py-28"><h2 className="px-5 text-center text-[clamp(2.7rem,7vw,6.4rem)]">Choose how you stay</h2>
      <div className="mx-auto mt-12 grid max-w-[92rem] gap-14 px-5 md:mt-16 md:grid-cols-3 md:gap-[2.5vw] md:px-10">{Object.entries(PROGRAMMES).map(([id, p]) => (
        <a key={id} href={`#${id}`} onClick={(e) => enter(e, id)} className="opp block text-center"><span className="relative mx-auto block aspect-square w-[min(86vw,23rem)] md:w-full"><span className="disc absolute inset-[7.2%] block overflow-hidden rounded-full"><Photo name={p.photo} sizes="(min-width: 768px) 40vw, 110vw" className="size-full" /></span><Ring id={id} /></span>
          <span className="mt-5 block font-display text-[clamp(1.9rem,2.9vw,3rem)] font-[600] leading-none">{p.name}</span><span className="mt-2 block text-sun">{p.stay}</span><span className="mx-auto mt-2 block max-w-[23rem]">{p.line}</span></a>))}</div>
    </section>)
}
