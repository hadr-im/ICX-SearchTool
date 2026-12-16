import { useEffect, useRef } from 'react'
import logo from '../assets/logo.svg'
import { BRAND } from '../content.js'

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

// Steps aside while you read down the page, comes back as soon as you scroll up
export default function Header({ nav, show }) {
  const ref = useRef()
  useEffect(() => {
    let y = scrollY
    const onScroll = () => {
      const n = scrollY, film = document.getElementById('top'), past = film && n > film.offsetHeight - innerHeight * 1.05, trail = film && n > innerHeight * 0.3
      if (Math.abs(n - y) < 6) return
      ref.current.dataset.away = past && n > y ? '1' : ''
      ref.current.dataset.solid = past || trail ? '1' : '' // the map is bright and the logo is white
      y = n
    }
    addEventListener('scroll', onScroll, { passive: true })
    return () => removeEventListener('scroll', onScroll)
  }, [])
  return (
    <header ref={ref} style={{ opacity: show ? 1 : 0, visibility: show ? 'visible' : 'hidden' }} className="fixed inset-x-0 top-0 z-40 text-white transition-[transform,background-color,color,opacity] duration-300 ease-(--ease-out) focus-within:!translate-y-0 data-[away='1']:-translate-y-full data-[solid='1']:bg-ink/95">
      <Bar nav={nav} home={(e) => nav(e, 'top')} />
    </header>
  )
}
