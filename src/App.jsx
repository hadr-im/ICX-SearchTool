import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { PROGRAMMES } from './content.js'
import { back, before, clean, go, leap, startScroll, ScrollTrigger, toY, turn } from './lib.js'
import Header from './sections/Header.jsx'
import StageSection from './sections/StageSection.jsx'
import Opportunities from './sections/Opportunities.jsx'
import ProgrammePage from './sections/ProgrammePage.jsx'
import { pass } from './sections/cover.js'
import { land, opening, play } from './sections/opening.js'
const read = () => { const h = location.hash.slice(1); return PROGRAMMES[h] ? h : null }
export default function App() {
  const [page, setPage] = useState(read), [ready, setReady] = useState(false)
  useLayoutEffect(startScroll, [])
  useLayoutEffect(play, []) // the opening over the page, if it does not begin with the hero
  // A new hash: the place on the page we leave is kept, and back.to is the place on the entry we come to, if it was seen before
  // (Back, Forward). The new page goes there when it mounts, or at once if the page stays the same.
  useEffect(() => {
    let was = read() // pass.back: the way back from a programme (cover.js), the navbar stays on the screen
    const f = () => { const is = read(), fresh = !history.state?.icx; land(); turn(); if (fresh && is && !was) history.replaceState({ ...history.state, up: 1 }, ''); if (is === was && back.to) { leap(back.to.y); back.to = null } was = is; if (pass.back) setReady(true); setPage(is) }
    addEventListener('hashchange', f)
    return () => removeEventListener('hashchange', f)
  }, [])
  useEffect(() => { history.scrollRestoration = 'manual'; const h = location.hash.slice(1); if (!page) clean(); const { to } = back; back.to = null; if (opening.on) return; if (to) { if (page && to.y > 2) leap(to.y); else if (page) toY(0, { immediate: true }); return } if (page) { toY(0, { immediate: true }); return } if (h) requestAnimationFrame(() => { ScrollTrigger.refresh(); const el = document.getElementById(h); el && leap(el.getBoundingClientRect().top + scrollY) }) }, [page])
  const nav = useCallback((e, id) => { e?.preventDefault(); if (read()) { before(); location.hash = id } else go(id) }, [])
  if (page) return <ProgrammePage key={page} id={page} nav={nav} />
  return (<><Header nav={nav} show={ready} /><main><StageSection onReady={() => setReady(true)} /><Opportunities /></main></>)
}
