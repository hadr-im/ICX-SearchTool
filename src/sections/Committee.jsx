import { useEffect, useRef } from 'react'
import { gsap, reduced } from '../lib.js'
import Photo from '../Photo.jsx'
const NAMES = ['Hadrumetum', 'Hunericopolis', 'Justinianopolis', 'Susa', 'Sousse']
// Three thousand years of names pass through the sky over the same rooftops
export default function Committee() {
  const root = useRef()
  useEffect(() => {
    const ctx = gsap.context(() => { if (reduced()) return
      const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.names', start: 'top top', end: 'bottom bottom', scrub: 0.5 } })
      tl.fromTo('.names img', { scale: 1 }, { scale: 1.16, duration: NAMES.length }, 0)
      gsap.utils.toArray('.nm').forEach((n, i) => { if (i) tl.fromTo(n, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.35, ease: 'power2.out' }, i - 0.05); if (i < NAMES.length - 1) tl.to(n, { yPercent: -60, opacity: 0, duration: 0.28, ease: 'power2.in' }, i + 0.66) }) }, root)
    return () => ctx.revert()
  }, [])
  return (
    <section ref={root} id="committee" className="bg-ink text-white">
      <div className="names relative h-[320svh] bg-ink motion-reduce:h-svh"><div className="sticky top-0 h-svh overflow-hidden text-center text-white">
        <Photo name="roofs" className="absolute inset-0 size-full" /><div className="absolute inset-x-0 top-0 h-2/3 bg-gradient-to-b from-ink/50 to-transparent" />
        <p className="absolute inset-x-5 top-[13svh] mx-auto max-w-[34rem] text-[1.1rem] md:text-[1.3rem]">People have been arriving here for almost three thousand years, and the city has changed its name each time.</p>
        <div className="absolute inset-x-0 top-[31svh] h-[14vw]">{NAMES.map((n, i) => <p key={n} className={`nm absolute inset-x-0 text-[clamp(2.5rem,11vw,11.5rem)] font-display font-[600] leading-none tracking-[-0.02em] ${i ? 'motion-reduce:hidden' : ''}`}>{n}</p>)}</div>
      </div></div>
      <div className="mx-auto grid max-w-[78rem] gap-8 px-5 py-24 md:grid-cols-[1.1fr_1fr] md:gap-20 md:px-10 md:py-36">
        <h2 className="text-[clamp(2.4rem,5vw,4.6rem)]">We kept the oldest name</h2>
        <div className="space-y-5 text-[1.08rem] md:text-[1.18rem]"><p>We’re AIESEC in Hadrumet, the local committee in Sousse. We’re students, we live here, and we bring people from around the world to volunteer, intern and teach in our city.</p><p>AIESEC is run by young people in more than 100 countries. Here, that means you have a team in Sousse before you even pack: people to prepare you, help you settle in and show you where to eat.</p></div>
      </div>
    </section>)
}
