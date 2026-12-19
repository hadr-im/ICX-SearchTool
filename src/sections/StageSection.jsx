import { useEffect, useRef, useState } from 'react'
import { ScrollTrigger, back, reduced, scroll, spot, stayAt, toY } from '../lib.js'
import { Stage, SEGS, STOPS, INTRO, WAIT, OPEN, TEXT } from '../stage/Stage.js'
import { prepare } from '../stage/map.js'
import { painted } from '../stage/backdrop.js'
import { drift, told, where } from '../stage/trail.js'
import { HERO, BENEFITS, COMMITTEE } from '../content.js'
import { HeroText, Places } from './Hero.jsx'
import TrailText, { HomeText } from './TrailText.jsx'
import Skip from './Skip.jsx'
import { breathe, closest, descent, falls, opening, settles } from './opening.js'

const CAP = 1.6 // screens per second, the top speed of the film
const AHEAD = 0.3, CALM = 0.2 // how far ahead one scroll gesture can jump, in screens. CALM: while a ring fills, so it is always seen
const STEP = 0.03 // a scroll this small is enough to go on to the next stop
const clamp = (x) => Math.min(1, Math.max(0, x))
const seg = (t, a, b) => clamp((t - a) / (b - a))
const out = (t) => 1 - Math.pow(1 - t, 3)
const sm = (t) => t * t * (3 - 2 * t)
const find = (k, i) => SEGS.find((s) => s.k === k && s.i === i)
const holds = (p) => SEGS.find((s) => (s.k === 'hold' || s.k === 'stay') && p >= s.a && p <= s.b)
const RISE = find('rise', 0), [HOME, TELL, STAY, LEAVE] = ['home', 'tell', 'stay', 'leave'].map((k) => SEGS.find((s) => s.k === k)), ALL = [0, ...STOPS, SEGS.total]
const INKED = BENEFITS.flatMap((b, i) => (b.ink ? [[find(i ? 'leg' : 'rise', i), find('leg', i + 1)]] : [])) // the stops with dark words
let played = false

