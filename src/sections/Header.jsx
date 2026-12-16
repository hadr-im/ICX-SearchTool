import { useEffect, useRef } from 'react'
import logo from '../assets/logo.svg'
import { BRAND } from '../content.js'

// The name on the left, the logo alone in the middle, one quiet link on the right
export function Bar({ nav, home }) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 px-4 py-3 [text-shadow:0_0_18px_rgb(2_11_21/0.45)] md:px-10 md:py-4">
      <a href="#top" onClick={home} className="flex min-h-11 flex-col justify-center justify-self-start whitespace-nowrap font-display text-[1.05rem] font-[600] leading-[1.15] md:text-[1.4rem]">
        {BRAND[0]} <span className="font-sans text-[0.76rem] font-[400] text-white/90 md:text-[0.9rem]">{BRAND[1]}</span>
      </a>
      <a href="#top" onClick={home} aria-hidden="true" tabIndex={-1}><img src={logo} alt="" width="45" height="60" className="h-[2.9rem] w-auto md:h-[3.9rem]" /></a>
      <a href="#opportunities" onClick={(e) => nav(e, 'opportunities')} className="group flex min-h-11 items-center justify-self-end text-[0.86rem] font-[450] md:text-[1rem]">
        <span className="border-b-[1.5px] border-sun pb-1 transition-colors duration-200 group-hover:text-sun">Opportunities</span>
      </a>
    </div>
  )
}

// Steps aside while you read down the page, comes back as soon as you scroll up
export default function Header({ nav, show }) {
  const ref = useRef()
  useEffect(() => {
    let y = scrollY
    const onScroll = () => {
      const n = scrollY, film = document.getElementById('top'), past = film && n > film.offsetHeight - innerHeight * 1.05
      if (Math.abs(n - y) < 6) return
      ref.current.dataset.away = past && n > y ? '1' : ''
      ref.current.dataset.solid = past ? '1' : ''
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
