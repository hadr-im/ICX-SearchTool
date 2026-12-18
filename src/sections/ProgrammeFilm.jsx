import { useEffect, useRef } from 'react'
import { STEPS } from '../content.js'
import { ScrollTrigger, gsap, reduced, scroll, toY } from '../lib.js'
import { Journey, SEGS, STOPS, told, where } from '../stage/journey.js'
import Photo from '../Photo.jsx'
import { pass } from './cover.js'
import { Free, hold, Say, Tint } from './CoverWords.jsx'

const CAP = 1.6 // screens per second, the top speed of the film
const AHEAD = 0.3, CALM = 0.2 // how far ahead one scroll gesture can jump, in screens. CALM: while a ring fills
const STEP = 0.03 // a scroll this small is enough to go on to the next step
const clamp = (x) => Math.min(1, Math.max(0, x))
const seg = (t, a, b) => clamp((t - a) / (b - a))
const out = (t) => 1 - Math.pow(1 - t, 3)
const holds = (p) => SEGS.find((s) => s.k === 'hold' && p >= s.a && p <= s.b)
const RISE = SEGS.find((s) => s.k === 'rise'), DIVE = SEGS.find((s) => s.k === 'dive'), ALL = [0, ...STOPS, SEGS.total]

const Words = ({ children }) => children.split(' ').map((w, i) => [i ? ' ' : null, <span className="word" key={i}>{w}</span>])
// a title on two lines of about the same length
const halves = (t) => {
  const w = t.split(' ')
  if (w.length < 2) return [t]
  let best = 1
  for (let i = 1, d = 1e9; i < w.length; i++) { const x = Math.abs(w.slice(0, i).join(' ').length - w.slice(i).join(' ').length); if (x < d) { d = x; best = i } }
  return [w.slice(0, best).join(' '), w.slice(best).join(' ')]
}