export default function StageSection({ onReady }) {
  const root = useRef(), cv = useRef(), heroUi = useRef(), st = useRef(), skip = useRef()
  const [to] = useState(() => back.to) // the place of a visitor who returns to this tab
  const [cur, setCur] = useState(to?.place || 0)
  const [intro, setIntro] = useState(() => !played && !reduced() && !location.hash && !to && !opening.on)
  const [bare, setBare] = useState(intro)
  const start = useRef(0), touched = useRef(0), fast = useRef(false)

  const pick = (i) => {
    const s = st.current, now = performance.now() / 1000
    touched.current = now + 6
    if (s.go(i, now)) setCur(s.place)
  }

  useEffect(() => {
    const still = reduced(), el = root.current, s = (st.current = opening.on ? new Stage(cv.current, true, null) : new Stage(cv.current, intro))
    let coming = null, pose = null // the end of the opening (opening.js), when it lands here
    let raf, idle, from = null, heard = 0, held = false, last = 0, p = 0, seen = true, off = false, jump = false, dir = 1, shown = -1, lastP = -1, mode = intro ? 'intro' : 'run', auto = 0, drawn = 0, long = 0, lastY = scrollY
    const touch = matchMedia('(pointer: coarse)').matches
    s.still = still
    played = true
    if (import.meta.env.DEV) window.__stage = s

    // Where the words of the hero stand, for the intro: its count stands where the name of the place will appear
    const name = () => {
      const top = cv.current.parentElement.getBoundingClientRect().top, n = el.querySelector('[data-name]'), b = n?.getBoundingClientRect()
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
    scroll.guard = () => (inside() ? innerHeight * (['fill', 'hold', 'swap', 'tell', 'stay'].includes(where(target()).k) ? CALM : AHEAD) : 0)

    scroll.door = () => (p > SEGS.total - 0.02 ? { at: el.offsetTop + len() } : null) // the programmes are there

    // One scroll, one stop. A gesture that starts at a stop always goes on to the next one, however small it is,
    // and nobody is ever left between two stops: the move they started is finished, until the ring is full.
    const next = (a, b) => (dir > 0 ? ALL.find((x) => x > b) : ALL.filter((x) => x < a).pop())
    const settle = () => {
      const l = scroll.lenis
      if ((import.meta.env.DEV && window.__hold) || !l || mode === 'intro' || held || !inside()) return
      const t = target(), goal = clamp((l.targetScroll - el.offsetTop) / len()) * SEGS.total, at = holds(goal)
      if (Math.abs(goal - t) > 0.004) dir = goal > t ? 1 : -1
      if (goal < 0.01 || goal >= SEGS.total || (at && (at !== from?.at || Math.abs(goal - from.t) < STEP))) return
      const to = at ? next(at.a, at.b) : next(goal, goal)
      if (to !== undefined) toY(y(to), { duration: Math.max(0.5, Math.abs(to - t) * 1.2), easing: (x) => 1 - Math.pow(1 - x, 2), force: false })
    }
    // from: the stop where the gesture started, if everything was calm there
    const begin = () => { const t = target(); from = Math.abs(t - p) < 0.02 && Math.abs(scroll.lenis?.velocity || 0) < 2 ? { t, at: holds(t) } : null }
    const wait = (ms) => { clearTimeout(idle); idle = setTimeout(settle, ms) }
    const wheel = () => { const now = performance.now(); if (now - heard > 150) begin(); heard = now; wait(110) }
    const down = () => { held = true; begin() }
    const up = (e) => { if (e.touches.length) return; held = false; wait(40) }
    const onScroll = () => {
      const t = target()
      if (Math.abs(t - onScroll.t) > 0.002) dir = t > onScroll.t ? 1 : -1
      onScroll.t = t
      if (scroll.lenis?.isScrolling === 'native') { from = null; wait(160) } // the scrollbar, or the keys of the browser
    }
    onScroll.t = 0

    const key = (e) => {
      if (!inside() || mode === 'intro' || opening.on || /INPUT|SELECT/.test(e.target.tagName)) return
      if (e.key === ' ' && e.target.tagName === 'BUTTON') return
      if (p < 0.07 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { pick(st.current.place + (e.key === 'ArrowRight' ? 1 : -1)); return }
      const up = ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey), down = !up && ['ArrowDown', 'PageDown', ' '].includes(e.key)
      if (!down && !up) return
      e.preventDefault()
      const t = target(), to = down ? ALL.find((x) => x > t + 0.1) : ALL.filter((x) => x < t - 0.1).pop()
      if (to !== undefined) toY(y(to), { duration: Math.min(2, 0.4 + Math.abs(to - t) * 0.8) })
    }

    // The skip button, shown on the trail: straight to the committee, the end of the film, without running through the stops.
    // leap: the same for a jump from outside (Back, Forward), the film goes straight to the new place.
    const leap = () => { jump = true; clearTimeout(idle); from = null }
    scroll.leap = leap
    const toEnd = (e) => {
      s.load(COMMITTEE.photo)
      s.load(COMMITTEE.photo, true)
      leap()
      toY(y((STAY.a + STAY.b) / 2), { immediate: true })
      // from the keyboard, the words of the committee are next
      if (!e.detail) requestAnimationFrame(() => requestAnimationFrame(() => us.focus({ preventScroll: true })))
    }
    skip.current.addEventListener('click', toEnd)

    if (opening.on) {
      s.hero.cur = to?.place || 0
      coming = comes()
    } else if (to) {
      s.hero.cur = to.place
      p = to.p
      toY(p < SEGS.total ? y(p) : to.y, { immediate: true })
      // the photos of that place first, then everything appears at once
      const { i } = where(p), need = p < RISE.b ? [HERO[to.place].photo] : p > HOME.a ? [COMMITTEE.photo] : BENEFITS[i].shots.map((x) => x[0])
      el.style.opacity = 0
      Promise.race([Promise.all(need.map((n) => s.load(n))), new Promise((r) => setTimeout(r, 2500))]).then(() => { el.style.opacity = ''; el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' }) })
    }

    // The opening lands here: the camera comes down to the stop of the visitor and its ring fills, or down into the photo of the committee,
    // and the programmes appear over it. Nobody lands between two stops.
    function comes() {
      const goal = to ? closest(to.p, ALL) : SEGS.total, over = goal === SEGS.total, us = over || goal > HOME.b, n = us ? BENEFITS.length : STOPS.indexOf(goal)
      toY(over ? Math.max(to?.y || 0, y(goal)) : y(goal), { immediate: true })
      const far = over && scrollY > el.offsetTop + len() + innerHeight * 0.5 // on a phone further down the programmes, where the film is off the screen
      spot.p = goal
      spot.place = s.place
      const a = us ? HOME.a + (HOME.b - HOME.a) * 0.5 : find('fill', n).a - 0.1, near = us ? [COMMITTEE.photo, BENEFITS[n - 1].shots[0][0]] : [n, n + 1, n - 1].flatMap((i) => BENEFITS[i]?.shots[0][0] || HERO[s.place].photo)
      const at = far ? (k) => ({ p: goal, fall: 1, end: 0.72 + 0.28 * k })
        : over ? (k) => ({ p: a + (HOME.b - a) * settles(seg(k, 0, 0.72)), fall: falls(seg(k, 0, 0.6), 0.85), end: seg(k, 0.42, 1), mute: true })
        : us ? (k) => ({ p: k < 0.58 ? a + (HOME.b - a) * settles(k / 0.58) : HOME.b + (goal - HOME.b) * sm(seg(k, 0.58, 1)), fall: falls(seg(k, 0, 0.45), 0.85), end: 0 })
        : (k) => ({ p: a + (goal - a) * sm(seg(k, 0.4, 1)), fall: falls(seg(k, 0, 0.62)), end: 0 })
      const ahead = async (pause) => {
        while (s.lens?.async && !s.lens.ready && !s.lens.lost) await pause(20)
        if (!far) await prepare(s.map, s.dpr, breathe())
        // the photos behind the lenses of the programmes: the first one, or all of them where the screen changes them
        if (over) for (let i = 0; i < 60 && Object.keys(painted).length < (far ? 3 : 1); i++) await pause(50)
      }
      const down = descent({
        time: far ? 1 : over ? 2.2 : us ? 2.4 : 2, at, ahead, warm: far ? [0] : over ? [0, 0.15, 0.4, 0] : undefined,
        load: Promise.all(near.flatMap((k, i) => (i > (us ? 0 : 1) ? [s.load(k)] : [s.load(k), s.load(k, true)]))),
        show: (q) => { pose = q; s.fall = q.fall; if (!far) s.render(performance.now() / 1000, null, q.p); words((p = q.p)) },
        end: () => { pose = coming = null; s.fall = 1; s.hero.t0 = auto = performance.now() / 1000; p = over ? SEGS.total : goal; shown = lastP = -1; last = 0; s.rest() },
      })
      return down
    }

    // ---------- text ----------
    const parts = BENEFITS.map((b, i) => {
      const a = el.querySelector(`#b-${b.id}`), one = (q) => a.querySelector(q), all = (q) => a.querySelectorAll(q), come = find(i ? 'leg' : 'rise', i)
      return { a, i, from: come.b, end: SEGS.findLast((s) => s.k === 'hold' && s.i === i).b, lines: all('.mask > span'), one: one('.beat-a'), two: one('.beat-b'), first: all('.beat-a .word'), second: all('.beat-b .word') }
    })
    // beside the photo, or below it on a phone, always clear of the road
    const us = el.querySelector('#committee'), sink = el.querySelector('.sink'), ours = { veil: us.querySelector('.veil'), say: us.querySelector('.say'), logo: us.querySelector('.sign'), lines: us.querySelectorAll('.mask > span'), words: us.querySelectorAll('.word') }
    const place = () => {
      const m = s.map
      long = len()
      s.top = ours.say.offsetTop
      for (const { a, i } of parts) {
        const o = m.nodes[i + 1], edge = o.side * (m.R + m.wide / 2) + o.x, c = a.style, wet = i % 2 === 0
        // at every other stop the words stand on the sea, past the shallow water. The first ones a bit further, away from the port
        const top = m.tall ? m.R : -m.v * 0.25, sea = wet && Math.max(...Array.from({ length: 12 }, (_, k) => m.coast(o.y + top + (m.v * (m.tall ? 0.31 : 0.5) * k) / 11))) + (m.tall ? 40 : 62) * m.u
        if (m.tall) Object.assign(c, { top: `${m.mid + m.R + m.wide / 2 + 14}px`, left: `${wet ? sea : 20}px`, right: `${o.side > 0 ? m.W - o.x - m.R + m.wide / 2 + 16 : 14}px`, translate: 'none' })
        else Object.assign(c, { top: `${m.mid}px`, left: `${wet ? sea + (i ? 0 : Math.max(0, Math.min(m.W * 0.035, m.W - 456 - sea))) : m.W * 0.05}px`, right: `${o.side > 0 ? 24 : m.W - edge + m.W * 0.03}px`, translate: '0 -50%' })
      }
    }
    place()
    const set = (n, o, dy) => { n.style.opacity = o; n.style.transform = `translate3d(0,${dy}px,0)` }
    const words = (p) => {
      // The end: the committee fades while its photo comes a little closer, and the programmes appear over it.
      // late: on a phone the page can be past the end before the film is. Then they come anyway.
      const late = clamp((scrollY - el.offsetTop - len()) / (innerHeight * 0.25)), end = pose ? pose.end : Math.max(seg(p, LEAVE.a, LEAVE.b), late), bye = sm(seg(end, 0, 0.45))
      scroll.next?.(end, p > HOME.b - 0.3 || !!pose?.mute)
      ours.say.style.opacity = 1 - bye
      ours.say.style.transform = bye && !still ? `translate3d(0,${bye * -28}px,0)` : 'none'
      cv.current.style.transform = end && !still ? `scale(${1 + 0.07 * sm(end)})` : 'none'
      const trail = !pose && p > RISE.a + 0.3 && p < HOME.a + 0.5 // the skip button: on the map, until the committee comes
      if (skip.on !== trail) { skip.on = trail; skip.current.dataset.on = trail ? '1' : '' }
      const dark = !INKED.some(([a, b]) => p > a.a + 0.4 && p < b.a + 0.35) // white like the words of the stop, dark blue where those are
      if (skip.dark !== dark) { skip.dark = dark; skip.current.dataset.dark = dark ? '1' : '' }
      const gone = seg(p, RISE.a, RISE.a + 0.24)
      heroUi.current.style.opacity = 1 - gone
      heroUi.current.style.visibility = gone >= 1 ? 'hidden' : 'visible'
      heroUi.current.style.transform = `translate3d(0,${still ? 0 : gone * -36}px,0)`
      for (const q of parts) {
        const on = p > q.from - 0.2 && p < q.end + 0.42
        if (q.on !== on) { q.on = on; q.a.style.visibility = on ? 'visible' : 'hidden' }
        if (!on) continue
        const t = told(p, q.i), left = seg(p, q.end + 0.05, q.end + 0.28)
        set(q.a, 1 - left, still ? 0 : drift(s, p, q.i)) // the words travel with the map
        q.lines.forEach((n, k) => { n.style.transform = `translate3d(0,${still ? 0 : (1 - out(seg(t, 0.02 + k * 0.1, 0.38 + k * 0.1))) * 115}%,0)` })
        say(q.first, seg(t, 0.28, 0.96))
        if (!q.two) continue
        const bye = seg(t, 1, 1.22)
        set(q.one, 1 - bye, still ? 0 : bye * -18)
        say(q.second, seg(t, 1.2, 1.96))
      }
      // the committee: the words come when the camera is almost down
      const here = p > HOME.a + 0.5 && bye < 1
      if (ours.on !== here) { ours.on = here; us.style.visibility = here ? 'visible' : 'hidden' }
      if (!here) { if (bye < 1) sink.style.opacity = 0; return }
      const t = pose?.mute ? 0 : seg(p, HOME.b - 0.2, TELL.b)
      ours.veil.style.opacity = sink.style.opacity = seg(p, HOME.b - 0.34, HOME.b)
      const come = out(seg(t, 0, 0.45))
      ours.logo.style.opacity = come
      ours.logo.style.transform = still ? 'none' : `scale(${0.82 + 0.18 * come})`
      ours.lines.forEach((n, k) => { n.style.transform = `translate3d(0,${still ? 0 : (1 - out(seg(t, k * 0.1, 0.4 + k * 0.1))) * 115}%,0)` })
      say(ours.words, seg(t, 0.22, 1))
    }
    // one word after the other, as far as the ring is
    const say = (list, t) => {
      const n = list.length, wide = 5
      list.forEach((w, k) => {
        const e = out(clamp((t * (n + wide) - k) / wide))
        if (w.e === e) return
        w.e = e
        w.style.opacity = e
        w.style.transform = e < 1 && !still ? `translate3d(0,${(1 - e) * 14}px,0)` : 'none'
      })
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
      if (coming) return coming(n / 1000)
      lastY = scrollY
      const now = n / 1000, dt = last ? Math.min(0.1, now - last) : 0.016
      const parked = p > LEAVE.a && lastP > LEAVE.a && !s.dirty // the photo of the committee stands still while it fades, and behind the programmes
      if (last && seen && !document.hidden && !parked) s.pace(dt * 1000)
      last = now
      s.asleep = !seen || parked
      if (!seen || document.hidden) { if (!seen && !off) { spot.p = target(); scroll.next?.(1, true) } off ||= !seen; last = 0; return } // spot: past the film, its end
      if (off || jump) { off = jump = false; p = target(); shown = lastP = -1 } // back from another section, or a jump: straight to this place, without running through the film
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
      const alive = !still && now - drawn > (touch ? 0.03 : 0)
      if (mode === 'intro' || p < RISE.b || (p > LEAVE.a && lastP > LEAVE.a ? s.dirty : moving || s.dirty || alive)) { s.dirty = false; drawn = now; s.render(now, t, p); lastP = p }
      if (p !== shown) { words(p); shown = p }
      spot.p = p
      spot.place = s.place
    }

    const io = ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onToggle: (x) => { seen = x.isActive }, onRefresh: (x) => { seen = x.isActive } })
    let lw = innerWidth, lh = innerHeight
    const size = () => {
      // the address bar of a phone comes and goes: not a new size
      if (matchMedia('(pointer: coarse)').matches && innerWidth === lw && Math.abs(innerHeight - lh) < 160) return
      lw = innerWidth
      lh = innerHeight
      const was = lastY, film = was / long, rest = was - long
      s.resize()
      name()
      place()
      shown = -1
      if (mode !== 'intro') stayAt(rest < -4 ? film * long : long + rest, () => { jump = true; wait(160) })
    }
    const gaze = (e) => { if (!still && e.pointerType === 'mouse') { s.tx = (e.clientX / innerWidth - 0.5) * 2; s.ty = (e.clientY / innerHeight - 0.5) * 2 } }
    // a phone may take the graphics card away from a tab in the background
    const awake = () => { if (!document.hidden) s.mend() }
    document.addEventListener('visibilitychange', awake)
    const hears = [['scroll', onScroll], ['wheel', wheel], ['touchstart', down], ['touchend', up], ['touchcancel', up]]
    hears.forEach(([n, f]) => addEventListener(n, f, { passive: true }))
    addEventListener('keydown', key)
    addEventListener('resize', size)
    addEventListener('pointermove', gaze)
    document.fonts?.ready.then(() => { name(); place(); s.dirty = true })
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(idle)
      s.asleep = true
      s.lens?.dispose()
      io.kill()
      scroll.guard = scroll.door = null
      if (scroll.leap === leap) scroll.leap = null
      skip.current?.removeEventListener('click', toEnd)
      hears.forEach(([n, f]) => removeEventListener(n, f))
      document.removeEventListener('visibilitychange', awake)
      removeEventListener('keydown', key)
      removeEventListener('resize', size)
      removeEventListener('pointermove', gaze)
    }
  }, [])

  // Scrolling waits for the end of the intro.
  useEffect(() => {
    const l = scroll.lenis
    if (opening.on) { opening.over.then(() => onReady?.()); return }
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
    <section ref={root} id="top" data-tail={SEGS.total - STAY.a} className="relative bg-ink" style={{ height: `${Math.round((SEGS.total + 1) * 100)}svh` }} aria-label="Welcome to Sousse">
      <div className="sticky top-0 h-lvh overflow-hidden">
        <canvas ref={cv} aria-hidden="true" className="absolute inset-0 size-full" />
        <div aria-hidden="true" className="sink pointer-events-none absolute inset-0 opacity-0" />
        <div className="absolute inset-x-0 top-0 h-svh text-white">
          <div ref={heroUi} {...swipe} className={`absolute inset-0 touch-pan-y select-none transition-[opacity] duration-700 ${bare ? 'pointer-events-none [&>*]:opacity-[0.001]' : '[&>*]:opacity-100'} [&>*]:transition-opacity [&>*]:duration-700 [&>*]:will-change-[opacity]`}>
            <HeroText place={HERO[cur]} cur={cur} />
            <Places cur={cur} pick={pick} />
          </div>
          <TrailText />
          <HomeText />
          {/* bottom right, or in the middle of a phone, under the words and the road */}
          <Skip ref={skip} label="Skip to the end" name="Skip to the end of the trail" className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-10 -translate-x-1/2 wide:bottom-7 wide:left-auto wide:right-8 wide:translate-x-0" />
        </div>
      </div>
    </section>
  )
}
