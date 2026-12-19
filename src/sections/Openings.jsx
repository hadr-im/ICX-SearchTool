// The open opportunities of a programme: a search, a few filters, and the cards, plain frosted glass over the last photo of the film
// (src/stage/glass.js). A card says only what somebody needs to choose. Selim found the first ones, with a gold lens on each, over-designed.
import { useDeferredValue, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CURRENCY, PROJECTS, SHORT } from '../content.js'
import { inRange, load, openNow, useOpenings, wages } from '../openings.js'
import { SEGS } from '../stage/journey.js'
import { reduced } from '../lib.js'
import Dates from './Dates.jsx'
import { Choose, Range } from './Fields.jsx'
import { Icon, ICON, Pane } from './parts.jsx'

// The section lies over the end of the film and stands still there for this long, in screens: from the last step on, unseen until the dive is almost over
export const OVER = 1.2

// ---------- a row of the sheet, in plain words ----------
const on = (d) => new Date(`${d}T12:00`)
const day = (d, year) => on(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(year && { year: 'numeric' }) })
const dates = (a, b) => `${day(a, a.slice(0, 4) !== b.slice(0, 4))} – ${day(b, true)}`
const month = (d) => on(d).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
// What comes with it, as [what, how, is it provided]: the same four on every card, so they can be compared. On the card the icon says what,
// and one of four wordings says how (Selim): provided and covered, provided and not covered, provided, not provided. An empty cell counts as not provided.
const given = (text) => { const v = (text || '').split(' - ')[0]; return !v || /^(not?\b|0)/i.test(v) ? ['Not provided', false] : [/not covered/i.test(v) ? 'Provided and not covered' : /covered/i.test(v) ? 'Provided and covered' : 'Provided', true] }
// The sheet gives a number for the meals: "2 meal(s)". Without any it says 0 (Selim)
const meals = (v) => { const n = parseInt(v, 10) || 0; return !n && /^provided/i.test(v) ? given(v) : [`${n} meal${n === 1 ? '' : 's'} per day`, n > 0] }
const extras = (o, id) => [
  ['Accommodation', ...given(id === 'global-volunteer' ? 'Provided & Covered' : o.accommodation)], // always so for Global Volunteer (Selim)
  ['Transportation', ...given(o.transport)],
  ['Meals', ...meals(o.food)],
  ['Computer', ...given(o.computer)],
]

// ---------- the rows of a programme and its filters (Selim): the benefits, then the project for Global Volunteer, the salary and the duration for the others ----------
const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '') // the sheet writes "Scale Up!"
const weeks = (o) => Math.round((on(o.end) - on(o.start)) / 6048e5)
const pay = (v) => `${v} ${CURRENCY}`
// "Scale Up! [4 weeks]" has its length in the title. The titles of Talent and Teacher have none, there it comes from the dates
const lasts = (o, said) => { const n = parseInt(said, 10) || weeks(o); return said && !/^\d+ weeks?$/i.test(said) ? said : n > 0 ? `${n} week${n === 1 ? '' : 's'}` : '' }
const sheet = (id) => {
  const gv = id === 'global-volunteer', now = openNow(id), rows = (now || []).map((o, i) => {
    const [, name, said = ''] = o.project.match(/^(.*?)\s*(?:\[(.+)\])?$/), length = lasts(o, said), gives = extras(o, id)
    return { ...o, key: o.id ?? i, name, length, gives, has: [...gives.filter(([, , yes]) => yes).map(([k]) => k), ...(/flexible/i.test(o.dates) ? ['Flexible dates'] : [])], jd: /^https?:/i.test(o.jd) ? o.jd : '', words: [name, o.provider, length, month(o.start), month(o.end)].join(' ').toLowerCase() }
  })
  const groups = [
    { id: 'gives', title: 'Benefits', every: true, options: [...(gv ? ['Transportation', 'Meals', 'Computer'] : ['Accommodation', 'Meals', 'Transportation', 'Computer']), 'Flexible dates'], fits: (o, v) => o.has.includes(v) },
    gv ? { id: 'project', title: 'Project', options: PROJECTS, fits: (o, v) => plain(o.name) === plain(v) } : { id: 'length', title: 'Duration', options: ['Short term', 'Mid term'], fits: (o, v) => (weeks(o) > SHORT) === (v === 'Mid term') },
  ]
  return { rows, groups, pays: wages(rows), known: !!now }
}
// Inside a group one match is enough, but whoever ticks two things that are provided wants both
const passes = (o, picked, groups) => groups.every((g) => { const l = picked[g.id]; return !l?.length || (g.every ? l.every((v) => g.fits(o, v)) : l.some((v) => g.fits(o, v))) })
const says = (o, query) => query.toLowerCase().split(/\s+/).every((w) => o.words.includes(w))
const paid = (o, wage) => !wage || (inRange(o) && o.salary >= wage[0] && o.salary <= wage[1]) // null: the whole range
// The stay has to lie between the two dates
const between = (o, from, to) => (!from || o.start >= from) && (!to || o.end <= to)

