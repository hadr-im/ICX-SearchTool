import { useEffect, useRef } from 'react'
import { STEPS } from '../content.js'
import { back, gsap, reduced, rise, scroll, stayAt, toY } from '../lib.js'
import { Journey, SEGS, STOPS, told, where } from '../stage/journey.js'
import { Glass, NIGHT, pictures } from '../stage/glass.js'
import { COME } from './Openings.jsx'
import { exit, pass, warmBack } from './cover.js'
import { Free, hold, Say, Tint } from './CoverWords.jsx'
import { prepare } from '../stage/airport.js'
import { breathe, closest, descent, falls, opening, settles } from './opening.js'

const CAP = 1.6 // screens per second, the top speed of the film
const AHEAD = 0.3, CALM = 0.2 // how far ahead one scroll gesture can jump, in screens. CALM: while a ring fills
const STEP = 0.03 // a scroll this small is enough to go on to the next step
const NEAR = 0.004 // too faint to see, but the browser has it ready when it is needed
const clamp = (x) => Math.min(1, Math.max(0, x))
const seg = (t, a, b) => clamp((t - a) / (b - a))
const out = (t) => 1 - Math.pow(1 - t, 3)
const sm = (t) => t * t * (3 - 2 * t)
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
  const root = useRef(), cv = useRef(), track = useRef(), count = useRef(), knew = useRef(free)
  // the sheet answers after the page has come, or with another number than last time
  useEffect(() => {
    if (knew.current === free) return
    const first = knew.current == null
    knew.current = free
    gsap.killTweensOf(count.current)
    if (first && !reduced()) gsap.fromTo(count.current, { textContent: 0 }, { textContent: free, duration: 1.1, ease: 'power2.out', snap: { textContent: 1 } })
    else count.current.textContent = free
  }, [free])
  useEffect(() => {
    // coming: from the opportunities, under the way in, which hands over its lens and the photo of the cover, ready
    const still = reduced(), el = root.current, j = new Journey(cv.current, shots, p.color, pass.on ? pass.gift : opening.on ? { hush: true } : null)
    let landing = null, pose = null // the end of the opening (opening.js), when it lands here
    let coming = pass.on, raf, idle, from = null, heard = 0, held = false, last = 0, pp = 0, seen = true, off = false, jump = false, dir = 1, shown = -1, lastP = -1, drawn = 0, top = 0, long = 0, lastY = scrollY, R0 = 100
    const touch = matchMedia('(pointer: coarse)').matches
    j.still = still
    if (coming) {
      j.calm = pass.shown.then(() => new Promise((r) => setTimeout(r, 1600))) // nothing heavy while the cover comes in
      j.t1 = performance.now() / 1000 - 2 // the way in has just run a light along the frame: the next one waits
    }
    if (import.meta.env.DEV) window.__journey = j
    const cover = el.querySelector('.words'), say = cover.querySelector('.say'), num = el.querySelector('.free'), veil = el.querySelector('.veil'), dusk = veil.querySelector('.dusk'), cards = el.querySelector('.openings'), glass = new Glass(cards), end = shots[shots.length - 1]
    const wrap = cards.querySelector('.clearing'), haze = cards.querySelector('.haze')
    let pics = null, high = 0
    // ---------- scroll ----------
    const len = () => track.current.offsetHeight - innerHeight
    const target = () => (scroll.kept ? 1 : clamp((scrollY - top) / len())) * SEGS.total
    const y = (v) => top + (v / SEGS.total) * len()
    const inside = () => !scroll.kept && scrollY > top - 2 && scrollY < top + len() - 4
    scroll.guard = () => (inside() ? innerHeight * (['fill', 'hold'].includes(where(target()).k) ? CALM : AHEAD) : 0)
    // On the cover a scroll up leads back to the programmes (cover.js), once the film stands there for a moment: not at the end of a fast scroll through it
    let stood = 0, stirred = performance.now(), away = false
    const leave = (keys) => exit(id, rise, () => { away = true; el.style.visibility = 'hidden' }, keys)
    scroll.door = () => (cards.here ? { at: top + len() } : stood && !coming && !pass.on && performance.now() - stood > 350 ? { at: 0, out: () => leave() } : null)
    scroll.tug = (k) => { if (k && !cards.here) return; wrap.toggleAttribute('data-pull', k > 0); wrap.style.translate = k && !still ? `0 ${(k * 34).toFixed(1)}px` : '' }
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
      if (!inside() || opening.on || /INPUT|SELECT/.test(e.target.tagName) || (e.key === ' ' && e.target.tagName === 'BUTTON')) return
      const up = ['ArrowUp', 'PageUp'].includes(e.key) || (e.key === ' ' && e.shiftKey), down = !up && ['ArrowDown', 'PageDown', ' '].includes(e.key)
      if (!down && !up) return
      e.preventDefault()
      const t = target(), to = down ? ALL.find((x) => x > t + 0.1) : ALL.filter((x) => x < t - 0.1).pop()
      if (to !== undefined) toY(y(to), { duration: Math.min(2, 0.4 + Math.abs(to - t) * 0.8) })
      else if (up && stood && !e.repeat) leave(true)
    }
    // the number of free places leads straight to the opportunities, without running through the film
    const toCards = (e) => { e.preventDefault(); const h = document.getElementById('open-now-at'); jump = true; toY(h.getBoundingClientRect().top + scrollY, { immediate: true }) }
    num.addEventListener('click', toCards)
    // The browser scrolls to what gets the focus, and as the cards lie over the film it often ends in the film. Whoever tabs into them stays with them.
    const stay = () => requestAnimationFrame(() => { if (scrollY < top + len() - 2) { jump = SEGS.total - pp > 1; toY(top + len(), { immediate: true }) } })
    cards.addEventListener('focusin', stay)

    // ---------- words ----------
    const parts = STEPS.map((_, i) => {
      const a = el.querySelector(`#step-${i}`), come = SEGS.find((s) => s.k === (i ? 'leg' : 'rise') && s.i === i), end = SEGS.find((s) => s.k === 'hold' && s.i === i)
      return { a, i, from: come.b, end: end.b, lines: a.querySelectorAll('.mask > span'), words: a.querySelectorAll('.word') }
    })
    // where the cover had its words: left of the photo, or under the road on a phone
    const place = () => {
      top = track.current.getBoundingClientRect().top + scrollY
      long = len()
      j.top = say.offsetTop
      j.resize()
      const m = j.map // after resize, which plans a new one for a new size
      R0 = j.home.r
      hold(num, R0)
      for (const { a, i } of parts) {
        const [left, right] = m.words[i]
        Object.assign(a.style, { left: `${left}px`, right: `${m.W - right}px`, ...(m.tall ? { top: `${m.mid + m.R + m.wide / 2 + 14}px`, translate: 'none' } : { top: `${m.mid}px`, translate: '0 -50%' }) })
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
        set(q.a, (1 - left) * (pose ? pose.say : 1), still ? [0, 0] : j.drift(p, q.i))
        q.lines.forEach((n, k) => { n.style.transform = `translate3d(0,${still ? 0 : (1 - out(seg(t, 0.02 + k * 0.1, 0.38 + k * 0.1))) * 115}%,0)` })
        sayWords(q.words, seg(t, 0.28, 0.96))
      }
      // at the end of the dive the photo gets darker, and once it stands still also softer at the sides. It stays like that behind the opportunities
      const down = seg(p, DIVE.a, DIVE.b)
      dusk.style.opacity = seg(down, 0.4, 0.8)
      if (pics) pics.back.style.opacity = Math.max(NEAR, seg(down, 0.94, 1))
      // and they come out of a blur over it, in their place (the rest is in index.css). Also when somebody scrolls faster than the film.
      const past = !pose && scrollY > top + len() + innerHeight * 0.2, here = p > COME || past
      if (cards.here !== here) { cards.here = here; clearTimeout(cards.later); if (here) { cards.dataset.here = 'new'; cards.later = setTimeout(() => { cards.dataset.here = 'still' }, 2000) } else delete cards.dataset.here; high = 0 }
      // on the way back they fade and blur with the film, and are gone while the photo still fills the screen
      high = Math.max(high, p)
      const k = !here || past || high < COME + 0.07 ? 1 : seg(p, COME + 0.05, Math.min(high, DIVE.b - 0.02))
      if (wrap.k !== k) { wrap.k = k; wrap.style.opacity = k < 1 ? k * k * (3 - 2 * k) : ''; Object.assign(haze.style, k < 1 && !still ? { display: 'block', animation: 'none', opacity: seg(1 - k, 0, 0.5) * seg(k, 0, 0.25) } : { display: '', animation: '', opacity: '' }) }
    }

    // The last photo as the cards need it: behind them, frosted, and clear. Painted when it has come and nothing moves, before the dive at the latest.
    const paint = (now) => {
      const key = end[0], im = j.sharp(key), id = im && [j.W, j.H, im.naturalWidth].join()
      if (!im || pics?.id === id) return
      if (!now && pp < DIVE.a) return
      pics = pictures(im.bits || im, j.spread(end, { x: j.W / 2, y: j.vh / 2, r: j.deep }, j.H), j.W, j.H)
      pics.id = id
      veil.replaceChildren(dusk, pics.back)
      pics.back.style.opacity = pp < SEGS.total ? NEAR : 1
      cards.dataset.near = '1'
    }

    // The opening lands here: the camera comes down to the step of the visitor and its ring fills, or down into the photo of the cover, or into the
    // last one, and the open opportunities come out of their blur over it. Nobody lands between two steps.
    const comes = () => {
      const was = back.to?.y || 0, goal = closest(clamp((was - top) / len()) * SEGS.total, ALL), cards = goal === SEGS.total, n = cards ? STEPS.length - 1 : Math.max(0, STOPS.indexOf(goal))
      toY(goal ? Math.max(cards ? was : 0, y(goal)) : 0, { immediate: true })
      const a = cards ? DIVE.a : goal ? SEGS.find((s) => s.k === 'fill' && s.i === n).a - 0.1 : RISE.a + 0.8, pic = (i) => shots[i]?.[0], near = [pic(n), pic(n + 1), pic(n - 1)].filter(Boolean)
      const at = cards ? (k) => ({ p: a + (goal - a) * sm(seg(k, 0.06, 1)), fall: falls(seg(k, 0, 0.5)), say: 0 })
        : goal ? (k) => ({ p: a + (goal - a) * sm(seg(k, 0.4, 1)), fall: falls(seg(k, 0, 0.62)), say: seg(k, 0.42, 0.6) })
        : (k) => ({ p: a * (1 - settles(k)), fall: falls(seg(k, 0, 0.7), 0.62), say: 0, enter: k > 0.62 })
      return descent({
        time: cards ? 1.8 : goal ? 2 : 1.7, at,
        load: Promise.all(near.flatMap((k, i) => [j.load(k), ...(i < 2 && (goal || !i) ? [j.load(k, true)] : [])])),
        ahead: async (pause) => {
          while (j.lens?.async && !j.lens.ready && !j.lens.lost) await pause(20)
          await prepare(j.map, j.dpr, breathe())
          if (cards) { pp = DIVE.a; paint() } // the frosted photo behind them
        },
        warm: cards ? [0, 0.15, 0.4, 0.6, 0] : goal ? undefined : [0, 0.3, 0.6, 0],
        show: (q) => { pose = q; j.fall = q.fall; pp = q.p; j.render(performance.now() / 1000, pp); words(pp); if (pics) glass.draw(pics); if (q.enter) enter() },
        end: () => { pose = landing = null; j.fall = 1; pp = goal; shown = lastP = -1; last = 0; enter(!!goal); j.rest() },
      })
    }

    // ---------- frame ----------
    const frame = (n) => {
      raf = requestAnimationFrame(frame)
      if (away) return
      if (landing) return landing(n / 1000)
      lastY = scrollY
      const now = n / 1000, dt = last ? Math.min(0.1, now - last) : 0.016
      if (last && seen && !document.hidden) j.pace(dt * 1000)
      last = now
      if (!seen || document.hidden) { off ||= !seen; last = 0; return }
      const want = target()
      if (off || jump) { off = jump = false; pp = want; shown = lastP = -1 } // back from far away: straight to this place
      if (still) pp = ALL.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a))
      else {
        const step = (want - pp) * (1 - Math.exp(-dt / 0.06)), cap = CAP * dt * (want < pp && pp > COME ? 0.6 : 1) // slower while the opportunities fade
        pp += Math.max(-cap, Math.min(cap, step))
        if (Math.abs(want - pp) < 1e-4) pp = want
      }
      // on the map the wind and the birds go on, on a phone 30 times a second. Behind the opportunities the photo stands still.
      if (pp !== lastP) stirred = performance.now()
      if (pp < 0.03) stood ||= performance.now()
      else stood = 0
      const moving = pp !== lastP || Math.abs(j.tx - j.mx) + Math.abs(j.ty - j.my) > 0.004
      const alive = !still && pp < SEGS.total - 0.01 && now - drawn > (touch ? 0.03 : 0)
      const sharp = coming && j.hi[shots[0][0]]?.ok
      if (moving || j.dirty || alive) { j.dirty = false; drawn = now; j.render(now, pp); lastP = pp }
      if (sharp) { coming = false; pass.arrive() } // the cover is on the screen: the way in can go
      if (pp > STOPS[1]) paint(!moving && holds(pp))
      if (pp !== shown || (pp >= SEGS.total && !cards.here)) { words(pp); shown = pp }
      if (pics) { glass.draw(pics); glass.cover(pics, pp >= SEGS.total && scrollY > top + long + 1) }
    }

    // not a ScrollTrigger: that keeps the length the page had at the start, and the cards come later and change with the filters
    const io = new IntersectionObserver((all) => { seen = all[all.length - 1].isIntersecting })
    io.observe(el)
    let lw = innerWidth, lh = innerHeight
    const size = () => {
      clearTimeout(again)
      again = setTimeout(ready, 600)
      if (touch && innerWidth === lw && Math.abs(innerHeight - lh) < 160) return // the address bar of a phone comes and goes
      lw = innerWidth
      lh = innerHeight
      const was = lastY, film = (was - top) / long, rest = was - top - long
      place()
      shown = -1
      stayAt(top + (rest < -4 ? film * long : long + rest), () => { jump = true; wait(160) })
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
    // the pictures for the way back, while the visitor reads and nothing moves
    let dead = false, again
    const pause = (ms) => new Promise((r) => setTimeout(r, ms)), quiet = async () => { do await pause(120); while (!dead && (performance.now() - stirred < 500 || coming || opening.on || pass.on || document.hidden)); if (dead) throw new Error('gone') }
    const ready = () => warmBack(id, quiet).catch(() => {})
    const settled = coming ? 900 : 2200
    Promise.all([pass.shown, opening.over]).then(() => pause(settled)).then(ready)

    // the cover comes in: the logo out of a blur, like in the opportunities, then the words and the number.
    // From the opportunities they are there already: the way in has brought them.
    // After the opening they come when the camera is almost down, and are there at once further down the page (now).
    let come = null
    const enter = (now) => { if (now) come?.progress(1); else come?.play(); come = null }
    const ctx = gsap.context(() => {
      if (still || coming) return
      const all = gsap.timeline({ delay: opening.on ? 0 : 0.25, paused: opening.on })
        .from('h1 .mark', { opacity: 0, filter: 'blur(18px)', duration: 1.5, ease: 'power2.out', clearProps: 'filter' })
        .from('h1 .name', { opacity: 0, filter: 'blur(14px)', duration: 1.4, ease: 'power2.out', clearProps: 'filter' }, 0.22)
        .from('.words p', { opacity: 0, y: 16, duration: 0.6, ease: 'power2.out' }, 0.75)
        .from('.free .in', { opacity: 0, scale: 0.9, duration: 0.7, ease: 'power2.out' }, 0.8)
      if (free) all.fromTo(count.current, { textContent: 0 }, { textContent: free, duration: 1.3, ease: 'power2.out', snap: { textContent: 1 } }, 0.9)
      if (opening.on) come = all
    }, el)
    if (opening.on) landing = comes()
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      clearTimeout(idle)
      clearTimeout(again)
      ctx.revert()
      if (!j.lens?.kept) j.lens?.dispose() // the one of the way in stays for the next time
      io.disconnect()
      scroll.guard = scroll.door = scroll.tug = null
      num.removeEventListener('click', toCards)
      cards.removeEventListener('focusin', stay)
      hears.forEach(([n, f]) => removeEventListener(n, f))
      document.removeEventListener('visibilitychange', awake)
      removeEventListener('keydown', key)
      removeEventListener('resize', size)
      removeEventListener('pointermove', gaze)
    }
  }, [])

  return (
    <div ref={root} className="relative">
      <div className="sticky top-0 h-lvh overflow-hidden">
        <canvas ref={cv} aria-hidden="true" className="absolute inset-0 size-full" />
        {/* the last photo behind the opportunities, painted by `paint` */}
        <div aria-hidden="true" className="veil pointer-events-none absolute inset-0 [&>canvas]:absolute [&>canvas]:inset-0 [&>canvas]:size-full">
          <div className="dusk absolute inset-0 opacity-0 will-change-[opacity]" style={{ background: NIGHT }} />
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
              <p className="font-display text-[1.2rem] font-[500] leading-tight md:text-[1.45rem]">Step {i + 1} of {STEPS.length}</p>
              <h2 className="mt-2.5 text-[clamp(2.2rem,min(5.1vw,10.5svh),5.2rem)] md:portrait:text-[3.6rem] max-md:[@media(max-height:620px)]:text-[1.9rem]">{halves(a).map((l) => <span className="mask" key={l}><span>{l}</span></span>)}</h2>
              <p className="mt-3 max-w-[27rem] text-[1.05rem] text-ink/85 md:mt-5 md:text-[1.2rem] md:portrait:text-[1.4rem] max-md:[@media(max-height:620px)]:mt-2 max-md:[@media(max-height:620px)]:text-[0.93rem] max-md:[@media(max-height:620px)]:leading-snug"><Words>{b}</Words></p>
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
