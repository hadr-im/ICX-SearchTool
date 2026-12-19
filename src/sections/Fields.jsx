// Two fields of the sidebar of the opportunities: a dropdown, plain words with an arrow that turn gold (Selim), and a range with two ends
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Icon, ICON, Pane } from './parts.jsx'

// All options lie open in two columns, so nobody scrolls inside a small box while the page scrolls around it.
// options: [name, does something match it]. Picking the chosen one again takes it off.
export function Choose({ label, hint, value, options, onChange }) {
  const [open, setOpen] = useState(false), [up, setUp] = useState(false), root = useRef(), button = useRef(), list = useRef(), id = useId()
  const close = () => { setOpen(false); button.current.focus({ preventScroll: true }) }
  useLayoutEffect(() => {
    if (!open) return
    const l = list.current, b = root.current.getBoundingClientRect(), h = l.offsetHeight + 34 // above the name of the field
    setUp(getComputedStyle(l).position === 'absolute' && b.bottom + h > innerHeight && b.top - h > (parseFloat(getComputedStyle(l).getPropertyValue('--head')) || 72))
    ;(l.querySelector('[aria-selected="true"]') || l.querySelector('[role="option"]')).focus({ preventScroll: true })
    const away = (e) => { if (!root.current.contains(e.target)) setOpen(false) }
    addEventListener('pointerdown', away)
    return () => removeEventListener('pointerdown', away)
  }, [open])
  const keys = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(); return }
    if (e.key === 'Tab') { setOpen(false); return }
    const all = [...list.current.querySelectorAll('[role="option"]')], i = all.indexOf(document.activeElement), across = getComputedStyle(list.current.lastChild).gridTemplateColumns.split(' ').length
    let to = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - across, ArrowDown: i + across, Home: 0, End: all.length - 1 }[e.key]
    if (to === undefined && /^\p{L}$/u.test(e.key)) { to = [...all.keys()].map((k) => (i + 1 + k) % all.length).find((k) => all[k].textContent.toLowerCase().startsWith(e.key.toLowerCase())); if (to === undefined) return }
    if (to === undefined) return
    e.preventDefault(); e.stopPropagation()
    all[to]?.focus({ preventScroll: true })
  }
  return (
    <div ref={root} className="relative">
      <div className="flex items-center">
        <button ref={button} type="button" aria-haspopup="listbox" aria-expanded={open} aria-controls={id} aria-label={value ? `${label}: ${value}` : hint} onClick={() => setOpen(!open)} data-open={open ? '1' : undefined} className="pick flex min-h-10 min-w-0 items-center gap-2 text-left data-open:text-sun max-xl:min-h-11 low:min-h-8 tight:min-h-7">
          <span className="truncate">{value || hint}</span>
          <Icon d={ICON.down} className={`size-5 shrink-0 text-sun transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </button>
        {value && <button type="button" aria-label={`Remove ${value}`} onClick={() => { onChange(''); button.current.focus({ preventScroll: true }) }} className="-mr-2 ml-1 grid h-10 w-8 shrink-0 place-items-center text-white/80 hover:text-white max-xl:size-11"><Icon d={ICON.close} className="size-4" /></button>}
      </div>
      {open && (
        <div ref={list} id={id} role="listbox" aria-label={label} onKeyDown={keys} data-up={up ? '1' : undefined} className={`calendar z-20 rounded-[1.25rem] p-2.5 [text-shadow:none] max-sm:relative max-sm:mt-2 sm:absolute sm:w-[21.5rem] sm:max-xl:right-0 xl:left-0 ${up ? 'sm:bottom-full sm:mb-7' : 'sm:top-full sm:mt-2'}`}>
          <Pane />
          <div role="presentation" className="relative grid grid-cols-[repeat(auto-fit,minmax(7.2rem,1fr))]">
            {options.map(([v, some]) => <button key={v} type="button" role="option" tabIndex={-1} aria-selected={v === value} onClick={() => { onChange(v === value ? '' : v); close() }} className={`option min-h-9 rounded-md px-3 text-left leading-tight max-xl:min-h-11 max-sm:px-2 max-sm:text-[0.9rem] ${some || v === value ? '' : 'text-white/65'}`}>{v}</button>)}
          </div>
        </div>
      )}
    </div>
  )
}

// A range with two ends on one thin line, each with its number above it. Two real sliders lie over each other, so the keyboard and a screen
// reader can use it. One end pushes the other along, or they would be stuck where they meet
export function Range({ names, min, max, step, value: [lo, hi], say, onChange }) {
  const at = (v) => (v - min) / (max - min), x = (v) => `calc(0.8rem + ${at(v)} * (100% - 1.6rem))` // the middle of a dot
  const slider = (name, v, put, front) => <input type="range" aria-label={name} aria-valuetext={say(v)} min={min} max={max} step={step} value={v} onChange={(e) => put(+e.target.value)} className={front ? 'z-2' : 'z-1'} />
  // two numbers close to each other make room, and where the ends meet there is only one
  const number = (v, side) => <span className="absolute top-0 tabular-nums" style={{ left: x(v), transform: `translateX(calc(-50% + ${side} * max(0px, (2.4rem - ${at(hi) - at(lo)} * (100cqw - 1.6rem)) / 2)))` }}>{v}</span>
  return (
    <div className="range relative mt-2.5 h-[3.2rem] leading-[1.35rem]" data-lenis-prevent-touch="">
      <span aria-hidden="true">{lo === hi ? <span className="absolute top-0 -translate-x-1/2 tabular-nums" style={{ left: x(lo) }}>{lo}</span> : <>{number(lo, -1)}{number(hi, 1)}</>}</span>
      <span aria-hidden="true" className="absolute inset-x-[0.8rem] top-[2.2rem] h-px bg-white/35"><span className="absolute inset-y-0 bg-sun" style={{ left: `${at(lo) * 100}%`, right: `${(1 - at(hi)) * 100}%` }} /></span>
      {slider(names[0], lo, (v) => onChange([v, Math.max(v, hi)]), at(lo) > 0.5)}
      {slider(names[1], hi, (v) => onChange([Math.min(v, lo), v]), at(lo) <= 0.5)}
    </div>
  )
}