// One fact of a card behind its icon
const Fact = ({ icon, title, off, className = '', children }) => <span title={title} className={`flex min-w-0 items-center gap-2.5 ${off ? 'text-white/65' : ''} ${className}`}><Icon d={ICON[icon]} className={`-ml-0.5 size-5 shrink-0 [stroke-width:1.4] ${off ? 'text-white/50' : 'text-sun/90'}`} /><span>{children}</span></span>

// Quiet on purpose: only the name and "Apply" stand out, the facts are light and small (Selim found the first version crowded and its text too strong).
// Every line of a card has the same height and the same distance to the next one. The second column fits the longest wording, or it would break into two lines.
// The whole card leads to the opportunity: a link lies under its words, and a click on a word is passed on to it. So the JD booklet can be a link of its own.
function Card({ o, n }) {
  const left = o.available, flexible = o.has.includes('Flexible dates') && <Fact icon="Flexible dates" className={o.salary ? '' : 'col-span-full @[30.5rem]:col-span-1'}>Flexible dates</Fact>
  return (
    <li data-key={o.key} className="@container flex">
      <div onClick={(e) => e.target.closest('a') || e.currentTarget.querySelector('.whole').click()} className="opening come group relative flex w-full cursor-pointer flex-col rounded-[1.25rem] p-5 text-[0.94rem] font-[350] leading-[1.35rem] text-white/90 @[34rem]:px-7" style={{ '--n': n }}>
        <Pane />
        <a href={o.link} target="_blank" rel="noreferrer" aria-label={`Apply: ${o.name}, ${o.provider}, ${dates(o.start, o.end)}`} className="whole scroll-mb-8 scroll-mt-28" />
        <span className="flex items-start justify-between gap-4">
          <h3 className="text-[1.6rem] text-white @md:text-[1.7rem]">{o.name}</h3>
          <Fact icon="slots" className="mt-1 shrink-0">{left} {left === 1 ? 'slot' : 'slots'} left</Fact>
        </span>
        <span className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3.5 @[30.5rem]:grid-cols-[1fr_14.2rem]">
          <Fact icon="dates" className={`col-span-full ${o.salary || flexible ? '@[30.5rem]:col-span-1 @[30.5rem]:whitespace-nowrap' : ''}`}>{dates(o.start, o.end)}</Fact>
          {!o.salary && flexible}
          <Fact icon="host" className={o.salary ? '@[30.5rem]:order-2' : ''}>{[o.provider, !/^open$/i.test(o.status) && o.status].filter(Boolean).join(', ')}</Fact>
          {o.length ? <Fact icon="length" className={o.salary ? '@[30.5rem]:order-1' : ''}>{o.length}</Fact> : <span />}
          {o.salary && <Fact icon="salary" title="Salary" className="col-span-full @[30.5rem]:order-2 @[30.5rem]:col-span-1"><span className="sr-only">Salary: </span>{o.unit ? `${o.salary} ${o.unit}` : `${pay(o.salary)} per month`}</Fact>}
          {o.gives.map(([k, how, yes]) => <Fact key={k} icon={k} title={k} off={!yes} className="col-span-full @[30.5rem]:order-3 @[30.5rem]:col-span-1"><span className="sr-only">{k}: </span>{how}</Fact>)}
        </span>
        <span className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3.5 pt-3.5">
          {o.salary && flexible}
          {/* Global Talent and Global Teacher have no fee */}
          {o.fee != null && <Fact icon="fee" title="Fee"><span className="sr-only">Fee: </span>{o.discount ? <><s className="mr-2 text-white/70">{o.fee} €</s>{o.discount} €</> : `${o.fee} €`}</Fact>}
          {/* a quiet link, on a phone in a line of its own */}
          {o.jd && <span className="flex items-center gap-2.5 max-sm:order-first max-sm:w-full"><Icon d={ICON.booklet} className="-ml-0.5 size-5 shrink-0 text-sun/90 [stroke-width:1.4]" /><a href={o.jd} target="_blank" rel="noreferrer" className="book">Job description</a></span>}
          <span aria-hidden="true" className="ml-auto flex items-center gap-2 text-[1rem] font-[500] text-white">Apply<svg viewBox="0 0 20 20" fill="none" stroke="var(--c)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-[1.15rem] transition-transform duration-300 ease-(--ease-out) group-hover:translate-x-1.5"><path d="M3 10h13M11 5l5 5-5 5" /></svg></span>
        </span>
      </div>
    </li>
  )
}