// The film of a programme page: the cover in the manner of the committee, the steps on the map of the way in, and the dive
// into the last photo, which stays behind what comes next (children) until it has passed.
export default function ProgrammeFilm({ id, p, shots, free, children }) {
  const root = useRef(), cv = useRef(), track = useRef(), count = useRef()
  useEffect(() => {
    // coming: from the opportunities, under the way in, which hands over its lens and the photo of the cover, ready
    const still = reduced(), el = root.current, j = new Journey(cv.current, shots, p.color, pass.on ? pass.gift : null)
    let coming = pass.on, raf, idle, from = null, heard = 0, held = false, last = 0, pp = 0, seen = true, off = false, jump = false, dir = 1, shown = -1, lastP = -1, drawn = 0, top = 0, R0 = 100
    const touch = matchMedia('(pointer: coarse)').matches
    j.still = still
    if (coming) {
      j.calm = pass.shown.then(() => new Promise((r) => setTimeout(r, 1600))) // nothing heavy while the cover comes in
      j.t1 = performance.now() / 1000 - 2 // the way in has just run a light along the frame: the next one waits
    }
    if (import.meta.env.DEV) window.__journey = j
    const cover = el.querySelector('.words'), say = cover.querySelector('.say'), num = el.querySelector('.free'), veil = el.querySelector('.veil')
    // ---------- scroll ----------
    const len = () => track.current.offsetHeight - innerHeight
    const target = () => clamp((scrollY - top) / len()) * SEGS.total
    const y = (v) => top + (v / SEGS.total) * len()
    const inside = () => scrollY > top - 2 && scrollY < top + len() - 4
    scroll.guard = () => (inside() ? innerHeight * (['fill', 'hold'].includes(where(target()).k) ? CALM : AHEAD) : 0)
    // One scroll, one step, as on the home page: a gesture that starts at a step always goes on to the next one, and nobody is left between two
    const next = (a, b) => (dir > 0 ? ALL.find((x) => x > b) : ALL.filter((x) => x < a).pop())
    const settle = () => {
      const l = scroll.lenis
      if ((import.meta.env.DEV && window.__hold) || !l || held || !inside()) return
      const t = target(), goal = clamp((l.targetScroll - top) / len()) * SEGS.total, at = holds(goal)
      if (Math.abs(goal - t) > 0.004) dir = goal > t ? 1 : -1
      if (goal < 0.01 || goal >= SEGS.total || (at && (at !== from?.at || Math.abs(goal - from.t) < STEP))) return
      const to = at ? next(at.a, at.b) : next(goal, goal)
      if (to !== undefined) toY(y(to), { duration: Math.max(0.5, Math.abs(to - t) * 1.2), easing: (x) => 1 - Math.pow(1 - x, 2), force: false })
    }
    const begin = () => { const t = target(); from = Math.abs(t - pp) < 0.02 && Math.abs(scroll.lenis?.velocity || 0) < 2 ? { t, at: holds(t) } : null }
    const wait = (ms) => { clearTimeout(idle); idle = setTimeout(settle, ms) }
    const wheel = () => { const now = performance.now(); if (now - heard > 150) begin(); heard = now; wait(110) }
    const down = () => { held = true; begin() }
    const up = (e) => { if (e.touches.length) return; held = false; wait(40) }
    const onScroll = () => {
      const t = target()
      if (Math.abs(t - onScroll.t) > 0.002) dir = t > onScroll.t ? 1 : -1
      onScroll.t = t
      if (scroll.lenis?.isScrolling === 'native') { from = null; wait(160) }
    }
    onScroll.t = 0
    const key = (e) => {
      if (!inside() || /INPUT|SELECT/.test(e.target.tagName) || (e.key === ' ' && e.target.tagName === 'BUTTON')) return
      const up = ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey), down = !up && ['ArrowDown', 'PageDown', ' '].includes(e.key)
      if (!down && !up) return
      e.preventDefault()
      const t = target(), to = down ? ALL.find((x) => x > t + 0.1) : ALL.filter((x) => x < t - 0.1).pop()
      if (to !== undefined) toY(y(to), { duration: Math.min(2, 0.4 + Math.abs(to - t) * 0.8) })
    }
    // the number of free places leads straight to the opportunities, without running through the film
    const toCards = (e) => { e.preventDefault(); const h = document.getElementById('open-now'); jump = true; toY(h.getBoundingClientRect().top + scrollY - 24, { immediate: true }) }
    num.addEventListener('click', toCards)

    // ---------- words ----------
    const parts = STEPS.map((_, i) => {
      const a = el.querySelector(`#step-${i}`), come = SEGS.find((s) => s.k === (i ? 'leg' : 'rise') && s.i === i), end = SEGS.find((s) => s.k === 'hold' && s.i === i)
      return { a, i, from: come.b, end: end.b, lines: a.querySelectorAll('.mask > span'), words: a.querySelectorAll('.word') }
    })
    // where the cover had its words: left of the photo, or under the road on a phone
    const place = () => {
      const m = j.map
      top = track.current.getBoundingClientRect().top + scrollY
      j.top = say.offsetTop
      j.resize()
      R0 = j.home.r
      hold(num, R0)
      for (const { a } of parts) {
        if (m.tall) Object.assign(a.style, { top: `${m.mid + m.R + m.wide / 2 + 14}px`, left: '20px', right: '16px', translate: 'none' })
        else Object.assign(a.style, { top: `${m.mid}px`, left: `${m.W * 0.05}px`, right: `${m.W - (m.L - m.r - m.rim - m.W * 0.035)}px`, translate: '0 -50%' })
      }
    }
    place()
    const set = (n, o, [dx, dy]) => { n.style.opacity = o; n.style.transform = `translate3d(${dx}px,${dy}px,0)` }
    const sayWords = (list, t) => {
      const n = list.length, wide = 5
      list.forEach((w, k) => {
        const e = out(clamp((t * (n + wide) - k) / wide))
        if (w.e === e) return
        w.e = e
        w.style.opacity = e
        w.style.transform = e < 1 && !still ? `translate3d(0,${(1 - e) * 14}px,0)` : 'none'
      })
    }
    const words = (p) => {
      const gone = seg(p, RISE.a, RISE.a + 0.28)
      cover.style.opacity = 1 - gone
      cover.style.visibility = gone >= 1 ? 'hidden' : 'visible'
      cover.style.transform = `translate3d(0,${still ? 0 : gone * -36}px,0)`
      // the number stays inside the first lens, wherever it goes
      const at = j.at
      num.style.visibility = at ? 'visible' : 'hidden'
      if (at) num.style.transform = `translate3d(${at.x}px,${at.y}px,0) scale(${at.r / R0})`
      num.style.pointerEvents = p < 0.05 ? 'auto' : 'none'
      for (const q of parts) {
        const on = p > q.from - 0.2 && p < q.end + 0.42
        if (q.on !== on) { q.on = on; q.a.style.visibility = on ? 'visible' : 'hidden' }
        if (!on) continue
        const t = told(p, q.i), left = seg(p, q.end + 0.05, q.end + 0.28)
        set(q.a, 1 - left, still ? [0, 0] : j.drift(p, q.i))
        q.lines.forEach((n, k) => { n.style.transform = `translate3d(0,${still ? 0 : (1 - out(seg(t, 0.02 + k * 0.1, 0.38 + k * 0.1))) * 115}%,0)` })
        sayWords(q.words, seg(t, 0.28, 0.96))
      }
      // at the end of the dive the photo softens and darkens, and stays like that behind the opportunities
      veil.style.opacity = seg(p, DIVE.a + (DIVE.b - DIVE.a) * 0.5, DIVE.b)
    }

    // ---------- frame ----------
    const frame = (n) => {
      raf = requestAnimationFrame(frame)
      const now = n / 1000, dt = last ? Math.min(0.1, now - last) : 0.016
      if (last && seen && !document.hidden) j.pace(dt * 1000)
      last = now
      if (!seen || document.hidden) { off ||= !seen; last = 0; return }
      const want = target()
      if (off || jump) { off = jump = false; pp = want; shown = lastP = -1 } // back from far away: straight to this place
      if (still) pp = ALL.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a))
      else {
        const step = (want - pp) * (1 - Math.exp(-dt / 0.06)), cap = CAP * dt
        pp += Math.max(-cap, Math.min(cap, step))
        if (Math.abs(want - pp) < 1e-4) pp = want
      }
      // on the map the wind and the birds go on, on a phone 30 times a second. Behind the opportunities the photo stands still.
      const moving = pp !== lastP || Math.abs(j.tx - j.mx) + Math.abs(j.ty - j.my) > 0.004
      const alive = !still && pp < SEGS.total - 0.01 && now - drawn > (touch ? 0.03 : 0)
      const sharp = coming && j.hi[shots[0][0]]?.ok
      if (moving || j.dirty || alive) { j.dirty = false; drawn = now; j.render(now, pp); lastP = pp }
      if (sharp) { coming = false; pass.arrive() } // the cover is on the screen: the way in can go
      if (pp !== shown) { words(pp); shown = pp }
    }

    const io = ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onToggle: (x) => { seen = x.isActive }, onRefresh: (x) => { seen = x.isActive } })
    let lw = innerWidth, lh = innerHeight
    const size = () => {
      if (touch && innerWidth === lw && Math.abs(innerHeight - lh) < 160) return // the address bar of a phone comes and goes
      lw = innerWidth
      lh = innerHeight
      place()
      shown = -1
    }
    const gaze = (e) => { if (!still && e.pointerType === 'mouse' && pp < SEGS.total - 0.01) { j.tx = (e.clientX / innerWidth - 0.5) * 2; j.ty = (e.clientY / innerHeight - 0.5) * 2 } }
    const awake = () => { if (!document.hidden) j.mend() }
    document.addEventListener('visibilitychange', awake)
    const hears = [['scroll', onScroll], ['wheel', wheel], ['touchstart', down], ['touchend', up], ['touchcancel', up]]
    hears.forEach(([n, f]) => addEventListener(n, f, { passive: true }))
    addEventListener('keydown', key)
    addEventListener('resize', size)
    addEventListener('pointermove', gaze)
    document.fonts?.ready.then(() => { place(); j.dirty = true; shown = -1 })
    raf = requestAnimationFrame(frame)

    // the cover comes in: the mark draws itself along its orbit, the name rises, then the words and the number.
    // From the opportunities they are there already: the way in has brought them.
    const ctx = gsap.context(() => {
      if (still || coming) return
      gsap.timeline({ delay: 0.25 })
        .fromTo('h1 .mark', { '--turn': '-40deg' }, { '--turn': '360deg', duration: 1.25, ease: 'power2.inOut', onComplete: () => el.querySelector('h1 .mark')?.classList.add('done') })
        .from('h1 .name', { yPercent: 105, duration: 0.8, ease: 'expo.out' }, 0.5)
        .from('.words p', { opacity: 0, y: 16, duration: 0.6, ease: 'power2.out' }, 0.75)
        .from('.free .in', { opacity: 0, scale: 0.9, duration: 0.7, ease: 'power2.out' }, 0.8)
        .from(count.current, { textContent: 0, duration: 1.3, ease: 'power2.out', snap: { textContent: 1 } }, 0.9)
    }, el)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(idle)
      ctx.revert()
      if (!j.lens?.kept) j.lens?.dispose() // the one of the way in stays for the next time
      io.kill()
      scroll.guard = null
      num.removeEventListener('click', toCards)
      hears.forEach(([n, f]) => removeEventListener(n, f))
      document.removeEventListener('visibilitychange', awake)
      removeEventListener('keydown', key)
      removeEventListener('resize', size)
      removeEventListener('pointermove', gaze)
    }
  }, [])

  const [last, fx, fy] = shots[shots.length - 1]
  return (
    <div ref={root} className="relative">
      <div className="sticky top-0 h-lvh overflow-hidden">
        <canvas ref={cv} aria-hidden="true" className="absolute inset-0 size-full" />
        {/* the last photo, soft and dark, behind the opportunities */}
        <div aria-hidden="true" className="veil pointer-events-none absolute inset-0 opacity-0">
          <Photo name={last} alt="" className="absolute inset-0 size-full scale-110 blur-[14px]" style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }} />
          <div className="absolute inset-0 bg-[linear-gradient(rgb(16_11_9/0.7),rgb(16_11_9/0.6)_40%,rgb(12_13_16/0.82)_80%,var(--color-ink))]" />
        </div>
        <div className="absolute inset-x-0 top-0 h-svh">
          <div className="words absolute inset-0 text-white">
            <Tint />
            <Say id={id} p={p} />
          </div>
          {/* how many places are free in the opportunities below, in the middle of the lens. It stays in the first step. */}
          <Free free={free} count={count} />
          {STEPS.map(([a, b], i) => (
            <article key={a} id={`step-${i}`} className="pointer-events-none invisible absolute text-ink will-change-transform">
              <p className="flex items-center gap-2.5 text-[0.95rem] font-[500] text-ink/75 md:text-[1.05rem]"><span className="size-2.5 rounded-full bg-(--c)" />Step {i + 1} of {STEPS.length}</p>
              <h2 className="mt-2 text-[clamp(2.2rem,min(5.1vw,10.5svh),5.2rem)] md:portrait:text-[3.6rem] max-md:[@media(max-height:620px)]:text-[1.9rem]">{halves(a).map((l) => <span className="mask" key={l}><span>{l}</span></span>)}</h2>
              <p className="mt-3 max-w-[27rem] text-[1.05rem] text-ink/85 md:mt-5 md:text-[1.2rem] md:portrait:text-[1.4rem]"><Words>{b}</Words></p>
            </article>
          ))}
        </div>
      </div>
      {/* the length of the film, under the stage */}
      <div ref={track} id="journey" aria-hidden="true" className="-mt-[100lvh]" style={{ height: `${Math.round((SEGS.total + 1) * 100)}svh` }} />
      {children}
    </div>
  )
}
