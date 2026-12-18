import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { PROGRAMMES } from './content.js'
import { back, before, go, leap, startScroll, ScrollTrigger, toY, turn } from './lib.js'
import Header from './sections/Header.jsx'
import StageSection from './sections/StageSection.jsx'
import Opportunities from './sections/Opportunities.jsx'
import ProgrammePage from './sections/ProgrammePage.jsx'
const read = () => { const h = location.hash.slice(1); return PROGRAMMES[h] ? h : null }
export default function App() {
  const [page, setPage] = useState(read), [ready, setReady] = useState(false)
  useLayoutEffect(startScroll, [])
  // A new hash: the place on the page we leave is kept, and back.to is the place on the entry we come to, if it was seen before
  // (Back, Forward). The new page goes there when it mounts, or at once if the page stays the same.
  useEffect(() => {
    let was = read()
    const f = () => { const is = read(); turn(); if (is === was && back.to) { leap(back.to.y); back.to = null } was = is; setPage(is) }
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  useEffect(() => { history.scrollRestoration = 'manual'; const { to } = back; back.to = null; if (to) { if (page && to.y > 2) leap(to.y); else if (page) toY(0, { immediate: true }); return } if (page) { toY(0, { immediate: true }); return } const h = location.hash.slice(1); if (h) requestAnimationFrame(() => { ScrollTrigger.refresh(); const el = document.getElementById(h); el && toY(el.getBoundingClientRect().top + scrollY, { immediate: true }) }) }, [page])
  const nav = useCallback((e, id) => { e?.preventDefault(); if (read()) { before(); location.hash = id } else go(id) }, [])
  if (page) return <ProgrammePage key={page} id={page} nav={nav} />
  return (<><Header nav={nav} show={ready} /><main><StageSection onReady={() => setReady(true)} /><Opportunities /></main></>)
}