const NONE = { from: '', to: '' }

export default function Openings({ id: programme }) {
  const data = useOpenings(), { rows, groups, pays, known } = useMemo(() => sheet(programme), [programme, data])
  const [query, setQuery] = useState(''), [when, setWhen] = useState(NONE), [picked, setPicked] = useState({}), [wage, setWage] = useState(null), [open, setOpen] = useState(false)
  const list = useRef(), was = useRef(null), id = useId(), words = useDeferredValue(query.trim())
  const found = useMemo(() => rows.filter((o) => says(o, words) && between(o, when.from, when.to) && paid(o, wage)), [rows, words, when, wage]), shown = useMemo(() => found.filter((o) => passes(o, picked, groups)), [found, picked, groups])
  const used = Object.values(picked).reduce((n, l) => n + l.length, 0) + !!when.from + !!when.to + !!wage

  // The cards that stay glide to their new place, those that come back fade in
  const before = () => { was.current = new Map([...list.current.children].map((n) => [n.dataset.key, n.getBoundingClientRect()])) }
  useLayoutEffect(() => {
    const old = was.current
    was.current = null
    if (!old || reduced()) return
    for (const n of list.current.children) {
      const a = old.get(n.dataset.key), b = n.getBoundingClientRect()
      if (!a) n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: 'ease-out' })
      else if (a.left !== b.left || a.top !== b.top) n.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(0.23,1,0.32,1)' })
    }
  }, [shown])
  const search = (v) => { before(); setQuery(v) }
  const tick = (g, v) => { before(); setPicked((p) => { const l = p[g.id] || []; return { ...p, [g.id]: l.includes(v) ? l.filter((x) => x !== v) : [...l, v] } }) }
  const date = (k, v) => { before(); setWhen((w) => ({ ...w, [k]: v, ...(k === 'from' && w.to && v > w.to ? { to: '' } : {}) })) } // a start after the end takes the end away
  const choose = (g, v) => { before(); setPicked((p) => ({ ...p, [g.id]: v ? [v] : [] })) }
  const range = (v) => { before(); setWage(v[0] > pays.min || v[1] < pays.max ? v : null) }
  const clear = () => { before(); setPicked({}); setWage(null); setWhen(NONE); setQuery('') }
  const count = known ? `${shown.length} ${shown.length === 1 ? 'opportunity' : 'opportunities'}` : ''

  const some = (g, v) => found.some((o) => passes(o, picked, g.every ? groups : groups.filter((x) => x !== g)) && g.fits(o, v)) // would it leave anything
  const boxes = (g) => (
    <fieldset className="mt-6 min-w-0 low:mt-4 min-[380px]:max-sm:grid min-[380px]:max-sm:grid-cols-[auto_1fr] min-[380px]:max-sm:gap-x-4">
      <legend className="text-[0.95rem]">{g.title}</legend>
      {g.options.map((v) => {
        const checked = !!picked[g.id]?.includes(v)
        return (
          <label key={v} className={`choice flex min-h-10 low:min-h-8 cursor-pointer items-center gap-2.5 max-xl:min-h-11 max-sm:gap-2 ${checked || some(g, v) ? '' : 'opacity-55'}`}>
            <input type="checkbox" checked={checked} onChange={() => tick(g, v)} className="sr-only" />
            <span className="tick" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="m3.5 8.4 3 3 6-6.6" /></svg></span>
            {/* the icons of the cards, with their names */}
            {ICON[v] && <Icon d={ICON[v]} className="-mr-0.5 size-5 shrink-0 text-sun" />}
            <span className="min-w-0 leading-tight max-sm:text-[0.9rem]">{v}</span>
          </label>
        )
      })}
    </fieldset>
  )

  return (
    <div className="openings pointer-events-none relative z-10" style={{ marginTop: `${-(1 + OVER) * 100}svh` }}>
      <div id="open-now-at" className="absolute" style={{ top: `${OVER * 100}svh` }} />
      <section aria-labelledby="open-now" className="sticky top-0 min-h-svh pb-24 pt-[clamp(5.6rem,12svh,7.5rem)] md:pb-28">
        <div className="clearing tugged mx-auto max-w-[92rem] px-5 md:px-10">
          <div className="gap-x-10 xl:flex xl:items-end xl:justify-between">
            <div className="come">
              <h2 id="open-now" tabIndex={-1} className="text-[clamp(2.3rem,4.4vw,3.9rem)] outline-none [text-shadow:0_2px_26px_rgb(4_14_20/0.6)]">Open opportunities</h2>
            </div>
            <output htmlFor={`${id}q`} aria-live="polite" className="sr-only">{count}</output>
            <div role="search" className="come mt-5 flex items-center gap-3 xl:mb-1.5 xl:mt-0 xl:w-[25rem]" style={{ '--n': 1 }}>
              <div className="seek relative flex h-13 min-w-0 grow items-center rounded-full pl-5 pr-3">
                <Pane />
                <label htmlFor={`${id}q`} className="relative cursor-text text-white/85"><span className="sr-only">Search the opportunities</span><Icon d={ICON.search} className="size-[1.35rem]" /></label>
                <input id={`${id}q`} type="search" value={query} onChange={(e) => search(e.target.value)} placeholder="Project, host or month" autoComplete="off" enterKeyHint="search" className="relative h-full min-w-0 grow bg-transparent pl-3 text-[1rem] text-white caret-sun outline-none placeholder:text-white/80" />
                {query && <button type="button" onClick={() => search('')} aria-label="Clear the search" className="relative -mr-1 grid size-11 shrink-0 place-items-center text-white/85 hover:text-white"><Icon d={ICON.close} className="size-5" /></button>}
              </div>
              <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={`${id}f`} className="relative grid size-13 shrink-0 place-items-center rounded-full xl:hidden">
                <Pane />
                <span className="sr-only">Filters</span>
                <Icon d={open ? ICON.close : ICON.sliders} className="relative size-6" />
                {used > 0 && <span className="absolute -right-0.5 -top-0.5 grid size-5 place-items-center rounded-full bg-sun text-[0.75rem] font-[600] text-ink">{used}</span>}
              </button>
            </div>
          </div>

          <div className="mt-5 grid items-start gap-x-12 xl:mt-10 xl:grid-cols-[12.5rem_1fr]">
            <div id={`${id}f`} data-open={open ? '1' : undefined} className="filters come relative z-20 [text-shadow:0_1px_10px_rgb(4_14_20/0.85)] xl:sticky xl:top-24" style={{ '--n': 2 }}>
              <div className="relative rounded-[1.25rem] max-xl:mb-6 max-xl:p-6">
                <Pane className="xl:hidden" />
                <div className="relative flex min-h-7 items-center justify-between gap-4"><p className="whitespace-nowrap text-[1.05rem] font-[500]">{count}</p>{used > 0 && <button type="button" onClick={clear} className="-my-3 -mr-2 min-h-11 px-2 text-[0.95rem] text-sun underline decoration-sun/50 underline-offset-4 hover:decoration-sun">Clear</button>}</div>
                <div className="relative grid gap-x-8 sm:max-xl:grid-cols-3">
                  <Dates when={when} rows={rows} onChange={date} />
                  {boxes(groups[0])}
                  <div className="min-w-0">
                    {programme === 'global-volunteer' ? (
                      <div className="mt-6 low:mt-4">
                        <p className="text-[0.95rem]">{groups[1].title}</p>
                        <Choose label="Project" hint="Choose project" value={picked.project?.[0] || ''} options={groups[1].options.map((v) => [v, some(groups[1], v)])} onChange={(v) => choose(groups[1], v)} />
                      </div>
                    ) : <>
                      {pays && <div role="group" aria-label="Salary range" className="mt-6 low:mt-4">
                        <p className="text-[0.95rem]">Salary range <span className="text-white/75">in {CURRENCY}</span></p>
                        <Range names={['Lowest salary', 'Highest salary']} {...pays} value={wage || [pays.min, pays.max]} say={(v) => `${pay(v)} per month`} onChange={range} />
                      </div>}
                      {boxes(groups[1])}
                    </>}
                  </div>
                </div>
                {/* where the panel opens over the cards, the way back to them */}
                <button type="button" onClick={() => setOpen(false)} className="btn btn-white relative mt-5 w-full [text-shadow:none] sm:w-fit xl:hidden">{shown.length ? `Show ${count}` : 'No opportunities'}</button>
              </div>
            </div>

            <div>
              <ul ref={list} className="grid gap-4 md:grid-cols-2 md:gap-6">
                {shown.map((o, i) => <Card key={o.key} o={o} n={3 + Math.min(i, 6)} />)}
              </ul>
              {!rows.length && (
                <div className="come relative rounded-[1.25rem] p-7" style={{ '--n': 3 }}>
                  <Pane />
                  <p className="relative font-display text-[1.5rem] font-[600] leading-tight">{known ? 'Nothing is open right now' : data?.failed ? 'The opportunities did not load' : 'One moment'}</p>
                  <p className="relative mt-2 text-white/85">{known ? 'New opportunities appear here as soon as they open.' : data?.failed ? 'Check your connection and try again.' : 'The open opportunities are on their way.'}</p>
                  {!known && data?.failed && <button type="button" onClick={load} className="btn btn-white relative mt-5">Try again</button>}
                </div>
              )}
              {rows.length > 0 && !shown.length && (
                <div className="come relative rounded-[1.25rem] p-7">
                  <Pane />
                  <p className="relative font-display text-[1.5rem] font-[600] leading-tight">Nothing matches that</p>
                  <p className="relative mt-2 text-white/85">Try another word, or take off a filter.</p>
                  <button type="button" onClick={clear} className="btn btn-white relative mt-5">Show all {rows.length}</button>
                </div>
              )}
            </div>
          </div>
        </div>
        <div aria-hidden="true" className="haze" />
      </section>
      <div aria-hidden="true" style={{ height: `${OVER * 100}svh` }} />
    </div>
  )
}

// When the opportunities come: the last photo fills the screen by then
const DIVE = SEGS.find((s) => s.k === 'dive')
export const COME = DIVE.a + (DIVE.b - DIVE.a) * 0.7
