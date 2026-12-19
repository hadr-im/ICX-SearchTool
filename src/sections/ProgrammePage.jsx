import { useEffect, useRef, useState } from 'react'
import { PROGRAMMES, SITE, WAY } from '../content.js'
import { leap, scroll } from '../lib.js'
import { SEGS } from '../stage/journey.js'
import Header from './Header.jsx'
import Openings from './Openings.jsx'
import ProgrammeFilm from './ProgrammeFilm.jsx'
import Skip from './Skip.jsx'
import { slots, useOpenings } from '../openings.js'
import { pass } from './cover.js'
import { opening } from './opening.js'

const RISE = SEGS.find((s) => s.k === 'rise'), DIVE = SEGS.find((s) => s.k === 'dive')

export default function ProgrammePage({ id, nav }) {
  useOpenings() // the number follows the sheet
  const p = PROGRAMMES[id], root = useRef(), skip = useRef(), free = slots(id), [landed, setLanded] = useState(!opening.on) // the navbar comes when the opening has landed, as on the home page
  const shots = [[p.photo, ...p.f, 1.1], ...WAY]
  // The skip button, shown from the first step until the dive: straight to the open opportunities, without running through the film.
  // The film learns of a jump through scroll.leap. Until ProgrammeFilm sets its own, the number of free places stands in: its click
  // already makes the film jump to the opportunities (`toCards`), and leap then goes on to the place it was asked for.
  useEffect(() => {
    const el = root.current, b = skip.current, track = el.querySelector('#journey')
    const mine = () => el.querySelector('.free')?.click()
    if (!scroll.leap) scroll.leap = mine
    const last = SEGS.find((s) => s.k === 'leg' && s.i === 3).a
    let top = 0, tall = 0, low = false, on = null
    const look = () => {
      const t = Math.min(1, Math.max(0, (scrollY - top) / Math.max(1, tall - innerHeight))) * SEGS.total, v = !opening.on && t > RISE.a + 0.3 && t < (low ? last : DIVE.a + (DIVE.b - DIVE.a) * 0.2)
      if (v !== on) { on = v; b.dataset.on = v ? '1' : '' }
    }
    const size = () => { top = track.getBoundingClientRect().top + scrollY; tall = track.offsetHeight; low = innerHeight < (innerWidth / innerHeight < 0.85 ? 650 : 860); look() } // low: the runway of the last step needs the place of the button
    const go = (e) => { leap(el.querySelector('#open-now-at').getBoundingClientRect().top + scrollY); if (!e.detail) el.querySelector('#open-now').focus({ preventScroll: true }) }
    size()
    opening.over.then(() => { look(); setLanded(true) })
    b.addEventListener('click', go)
    addEventListener('scroll', look, { passive: true })
    addEventListener('resize', size)
    return () => {
      if (scroll.leap === mine) scroll.leap = null
      b.removeEventListener('click', go)
      removeEventListener('scroll', look)
      removeEventListener('resize', size)
    }
  }, [])
  useEffect(() => {
    document.title = `${p.name} in Sousse | ${SITE}`
    return () => { document.title = `${SITE} | Sousse, Tunisia` }
  }, [])
  return (
    <div ref={root} className={`programme text-white ${pass.on ? '' : 'page-in'}`} style={{ '--c': p.color }}>
      <Header nav={nav} show={landed} film="journey" />
      <ProgrammeFilm id={id} p={p} shots={shots} free={free}>
        {/* fixed to the screen; it stands here so the opportunities come next for the keyboard */}
        <Skip ref={skip} label="Skip to the opportunities" name="Skip to the opportunities" className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-30 -translate-x-1/2 wide:bottom-7 wide:left-auto wide:right-8 wide:translate-x-0" />
        {/* over the last photo of the film */}
        <Openings id={id} />
      </ProgrammeFilm>
    </div>
  )
}
