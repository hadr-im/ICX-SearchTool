import { useEffect, useRef, useState } from 'react'
import { ScrollTrigger, reduced, scroll, toY } from '../lib.js'
import { Stage, SEGS, STOPS, INTRO, WAIT, OPEN, TEXT } from '../stage/Stage.js'
import { drift } from '../stage/trail.js'
import { HERO, BENEFITS } from '../content.js'
import { HeroText, Places } from './Hero.jsx'
import TrailText from './TrailText.jsx'

const CAP = 1.6 // screens per second, the top speed of the film
const AHEAD = 0.3 // how far ahead one scroll gesture can jump, in screens
const clamp = (x) => Math.min(1, Math.max(0, x))
const seg = (t, a, b) => clamp((t - a) / (b - a))
const out = (t) => 1 - Math.pow(1 - t, 3)
const find = (k, i) => SEGS.find((s) => s.k === k && s.i === i)
const RISE = find('rise', 0), LAST = SEGS[SEGS.length - 1], ALL = [0, ...STOPS, SEGS.total]
let played = false

export default function StageSection({ onReady }) {
  const root = useRef(), cv = useRef(), heroUi = useRef(), st = useRef()
  const [cur, setCur] = useState(0)
  const [intro, setIntro] = useState(() => !played && !reduced() && !location.hash)
  const [bare, setBare] = useState(intro)
  const start = useRef(0), touched = useRef(0), fast = useRef(false)

  const pick = (i) => {
    const s = st.current, now = performance.now() / 1000
    touched.current = now + 6
    if (s.go(i, now)) setCur(s.place)
  }

  useEffect(() => {
    const still = reduced(), el = root.current, s = (st.current = new Stage(cv.current, intro))
    let raf, idle, last = 0, p = 0, seen = true, dir = 1, shown = -1, lastP = -1, mode = intro ? 'intro' : 'run', auto = 0, drawn = 0
    const touch = matchMedia('(pointer: coarse)').matches
    s.still = still
    played = true
    if (import.meta.env.DEV) window.__stage = s

    // Where the words of the hero stand, for the intro: its count stands where the name of the place will appear
    const name = () => {
      const top = cv.current.getBoundingClientRect().top, n = el.querySelector('[data-name]'), b = n?.getBoundingClientRect()
      if (b?.height) { const size = parseFloat(getComputedStyle(n).fontSize); s.name = { size, y: b.top - top + b.height / 2 + size * 0.3 } }
      const h = el.querySelector('[data-title]')
      if (!h) return
      const r = document.createRange(), size = parseFloat(getComputedStyle(h).fontSize)
      r.selectNodeContents(h)
      const q = r.getBoundingClientRect()
      // the baseline, measured with an empty inline box
      const i = document.createElement('span')
      i.style.cssText = 'display:inline-block;width:0;height:0'
      h.append(i)
      s.title = { size, x: q.left, w: q.width, y: i.getBoundingClientRect().bottom - top }
      i.remove()
    }
    name()

    // ---------- scroll ----------
    const len = () => el.offsetHeight - innerHeight
    const target = () => clamp((scrollY - el.offsetTop) / len()) * SEGS.total
    const y = (v) => el.offsetTop + (v / SEGS.total) * len()
    const inside = () => scrollY > el.offsetTop - 2 && scrollY < el.offsetTop + len() - 4
    scroll.guard = () => (inside() ? innerHeight * AHEAD : 0)

    // Never leave someone between two stops: finish the move they started
    const settle = () => {
      if ((import.meta.env.DEV && window.__hold) || !scroll.lenis || mode === 'intro' || !inside()) return
      const t = target(), S = SEGS.find((x) => t <= x.b)
      if (!S || S.k === 'hold' || t < 0.01) return
      const to = dir > 0 ? ALL.find((x) => x > t) : ALL.filter((x) => x < t).pop()
      toY(y(to), { duration: Math.max(0.45, Math.abs(to - t) * 1.05), easing: (x) => 1 - Math.pow(1 - x, 2.2), force: false })
    }
    const onScroll = () => {
      const t = target()
      if (Math.abs(t - onScroll.t) > 0.002) dir = t > onScroll.t ? 1 : -1
      onScroll.t = t
      clearTimeout(idle)
      idle = setTimeout(settle, 110)
    }
    onScroll.t = 0

    const key = (e) => {
      if (!inside() || mode === 'intro' || /INPUT|SELECT/.test(e.target.tagName)) return
      if (e.key === ' ' && e.target.tagName === 'BUTTON') return
      if (p < 0.07 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { pick(st.current.place + (e.key === 'ArrowRight' ? 1 : -1)); return }
      const up = ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey), down = !up && ['ArrowDown', 'PageDown', ' '].includes(e.key)
      if (!down && !up) return
      e.preventDefault()
      const t = target(), to = down ? ALL.find((x) => x > t + 0.1) : ALL.filter((x) => x < t - 0.1).pop()
      if (to !== undefined) toY(y(to), { duration: Math.min(2, 0.4 + Math.abs(to - t) * 0.8) })
    }

    // ---------- text ----------
    const parts = BENEFITS.map((b, i) => {
      const a = el.querySelector(`#b-${b.id}`), swap = find('swap', i)
      return { a, i, swap, come: find(i ? 'leg' : 'rise', i), end: SEGS[SEGS.indexOf(swap) + 1].b, lines: a.querySelectorAll('.mask > span'), one: a.querySelector('.beat-a'), two: a.querySelector('.beat-b') }
    })
    // beside the photo, or below it on a phone, always clear of the road
    const place = () => {
      const m = s.map
      for (const { a, i } of parts) {
        const o = m.nodes[i + 1], edge = o.side * (m.R + m.wide / 2) + o.x, c = a.style, wet = i % 2 === 0
        // at every other stop the words stand on the sea, past the shallow water
        const top = m.tall ? m.R : -m.v * 0.25, sea = wet && Math.max(...Array.from({ length: 12 }, (_, k) => m.coast(o.y + top + (m.v * (m.tall ? 0.26 : 0.5) * k) / 11))) + (m.tall ? 40 : 62) * m.u
        if (m.tall) Object.assign(c, { top: `${m.mid + m.R + m.wide / 2 + 14}px`, left: `${wet ? sea : 20}px`, right: `${o.side > 0 ? m.W - o.x - m.R + m.wide / 2 + 16 : 14}px`, translate: 'none' })
        else Object.assign(c, { top: `${m.mid}px`, left: `${wet ? sea : m.W * 0.05}px`, right: `${o.side > 0 ? 24 : m.W - edge + m.W * 0.03}px`, translate: '0 -50%' })
      }
    }
    place()
    const set = (n, o, dy) => { n.style.opacity = o; n.style.transform = `translate3d(0,${dy}px,0)` }
    const words = (p) => {
      const gone = seg(p, RISE.a, RISE.a + 0.24)
      heroUi.current.style.opacity = 1 - gone
      heroUi.current.style.visibility = gone >= 1 ? 'hidden' : 'visible'
      heroUi.current.style.transform = `translate3d(0,${still ? 0 : gone * -36}px,0)`
      for (const q of parts) {
        const on = p > q.come.b - 0.42 && p < q.end + 0.42
        if (q.on !== on) { q.on = on; q.a.style.visibility = on ? 'visible' : 'hidden' }
        if (!on) continue
        const b = q.come.b, left = seg(p, q.end + 0.08, q.end + (q.i === BENEFITS.length - 1 ? 0.22 : 0.36))
        set(q.a, 1 - left, still ? 0 : drift(s, p, q.i)) // the words travel with the map
        q.lines.forEach((n, k) => { n.style.transform = `translate3d(0,${still ? 0 : (1 - out(seg(p, b - 0.4 + k * 0.07, b - 0.08 + k * 0.07))) * 115}%,0)` })
        const one = out(seg(p, b - 0.24, b + 0.04)), bye = seg(p, q.swap.a + 0.02, q.swap.a + 0.18), two = out(seg(p, q.swap.a + 0.18, q.swap.b))
        set(q.one, one * (1 - bye), still ? 0 : (1 - one) * 22 - bye * 18)
        set(q.two, two, still ? 0 : (1 - two) * 22)
      }
    }

    // ---------- frame ----------
    // The film starts on the first calm frame, so the work of loading the page never disturbs the first strokes
    const film = (now, dt) => {
      const k = HERO[0].photo, gone = now - (frame.t0 ??= now)
      const ready = s.playing || s.hi[k]?.ok || (s.soft[k] && gone > 2.5) || gone > 8, lit = !s.lens || s.lens.lost || s.lens.ready, go = ready && lit
      const rate = !start.current && dt > 0.04 && gone < 0.7 ? 0 : go ? (fast.current && start.current < OPEN ? 5 : 1) : clamp((WAIT - start.current) / 0.35)
      start.current += Math.min(dt, 0.05) * rate
      s.stall = (s.stall || 0) + dt * Math.max(0, 1 - rate)
      const t = start.current
      if (go && t >= WAIT) s.playing = true
      if (t > TEXT) setBare(false)
      if (t >= INTRO) { mode = 'run'; s.playing = false; s.t1 = now; s.rest(); s.hero.t0 = now - 1.4; setIntro(false); auto = now }
      return t
    }
    const frame = (n) => {
      raf = requestAnimationFrame(frame)
      const now = n / 1000, dt = last ? Math.min(0.1, now - last) : 0.016
      if (last && seen && !document.hidden) s.pace(dt * 1000)
      last = now
      if (!seen || document.hidden) { last = 0; return }
      const t = mode === 'intro' ? film(now, dt) : null, want = target()
      if (still) p = ALL.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a))
      else {
        const step = (want - p) * (1 - Math.exp(-dt / 0.06)), cap = CAP * dt, before = p
        p += Math.max(-cap, Math.min(cap, step))
        if (Math.abs(want - p) < 1e-4) p = want
        if (before <= RISE.a && p > RISE.a && s.busy(now)) { s.hero.t0 -= dt * 4; p = RISE.a } // first finish the change of photo, quickly
      }
      if (mode !== 'intro' && !still && p < 0.05 && now - Math.max(auto, touched.current) > 5.2) { auto = now; if (s.go(s.place + 1, now)) setCur(s.place) }
      // at a stop the wind, the sea and the boats go on. On a phone 30 times a second, which is enough for them and spares the battery.
      const moving = p !== lastP || Math.abs(s.tx - s.mx) + Math.abs(s.ty - s.my) > 0.004
      const alive = !still && p < LAST.b && now - drawn > (touch ? 0.03 : 0)
      if (mode === 'intro' || p < RISE.b || moving || s.dirty || alive) { s.dirty = false; drawn = now; s.render(now, t, p); lastP = p }
      if (p !== shown) { words(p); shown = p }
    }

    const io = ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onToggle: (x) => { seen = x.isActive } })
    let lw = innerWidth, lh = innerHeight
    const size = () => {
      // the address bar of a phone comes and goes: not a new size
      if (matchMedia('(pointer: coarse)').matches && innerWidth === lw && Math.abs(innerHeight - lh) < 160) return
      lw = innerWidth
      lh = innerHeight
      s.resize()
      name()
      place()
      shown = -1
    }
    const gaze = (e) => { if (!still && e.pointerType === 'mouse') { s.tx = (e.clientX / innerWidth - 0.5) * 2; s.ty = (e.clientY / innerHeight - 0.5) * 2 } }
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('keydown', key)
    addEventListener('resize', size)
    addEventListener('pointermove', gaze)
    document.fonts?.ready.then(() => { name(); s.dirty = true })
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(idle)
      s.lens?.dispose()
      io.kill()
      scroll.guard = null
      removeEventListener('scroll', onScroll)
      removeEventListener('keydown', key)
      removeEventListener('resize', size)
      removeEventListener('pointermove', gaze)
    }
  }, [])

  // Scrolling waits for the end of the intro. The scrollbar stays, so the page never changes width.
  useEffect(() => {
    const l = scroll.lenis
    if (!intro) { l?.start(); onReady?.(); return }
    l?.stop()
    const no = (e) => { if (e.type !== 'keydown' || [' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) e.preventDefault() }, on = ['wheel', 'touchmove', 'keydown']
    on.forEach((n) => addEventListener(n, no, { passive: false }))
    return () => on.forEach((n) => removeEventListener(n, no))
  }, [intro])

  // Any tap, key or scroll runs the film fast to the photo
  useEffect(() => {
    if (!intro) return
    const skip = () => { fast.current = true }, on = ['pointerdown', 'keydown', 'wheel']
    on.forEach((n) => addEventListener(n, skip, { passive: true }))
    return () => on.forEach((n) => removeEventListener(n, skip))
  }, [intro])

  const sw = useRef(null), swipe = {
    onPointerDown: (e) => { sw.current = e.clientX },
    onPointerUp: (e) => { if (sw.current !== null && Math.abs(e.clientX - sw.current) > 45) pick(st.current.place + (e.clientX < sw.current ? 1 : -1)); sw.current = null },
  }
  return (
    <section ref={root} id="top" className="relative bg-ink" style={{ height: `${Math.round((SEGS.total + 1) * 100)}svh` }} aria-label="Welcome to Sousse">
      <div className="sticky top-0 h-lvh overflow-hidden">
        <canvas ref={cv} aria-hidden="true" className="absolute inset-0 size-full" />
        <div className="absolute inset-x-0 top-0 h-svh text-white">
          <div ref={heroUi} {...swipe} className={`absolute inset-0 touch-pan-y select-none transition-[opacity] duration-700 ${bare ? 'pointer-events-none [&>*]:opacity-[0.001]' : '[&>*]:opacity-100'} [&>*]:transition-opacity [&>*]:duration-700 [&>*]:will-change-[opacity]`}>
            <HeroText place={HERO[cur]} cur={cur} />
            <Places cur={cur} pick={pick} />
          </div>
          <TrailText />
        </div>
      </div>
    </section>
  )
}
