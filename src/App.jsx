import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { PROGRAMMES } from './content.js'
import { back, go, startScroll, ScrollTrigger, toY } from './lib.js'
import Header from './sections/Header.jsx'
import StageSection from './sections/StageSection.jsx'
import Opportunities from './sections/Opportunities.jsx'
import Footer from './sections/Footer.jsx'
import ProgrammePage from './sections/ProgrammePage.jsx'
const read = () => { const h = location.hash.slice(1); return PROGRAMMES[h] ? h : null }
export default function App() {
  const [page, setPage] = useState(read), [ready, setReady] = useState(false)
  useLayoutEffect(startScroll, [])
  useEffect(() => { const f = () => setPage(read()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => { history.scrollRestoration = 'manual'; const { to } = back; back.to = null; if (to) { if (page) toY(to.y, { immediate: true }); return } if (page) { toY(0, { immediate: true }); return } const h = location.hash.slice(1); if (h) requestAnimationFrame(() => { ScrollTrigger.refresh(); const el = document.getElementById(h); el && toY(el.getBoundingClientRect().top + scrollY, { immediate: true }) }) }, [page])
  const nav = useCallback((e, id) => { e?.preventDefault(); if (read()) location.hash = id; else go(id) }, [])
  if (page) return <ProgrammePage key={page} id={page} nav={nav} />
  return (<><Header nav={nav} show={ready} /><main><StageSection onReady={() => setReady(true)} /><Opportunities /></main><Footer /></>)
}
