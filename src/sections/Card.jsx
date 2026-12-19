import { Icon, ICON, Pane } from './parts.jsx'

// One opportunity, in the fewest words (chosen by Selim from three designs, 19 December 2026, after he had called several others crowded): three
// calm lines of pairs, the same on every card, so all of them have the same height. No icons but those of the four benefits.
// The whole card leads to the opportunity: a link lies under its words, and a click on a word is passed on to it. So the JD booklet can be a link of its own.
export default function Card({ o, n }) {
  const money = o.money && <><span className="sr-only">{o.salary ? 'Salary' : 'Fee'}: </span>{o.was && <s className="mr-2 text-white/65">{o.was}</s>}{o.money}</>
  return (
    <li data-key={o.key} className="@container flex">
      <div onClick={(e) => e.target.closest('a, .hint') || e.currentTarget.querySelector('.whole').click()} className="opening come group relative flex w-full cursor-pointer flex-col justify-between gap-5 rounded-[1.25rem] p-5 text-[0.95rem] font-[350] leading-[1.4rem] text-white/95 @[26rem]:p-7" style={{ '--n': n }}>
        <Pane />
        <a href={o.link} target="_blank" rel="noreferrer" aria-label={`Apply: ${o.name}, ${o.provider}, ${o.when}`} className="whole scroll-mb-8" />
        <span className="flex items-start justify-between gap-5">
          <span className="min-w-0"><h3 className="text-[1.6rem] leading-[1.15] text-white">{o.name}</h3><span className="mt-1 block text-white/70">{o.host}</span></span>
          <span className="shrink-0 whitespace-nowrap pt-1.5">{o.available} {o.available === 1 ? 'slot' : 'slots'} left</span>
        </span>
        <span className="flex items-start justify-between gap-5">
          <span className="min-w-0"><span className="block whitespace-nowrap">{o.when}</span><span className="block text-white/70">{o.long}</span></span>
          <span className="whitespace-nowrap @max-[24rem]:hidden">{money}</span>
        </span>
        <span className="flex flex-wrap items-center justify-between gap-x-5 gap-y-4">
          {/* gold when it is provided. The wording comes under the pointer or the finger */}
          <span className="relative flex gap-1">
            {o.gives.map(({ name, how, yes }, i) => (
              <span key={name} tabIndex={-1} className={`hint -my-2 grid h-10 w-9 place-items-center outline-none ${i ? '' : '-ml-2'} ${yes ? 'text-sun' : 'text-white/35'}`}>
                <Icon d={ICON[name]} className="size-[1.45rem] [stroke-width:1.4]" />
                <span className="tip"><span className="text-white/75">{name}: </span>{how.toLowerCase()}</span>
              </span>
            ))}
          </span>
          {/* on a phone the money stands here, as the dates need their line */}
          <span className="flex items-center gap-x-6 gap-y-3 @max-[24rem]:w-full @max-[24rem]:flex-wrap">
            <span className="whitespace-nowrap @[24rem]:hidden">{money}</span>
            {o.jd && <a href={o.jd} target="_blank" rel="noreferrer" className="book">Job description</a>}
            <span aria-hidden="true" className="ml-auto flex items-center gap-2 text-[1rem] font-[500] text-white">Apply<svg viewBox="0 0 20 20" fill="none" stroke="var(--c)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[1.15rem] transition-transform duration-300 ease-(--ease-out) group-hover:translate-x-1.5"><path d="M3 10h13M11 5l5 5-5 5" /></svg></span>
          </span>
        </span>
      </div>
    </li>
  )
}
