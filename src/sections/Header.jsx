import { useEffect, useRef } from 'react'
import logo from '../assets/logo.svg'
// Steps aside while you read down the page, comes back as soon as you scroll up
export default function Header({ nav, show }) {
  const ref = useRef()
  useEffect(() => { let y = scrollY; const f = () => { const n = scrollY, film = document.getElementById('top'), past = film && n > film.offsetHeight - innerHeight * 1.05; if (Math.abs(n - y) < 6) return; ref.current.dataset.away = past && n > y ? '1' : ''; ref.current.dataset.solid = past ? '1' : ''; y = n }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [])
  const a = 'hidden min-h-11 items-center px-3 text-[0.95rem] underline-offset-4 hover:underline md:inline-flex'
  return (
    <header ref={ref} style={{ opacity: show ? 1 : 0, visibility: show ? 'visible' : 'hidden' }} className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-5 py-3 text-white transition-[transform,background-color,color,opacity] duration-300 ease-(--ease-out) focus-within:!translate-y-0 data-[away='1']:-translate-y-full data-[solid='1']:bg-ink/95 md:px-10 md:py-4">
      <a href="#top" onClick={(e) => nav(e, 'top')} className="flex min-h-11 items-center gap-2.5 whitespace-nowrap font-display text-[1.05rem] font-[600] sm:text-[1.2rem]"><img src={logo} alt="" width="30" height="40" className="h-10 w-auto md:h-12" /><span className="leading-[1.1]">AIESEC <br className="sm:hidden" />in Hadrumet</span></a>
      <nav className="flex items-center" aria-label="Main"><a className={a} href="#committee" onClick={(e) => nav(e, 'committee')}>Who we are</a><a className="btn btn-door ml-3 !min-h-11 !px-5 text-[0.95rem]" href="#opportunities" onClick={(e) => nav(e, 'opportunities')}>Opportunities</a></nav>
    </header>)
}
