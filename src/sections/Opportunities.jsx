import { useEffect, useRef, useState } from 'react'
import { PROGRAMMES } from '../content.js'
import { go, reduced, scroll } from '../lib.js'
import { paint } from '../stage/backdrop.js'
import { SEGS } from '../stage/trail.js'
import Photo from '../Photo.jsx'
import Ring from '../Ring.jsx'
import { enter as into, photoOf, warm } from './cover.js'
import { logo } from './CoverWords.jsx'

const LIST = Object.entries(PROGRAMMES)
const LEAVE = SEGS.find((s) => s.k === 'leave'), FADE = LEAVE.b - LEAVE.a // how long the fade from the committee is, in screens of scroll
const THERE = 0.004 // too faint to see, but the browser has it ready when the fade begins
const clamp = (x) => Math.min(1, Math.max(0, x))
const ease = (t) => t * t * (3 - 2 * t)
const seg = (t, a, b) => ease(clamp((t - a) / (b - a)))

// The pictures behind the lenses stay for the whole visit: whoever comes back from a programme finds them there
const painted = {}

// Nothing here slides in. The section lies over the end of the film and stands still there (`sticky`) while the committee fades and
// it appears in its place, as far as the film is: StageSection calls `scroll.next`. On a phone it scrolls on from there.
export default function Opportunities() {
  const root = useRef(), busy = useRef(false), here = useRef(0)
  const [cur, setCur] = useState(LIST[0][0]), [hover] = useState(() => matchMedia('(hover: hover) and (pointer: fine)').matches)
  const [ready, setReady] = useState(() => ({ ...painted }))

  useEffect(() => {
    const el = root.current, one = (q) => el.querySelector(q), section = one('section'), scene = one('.scene'), ui = one('.ui'), still = reduced()
    let gone = false, moved = performance.now(), near = false, last = -1
    scroll.next = (t, close) => {
      near = close
      const id = t + (close ? 2 : 0)
      if (id === last) return
      last = id
      here.current = t
      const least = close ? THERE : 0, up = seg(t, 0.5, 1)
      scene.style.opacity = Math.max(least, seg(t, 0.1, 0.8))
      ui.style.opacity = Math.max(least, up)
      ui.style.transform = still || up === 1 ? 'none' : `translate3d(0,${(1 - up) * 22}px,0)`
      section.style.pointerEvents = t > 0.92 ? 'auto' : 'none'
      if (t > 0 && t < 1) moved = performance.now()
      if (t > 0.72 && !el.dataset.arrived) { el.dataset.arrived = '1'; moved = performance.now() + 1800 } // the logos come out of their blur
      else if (t === 0) delete el.dataset.arrived // every time somebody arrives
    }
    scroll.tug = (k) => { ui.toggleAttribute('data-pull', k > 0); ui.style.translate = k && !still ? `0 ${(k * 34).toFixed(1)}px` : '' }
    const scrolled = () => { moved = Math.max(moved, performance.now()) }
    addEventListener('scroll', scrolled, { passive: true })

    // The heavy work waits for a moment when nothing moves: first the pictures behind the lenses, then the way into a programme
    const quiet = async (close) => { do await new Promise((r) => setTimeout(r, 90)); while (!gone && (performance.now() - moved < 400 || (close && !near) || document.hidden)); if (gone) throw new Error('gone') }
    const size = () => { const b = one('.frame'); return [b.clientWidth, b.clientHeight, Math.min(devicePixelRatio || 1, innerWidth < 768 ? 2 : 1.5)] }
    const pictures = async () => {
      for (const [id, p] of LIST) {
        const [W, H, dpr] = size(), key = [W, H, dpr].join()
        if (painted[id]?.key === key) continue
        const im = await photoOf(id)
        await quiet()
        painted[id] = { key, cv: paint(p.photo, im, W, H, dpr) }
        setReady({ ...painted })
      }
    }
    let begun = false
    const io = new IntersectionObserver((es) => {
      if (begun || !es.some((e) => e.isIntersecting)) return
      begun = true
      pictures().catch(() => {}).then(() => !gone && warm(() => quiet(true)))
    }, { rootMargin: '220% 0px' })
    io.observe(el)
    let wide = innerWidth, t
    const resized = () => { if (!begun || (innerWidth === wide && !hover)) return; wide = innerWidth; clearTimeout(t); t = setTimeout(() => pictures().catch(() => {}), 300) } // the address bar of a phone comes and goes
    addEventListener('resize', resized)
    return () => { gone = true; scroll.next = scroll.tug = null; io.disconnect(); clearTimeout(t); removeEventListener('scroll', scrolled); removeEventListener('resize', resized) }
  }, [hover])

  // The logos of a lens come when it is on the screen: all three at once side by side, one after the other in one column
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.dataset.seen = '1'; io.unobserve(e.target) } }), { threshold: 0.3 })
    root.current.querySelectorAll('.opp').forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [])

  // Which photo is behind: with a mouse the one you point at. In one column, the lens in the middle of the screen.
  // Three in a row on a touch screen: they take turns.
  useEffect(() => {
    if (hover) return
    if (matchMedia('(min-width: 768px)').matches) {
      let n = 0
      const t = setInterval(() => { n = (n + 1) % LIST.length; setCur(LIST[n][0]) }, 5000)
      return () => clearInterval(t)
    }
    const all = [...root.current.querySelectorAll('.opp')], io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && setCur(LIST[all.indexOf(e.target)][0])), { rootMargin: '-45% 0px -45% 0px' })
    all.forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [hover])

  const enter = (e, id) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || reduced()) return
    e.preventDefault()
    if (busy.current) return
    busy.current = true
    into(e.currentTarget, id, () => { location.hash = id })
  }
  const focus = (id) => { setCur(id); if (here.current < 1) go('opportunities') } // with the keyboard, from the trail

  return (
    <div ref={root} className="pointer-events-none relative z-10" style={{ marginTop: `${-(1 + FADE) * 100}svh` }}>
      {/* where the fade is done: the place links lead to */}
      <div id="opportunities" className="absolute" style={{ top: `${FADE * 100}svh` }} />
      <section aria-labelledby="stay" className="sticky top-0 overflow-clip pb-28 pt-20 text-white md:flex md:min-h-svh md:flex-col md:justify-center md:py-24 md:[@media(max-height:720px)]:pb-10">
        <div aria-hidden="true" className="scene absolute inset-0 bg-ink opacity-0 will-change-[opacity]">
          <div className="frame sticky top-0 h-lvh overflow-hidden">
            {LIST.map(([id]) => <div key={id} className={`backdrop absolute inset-0 ${id === cur && ready[id] ? 'on' : ''}`} ref={(n) => { const cv = ready[id]?.cv; if (n && cv && n.firstChild !== cv) n.replaceChildren(cv) }} />)}
          </div>
        </div>
        <div className="ui tugged relative opacity-0 will-change-[opacity,transform]">
          <h2 id="stay" className="px-5 text-center text-[clamp(2.7rem,7vw,6.4rem)] [text-shadow:0_2px_30px_rgb(7_24_43/0.6)]">Choose how you stay</h2>
          <ul className="mx-auto mt-12 grid w-full max-w-[84rem] gap-20 px-5 md:grid-cols-3 md:[@media(max-height:720px)]:mt-8 md:gap-[3vw] md:px-10">
            {LIST.map(([id, p], i) => (
              <li key={id}>
                <a href={`#${id}`} onClick={(e) => enter(e, id)} onPointerEnter={(e) => e.pointerType === 'mouse' && setCur(id)} onFocus={() => focus(id)} className={`opp block text-center [--lens:min(80vw,22rem)] [--mark:calc(var(--lens)*0.5)] md:[--lens:min(28vw,26rem,max(17rem,42svh))] ${!hover && cur === id ? 'near' : ''}`} style={{ '--c': p.color, '--i': i }}>
                  <span className="lens relative mx-auto block aspect-square w-(--lens)">
                    <span className="glass absolute inset-[7.2%] block overflow-hidden rounded-full">
                      <Photo name={p.photo} sizes="(min-width: 768px) 30vw, 90vw" className="size-full" />
                      <span className="veil absolute inset-0 bg-ink/80" />
                    </span>
                    <Ring id={id} />
                    <img src={logo(id, 'mark')} alt="" width="676" height="685" className="mark absolute inset-0 m-auto w-[52%]" />
                  </span>
                  {/* the round mark is 676 units wide in every logo. w keeps the name at its true size beside it */}
                  <span className="mx-auto mt-5 flex h-[calc(var(--mark)*0.512)] items-end justify-center">
                    <img src={logo(id, 'name')} alt={p.name} width={p.w} height="340" className="name h-auto max-w-none" style={{ width: `calc(${p.w} / 676 * var(--mark))` }} />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div aria-hidden="true" style={{ height: `${FADE * 100}svh` }} />
    </div>
  )
}
