// Start date and end date, as two plain text buttons with one calendar in the manner of the cards. It opens at the first month in which
// something starts (or ends), so nobody looks for it month after month. An end before the start cannot be picked.
import { useEffect, useId, useRef, useState } from 'react'
import { Icon, ICON, Pane } from './parts.jsx'

const iso = (d) => d.toISOString().slice(0, 10)
const utc = (s) => new Date(`${s}T00:00Z`)
const plus = (s, n) => { const d = utc(s); d.setUTCDate(d.getUTCDate() + n); return iso(d) }
const months = (s, n) => { const d = utc(s), day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate())); return iso(d) }
const say = (s, o) => utc(s).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o })
const weekday = (s) => (utc(s).getUTCDay() + 6) % 7 // 0 is Monday
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const KINDS = { from: { name: 'start date', short: 'Start', key: 'start' }, to: { name: 'end date', short: 'End', key: 'end' } }

function Calendar({ kind, when, rows, onPick, onClose }) {
  const first = rows.map((o) => o[KINDS[kind].key]).sort()[0], least = kind === 'to' ? when.from : ''
  const [at, setAt] = useState(when[kind] || least || first) // the day the keyboard is on. Its month is the one on show
  const box = useRef(), moved = useRef(true)
  const start = `${at.slice(0, 8)}01`, from = plus(start, -weekday(start)), size = Math.ceil((weekday(start) + +plus(months(start, 1), -1).slice(8)) / 7) * 7
  useEffect(() => { if (moved.current) box.current.querySelector('[tabindex="0"]')?.focus({ preventScroll: true }); moved.current = false }, [at])
  const show = (d) => setAt(d < least ? least : d), go = (d) => { moved.current = true; show(d) }
  const keys = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); onClose(true); return }
    if (!e.target.dataset.day) return
    const to = { ArrowLeft: () => plus(at, -1), ArrowRight: () => plus(at, 1), ArrowUp: () => plus(at, -7), ArrowDown: () => plus(at, 7), Home: () => plus(at, -weekday(at)), End: () => plus(at, 6 - weekday(at)), PageUp: () => months(at, -1), PageDown: () => months(at, 1) }[e.key]
    if (to) { e.preventDefault(); e.stopPropagation(); go(to()) }
  }
  return (
    <div ref={box} role="dialog" aria-label={`Pick the ${KINDS[kind].name}`} onKeyDown={keys} className="calendar relative z-20 mt-2 rounded-[1.25rem] p-4 [text-shadow:none] max-sm:col-span-full sm:absolute sm:left-0 sm:top-full sm:w-[20rem]">
      <Pane />
      <div className="relative flex items-center justify-between">
        <button type="button" aria-label="Month before" disabled={at.slice(0, 7) <= least.slice(0, 7)} onClick={() => show(months(at, -1))} className="step grid size-11 place-items-center text-sun"><Icon d={ICON.left} className="size-5" /></button>
        <p aria-live="polite" className="font-display text-[1.25rem] font-[600] leading-none">{say(at, { month: 'long', year: 'numeric' })}</p>
        <button type="button" aria-label="Month after" onClick={() => show(months(at, 1))} className="step grid size-11 place-items-center text-sun"><Icon d={ICON.right} className="size-5" /></button>
      </div>
      <div className="relative mt-1 grid grid-cols-7 text-center text-[0.95rem]">
        {WEEK.map((d) => <span key={d} className="pb-1 text-[0.8rem] text-white/75"><abbr title={d} className="no-underline">{d.slice(0, 2)}</abbr></span>)}
        {Array.from({ length: size }, (_, i) => {
          const d = plus(from, i), mine = d === when[kind], end = d === when.from || d === when.to
          if (d.slice(0, 7) !== at.slice(0, 7)) return <span key={d} />
          return (
            <button key={d} type="button" data-day={d} tabIndex={d === at ? 0 : -1} disabled={d < least} aria-pressed={mine} onClick={() => onPick(d)}
              aria-label={say(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
              data-end={end ? '1' : undefined} data-in={when.from && when.to && d > when.from && d < when.to ? '1' : undefined} className="date relative grid h-10 place-items-center tabular-nums">
              <span className="num grid size-9 place-items-center rounded-md">{+d.slice(8)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function Dates({ when, rows, onChange }) {
  const [open, setOpen] = useState(null), root = useRef(), id = useId(), buttons = useRef({})
  const close = (focus) => { if (focus) buttons.current[open]?.focus({ preventScroll: true }); setOpen(null) }
  useEffect(() => {
    if (!open) return
    const away = (e) => { if (!root.current.contains(e.target)) setOpen(null) }
    addEventListener('pointerdown', away)
    return () => removeEventListener('pointerdown', away)
  }, [open])
  return (
    <div ref={root} role="group" aria-label="Dates" className="relative mt-4 min-w-0 low:mt-2 tight:mt-1 self-start">
      {Object.entries(KINDS).map(([k, { name, short }]) => (
        <div key={k} className="flex min-h-10 items-center max-xl:min-h-11 low:min-h-8 tight:min-h-7">
          <button ref={(n) => { buttons.current[k] = n }} type="button" aria-expanded={open === k} aria-controls={id} onClick={() => setOpen(open === k ? null : k)} className="pick flex min-h-10 items-center gap-2.5 text-left max-xl:min-h-11 low:min-h-8 tight:min-h-7">
            <Icon d={ICON.dates} className="-ml-0.5 size-[1.35rem] shrink-0 text-sun" />
            <span className="whitespace-nowrap">{when[k] ? <><span className="text-white/80">{short} </span>{say(when[k], { day: 'numeric', month: 'short', year: 'numeric' })}</> : `Pick ${name}`}</span>
          </button>
          {when[k] && <button type="button" aria-label={`Remove the ${name}`} onClick={() => { onChange(k, ''); buttons.current[k].focus({ preventScroll: true }) }} className="-mr-2 grid h-10 w-8 shrink-0 place-items-center text-white/80 hover:text-white max-xl:size-11"><Icon d={ICON.close} className="size-4" /></button>}
        </div>
      ))}
      <div id={id}>{open && <Calendar key={open} kind={open} when={when} rows={rows} onPick={(d) => { onChange(open, d); close(true) }} onClose={close} />}</div>
    </div>
  )
}
