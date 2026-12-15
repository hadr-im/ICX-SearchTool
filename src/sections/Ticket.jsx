import { useState } from 'react'
import { PROGRAMMES } from '../content.js'
import { PHOTOS } from '../photos.js'
import Photo from '../Photo.jsx'
const AIRPORT = [['MIR', 'Monastir, 20 km away'], ['NBE', 'Enfidha-Hammamet, about 50 km away'], ['TUN', 'Tunis-Carthage, then 2 h by train']]
export default function Ticket({ preset = 'global-volunteer' }) {
  const [from, setFrom] = useState(''), [to, setTo] = useState('MIR'), [prog, setProg] = useState(preset), p = PROGRAMMES[prog]
  const flights = `https://www.google.com/travel/flights?q=${encodeURIComponent(`Flights to ${to}${from.trim() ? ` from ${from.trim()}` : ''}`)}`, field = 'mt-1.5 block h-13 w-full rounded-lg border border-ink/35 bg-white px-3 text-[1rem]'
  return (
    <footer className="relative overflow-hidden bg-ink text-white">
      <Photo name="dusk" className="absolute inset-x-0 top-0 h-[115svh] w-full" /><div className="absolute inset-x-0 top-0 h-[115svh] bg-gradient-to-b from-ink/45 via-ink/25 via-40% to-ink" />
      <div className="relative mx-auto max-w-[78rem] px-5 pb-8 pt-28 md:px-10 md:pt-40">
        <h2 className="text-[clamp(3rem,9vw,8.4rem)]">See you in Sousse</h2>
        <form onSubmit={(e) => e.preventDefault()} className="mt-10 grid overflow-hidden rounded-2xl bg-white text-ink md:mt-14 md:grid-cols-[1fr_20rem]" aria-label="Plan your trip">
          <div className="p-6 md:p-9"><div className="grid gap-5 sm:grid-cols-2"><label className="text-[0.95rem]">Flying from<input id="from" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="Your city" autoComplete="address-level2" className={`${field} placeholder:text-ink/65`} /></label><label className="text-[0.95rem]">Landing at<select id="to" value={to} onChange={(e) => setTo(e.target.value)} className={field}>{AIRPORT.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></label></div>
            <fieldset className="mt-6"><legend className="text-[0.95rem]">Coming to</legend><div className="mt-2 grid gap-2 sm:grid-cols-3">{Object.entries(PROGRAMMES).map(([id, q]) => <label key={id} className="flex min-h-13 cursor-pointer items-center justify-center rounded-lg border border-ink/35 px-3 font-[480] transition-colors duration-150 has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-sun"><input type="radio" name="programme" className="sr-only" checked={prog === id} onChange={() => setProg(id)} />{q.verb}</label>)}</div></fieldset>
            <div className="mt-7 flex flex-wrap gap-3"><a className="btn btn-door grow sm:grow-0" href={flights} target="_blank" rel="noreferrer">Find flights</a><a className="btn grow text-ink shadow-[inset_0_0_0_1.5px_var(--color-ink)] sm:grow-0" href="https://aiesec.org/" target="_blank" rel="noreferrer">Browse opportunities</a></div></div>
          <div className="flex flex-col justify-between gap-7 bg-sun p-6 md:p-8" aria-live="polite"><div className="flex items-center justify-between gap-3 text-[1.9rem] font-display font-[600] leading-none"><span className="truncate pb-1">{from.trim() || 'You'}</span><svg width="38" height="20" viewBox="0 0 38 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="shrink-0" aria-hidden="true"><path d="M2 20Q19 -6 36 20" strokeDasharray="1 7" /></svg><span>{to}</span></div><dl className="space-y-3"><div><dt className="text-[0.9rem]">Programme</dt><dd className="text-[1.25rem] font-[560]">{p.name}</dd></div><div><dt className="text-[0.9rem]">Your stay</dt><dd className="text-[1.25rem] font-[560]">{p.stay}</dd></div></dl></div>
        </form>
        <div className="mt-16 flex flex-wrap justify-between gap-4 border-t border-white/30 pt-6 text-[0.95rem]"><p>AIESEC in Hadrumet, Sousse, Tunisia</p><a className="underline underline-offset-4" href="https://aiesec.org/" target="_blank" rel="noreferrer">aiesec.org</a></div>
        <details className="mt-4 text-[0.9rem]"><summary className="min-h-11 cursor-pointer py-2.5">Photo credits</summary><ul className="grid gap-x-8 gap-y-1.5 pb-4 pt-2 md:grid-cols-2">{Object.entries(PHOTOS).map(([k, f]) => <li key={k}>{f.alt}. {f.by}, <a className="underline underline-offset-2" href={f.link} target="_blank" rel="noreferrer">{f.lic}</a></li>)}</ul><p className="pb-4">Photos are cropped and resized to fit the page.</p></details>
      </div>
    </footer>)
}
