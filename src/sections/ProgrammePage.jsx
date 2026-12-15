import { useEffect, useRef } from 'react'
import { PROGRAMMES, STEPS } from '../content.js'
import { gsap, reduced } from '../lib.js'
import Photo from '../Photo.jsx'
import Ticket from './Ticket.jsx'
export default function ProgrammePage({ id, nav }) {
  const p = PROGRAMMES[id], root = useRef(), others = Object.entries(PROGRAMMES).filter(([k]) => k !== id)
  useEffect(() => { document.title = `${p.name} in Sousse`; const ctx = gsap.context(() => { if (reduced()) return
    gsap.from('h1 .mask > span', { yPercent: 110, duration: 1, stagger: 0.08, ease: 'expo.out', delay: 0.2 }); gsap.to('.cover img', { yPercent: 14, scale: 1.08, ease: 'none', scrollTrigger: { trigger: '.cover', start: 'top top', end: 'bottom top', scrub: true } }); gsap.from('.path', { scaleX: 0, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 75%', end: 'top 25%', scrub: 0.5 } }) }, root)
    return () => { ctx.revert(); document.title = 'Sousse, Tunisia' } }, [])
  return (
    <div ref={root} className="page-in bg-ink text-white">
      <div className="cover relative h-svh min-h-[34rem] overflow-hidden bg-ink text-white"><Photo name={p.photo} eager className="absolute inset-0 size-full" /><div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 via-50% to-ink/45" />
        <header className="relative flex items-center justify-between gap-3 px-5 py-3 md:px-10 md:py-4"><a href="#top" className="flex min-h-11 items-center font-display text-[1.2rem] font-[600]">AIESEC in Hadrumet</a><a href="#opportunities" onClick={(e) => nav(e, 'opportunities')} className="flex min-h-11 items-center text-right underline underline-offset-4">All opportunities</a></header>
        <div className="absolute inset-x-5 bottom-8 md:inset-x-10 md:bottom-12"><h1 className="text-[clamp(3.3rem,11vw,10.5rem)] leading-[0.94]">{p.name.split(' ').map((w) => <span className="mask" key={w}><span>{w}</span></span>)}</h1><div className="mt-5 flex flex-wrap items-end justify-between gap-5"><p className="max-w-[33rem] text-[1.15rem] md:text-[1.35rem]">{p.line}</p><a className="btn btn-white" href="https://aiesec.org/" target="_blank" rel="noreferrer">Browse open roles</a></div></div></div>
      <main>
        <section className="mx-auto grid max-w-[78rem] gap-14 px-5 py-20 md:grid-cols-[1fr_1.25fr] md:gap-24 md:px-10 md:py-32"><dl className="space-y-8">{[['How long', p.stay], ['How much', p.hours]].map(([a, b]) => <div key={a}><dt>{a}</dt><dd className="text-[clamp(1.8rem,3.1vw,2.7rem)] font-display font-[600] leading-tight">{b}</dd></div>)}<div><dt>Who it suits</dt><dd className="mt-1 text-[1.1rem] font-[450]">{p.who}</dd></div></dl>
          <div><h2 className="text-[clamp(2.1rem,4vw,3.5rem)]">What you’ll do</h2><ul className="mt-6 divide-y divide-white/25 text-[1.15rem]">{p.does.map((d) => <li key={d} className="py-4">{d}</li>)}</ul><p className="mt-7 text-[1.3rem] font-[480] leading-snug text-sun">{p.day}</p></div></section>
        <section className="steps bg-[#0c2742] py-20 text-white md:py-28"><div className="mx-auto max-w-[78rem] px-5 md:px-10"><h2 className="text-[clamp(2.3rem,5vw,4.4rem)]">From here to Sousse</h2><div className="path mt-12 hidden h-px origin-left bg-sun md:block" /><ol className="mt-8 grid gap-8 md:grid-cols-4 md:gap-8">{STEPS.map(([a, b], i) => <li key={a}><h3 className="text-[1.25rem] !leading-snug ">{i + 1}. {a}</h3><p className="mt-2">{b}</p></li>)}</ol></div></section>
        <section className="grid md:grid-cols-2" aria-label="Other ways to come">{others.map(([k, o]) => <a key={k} href={`#${k}`} className="group relative block h-[52svh] overflow-hidden text-white"><Photo name={o.photo} sizes="(min-width: 768px) 50vw, 100vw" className="absolute inset-0 size-full" /><span className="absolute inset-0 bg-gradient-to-t from-ink/90 to-transparent" /><span className="absolute inset-x-5 bottom-7 md:inset-x-10"><span className="block text-[clamp(2rem,3.6vw,3.3rem)] font-display font-[600] leading-none underline-offset-8 group-hover:underline">{o.name}</span><span className="mt-2 block">{o.stay}</span></span></a>)}</section>
      </main><Ticket preset={id} />
    </div>)
}
