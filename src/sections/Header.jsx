import { useEffect, useRef } from 'react'
import logo from '../assets/logo.svg'
import { BRAND } from '../content.js'
import { pass } from './cover.js'

// The logo, a thin line and the name on the left, one plain link on the right
export function Bar({ nav, home }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-3 [text-shadow:0_0_18px_rgb(2_11_21/0.45)] md:px-10 md:py-4">
      <a href="#top" onClick={home} className="flex min-h-11 items-center gap-3 whitespace-nowrap md:gap-4">
        <img src={logo} alt="" width="36" height="48" className="h-11 w-auto md:h-[3.5rem]" />
        <span aria-hidden="true" className="h-8 w-px bg-white/60 md:h-10" />
        <span className="font-display text-[1.15rem] font-[600] leading-[1.15] md:text-[1.45rem]">{BRAND[0]} <span className="block font-sans text-[0.8rem] font-[400] text-white/90 md:text-[0.92rem]">{BRAND[1]}</span></span>
      </a>
      <a href="#opportunities" onClick={(e) => nav(e, 'opportunities')} className="flex min-h-11 items-center text-[0.95rem] font-[450] transition-colors duration-200 hover:text-sun md:text-[1.05rem]">Opportunities</a>
    </div>
  )
}

// Steps aside while you read down the page, comes back as soon as you scroll up. Over the open opportunities it stays, like their title and the search
export default function Header({ nav, show, film: name = 'top' }) {
  const ref = useRef()
  useEffect(() => {
    let y = scrollY
    const onScroll = () => {
      const n = scrollY, film = document.getElementById(name), end = film ? film.offsetHeight - innerHeight : 0, tail = (film?.dataset.tail || 0) * innerHeight, past = film && n > end + innerHeight * 0.1, trail = film && n > innerHeight * 0.3 && n < end - tail - innerHeight * 0.5
      if (Math.abs(n - y) < 6) return
      ref.current.dataset.away = past && n > y && !pass.back && name === 'top' ? '1' : ''
      ref.current.dataset.solid = (past && name === 'top') || trail ? '1' : '' // the map is bright and the logo is white: a soft shade comes from the top, like the one of the hero
      y = n
    }
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [name])
  return (
    <header ref={ref} style={{ opacity: show ? 1 : 0, visibility: show ? 'visible' : 'hidden' }} className="fixed inset-x-0 top-0 z-40 text-white transition-[transform,opacity] duration-300 ease-(--ease-out) focus-within:!translate-y-0 data-[away='1']:-translate-y-[calc(100%+4rem)] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:-bottom-9 before:-z-1 before:bg-[linear-gradient(rgb(7_24_43/0.78),rgb(7_24_43/0.6)_30%,rgb(7_24_43/0.26)_62%,transparent)] before:opacity-0 before:transition-opacity before:duration-500 before:content-[''] data-[solid='1']:before:opacity-100">
      <Bar nav={nav} home={(e) => nav(e, 'top')} />
    </header>
  )
}
