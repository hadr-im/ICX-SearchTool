import { useEffect, useRef, useState } from 'react'
import { ScrollTrigger, reduced, scroll, toY } from '../lib.js'
import { Stage, SEGS, STOPS, INTRO, WAIT, OPEN, TEXT } from '../stage/Stage.js'
import { HERO, BENEFITS } from '../content.js'
import { HeroText, Places } from './Hero.jsx'

const clamp = (x) => Math.min(1, Math.max(0, x)), seg = (t, a, b) => clamp((t - a) / (b - a)), out = (t) => 1 - Math.pow(1 - t, 3)
const find = (k, i, beat) => SEGS.find((s) => s.k === k && s.i === i && (beat === undefined || s.beat === beat))
let played = false
export default function StageSection({ onReady }) {
  const root = useRef(), cv = useRef(), heroUi = useRef(), st = useRef(), [cur, setCur] = useState(0), [intro, setIntro] = useState(() => !played && !reduced() && !location.hash), [bare, setBare] = useState(intro), start = useRef(0), touched = useRef(0), fast = useRef(false)

  useEffect(() => {
    const still = reduced(), s = (st.current = new Stage(cv.current, intro)), el = root.current; s.still = still; let raf, last = 0, p = 0, seen = true, idle, dir = 1, shown = -1, lastP = -1, mode = intro ? 'intro' : 'run', auto = 0
    played = true; if (import.meta.env.DEV) window.__stage = s
    // the count of the intro stands where the name of the place will appear
    const name = () => { const n = el.querySelector('[data-name]'), b = n?.getBoundingClientRect(); if (b?.height) { const size = parseFloat(getComputedStyle(n).fontSize); s.name = { size, y: b.top - cv.current.getBoundingClientRect().top + b.height / 2 + size * 0.3 } }
      const h = el.querySelector('[data-title]'); if (!h) return; const r = document.createRange(), z = parseFloat(getComputedStyle(h).fontSize), top = cv.current.getBoundingClientRect().top; r.selectNodeContents(h); const q = r.getBoundingClientRect()
      // the baseline, measured with an empty inline box
      const i = document.createElement('span'); i.style.cssText = 'display:inline-block;width:0;height:0'; h.append(i); s.title = { size: z, x: q.left, w: q.width, y: i.getBoundingClientRect().bottom - top }; i.remove() }; name()
    const len = () => el.offsetHeight - innerHeight, target = () => clamp((scrollY - el.offsetTop) / len()) * SEGS.total, y = (v) => el.offsetTop + (v / SEGS.total) * len()
    const inside = () => scrollY > el.offsetTop - 2 && scrollY < el.offsetTop + len() - 4
    scroll.guard = () => (inside() ? innerHeight * 0.3 : 0)
    // never leave someone parked between two stops: finish the move they started
    const settle = () => { if ((import.meta.env.DEV && window.__hold) || !scroll.lenis || mode === 'intro' || !inside()) return; const t = target(), S = SEGS.find((x) => t <= x.b); if (!S || S.k === 'hold' || (S.k === 'hero' && t < 0.02)) return; const u = (t - S.a) / (S.b - S.a), fwd = S.k === 'hero' ? dir > 0 && u > 0.35 : dir > 0 ? u > 0.06 : u > 0.94; let to = fwd ? (S.k === 'outro' ? SEGS.total : S.k === 'hero' ? STOPS[0] : S.b + 0.2) : S.k === 'leg' && S.i === 0 ? 0 : S.a - 0.2; to = Math.max(0, Math.min(SEGS.total, to)); toY(y(to), { duration: Math.max(0.5, Math.abs(to - t) * 1.15), easing: (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2), force: false }) }
    const onScroll = () => { const t = target(); if (Math.abs(t - onScroll.t) > 0.002) dir = t > onScroll.t ? 1 : -1; onScroll.t = t; clearTimeout(idle); idle = setTimeout(settle, 170) }; onScroll.t = 0
    addEventListener('scroll', onScroll, { passive: true })
    const key = (e) => { if (!inside() || mode === 'intro' || /INPUT|SELECT/.test(e.target.tagName)) return; const f = ['ArrowDown', 'PageDown', ' '].includes(e.key), b = ['ArrowUp', 'PageUp'].includes(e.key); if (e.key === ' ' && e.target.tagName === 'BUTTON') return; if (p < 0.2 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { pick(st.current.place + (e.key === 'ArrowRight' ? 1 : -1)); return } if (!f && !b) return; e.preventDefault(); const t = target(), all = [0, ...STOPS, SEGS.total], n = f ? all.find((x) => x > t + 0.1) : all.filter((x) => x < t - 0.1).pop(); if (n !== undefined) toY(y(n), { duration: Math.min(2.6, 0.5 + Math.abs(n - t) * 1) }) }
    addEventListener('keydown', key)
    const parts = BENEFITS.map((b, i) => { const a = el.querySelector(`#b-${b.id}`); return { a, lines: a.querySelectorAll('.mask > span'), t1: a.querySelector('.beat-a'), t2: a.querySelector('.beat-b'), leg: find('leg', i), swap: find('swap', i), next: find('leg', i + 1) || SEGS[SEGS.length - 1] } })
    const set = (n, o, dy) => { n.style.opacity = o; n.style.transform = `translate3d(0,${dy}px,0)` }
    const words = (p) => { const h = 1 - seg(p, 0.2, 0.2 + 0.2); heroUi.current.style.opacity = h; heroUi.current.style.visibility = h <= 0 ? 'hidden' : 'visible'; heroUi.current.style.transform = `translate3d(0,${still ? 0 : (1 - h) * -40}px,0)`
      for (const q of parts) { const L = q.leg.b - q.leg.a, on = p > q.leg.a + L * 0.76 && p < q.next.a + 0.32; if (q.on !== on) { q.on = on; q.a.style.visibility = on ? 'visible' : 'hidden' } if (!on) continue
        const off = seg(p, q.next.a, q.next.a + 0.24); q.a.style.opacity = 1 - off; q.a.style.transform = `translate3d(0,${still ? 0 : -50 * off}px,0)`
        q.lines.forEach((n, k) => { const u = out(seg(p, q.leg.a + L * (0.78 + k * 0.05), q.leg.a + L * (0.94 + k * 0.05))); n.style.transform = `translate3d(0,${(still ? 0 : 1 - u) * 112}%,0)` })
        const i1 = out(seg(p, q.leg.a + L * 0.88, q.leg.b)), o1 = seg(p, q.swap.a + 0.04, q.swap.a + 0.3), i2 = out(seg(p, q.swap.a + 0.4, q.swap.b)); set(q.t1, i1 * (1 - o1), still ? 0 : (1 - i1) * 24 - o1 * 24); set(q.t2, i2, still ? 0 : (1 - i2) * 24) } }
    const frame = (n) => { raf = requestAnimationFrame(frame); const now = n / 1000, dt = last ? Math.min(0.1, now - last) : 0.016; if (last && seen && !document.hidden) s.pace(dt * 1000); last = now; if (!seen || document.hidden) { last = 0; return }
      // the film starts on the first calm frame, so the work of loading the page never disturbs the first strokes
      let t = null; if (mode === 'intro') { const k = HERO[0].photo, gone = now - (frame.t0 ??= now), ready = s.playing || s.hi[k]?.ok || (s.soft[k] && gone > 2.5) || gone > 8, lit = !s.lens || s.lens.lost || s.lens.ready, go = ready && lit, rate = !start.current && dt > 0.04 && gone < 0.7 ? 0 : go ? (fast.current && start.current < OPEN ? 5 : 1) : clamp((WAIT - start.current) / 0.35); start.current += Math.min(dt, 0.05) * rate; s.stall = (s.stall || 0) + dt * Math.max(0, 1 - rate); t = start.current; if (go && t >= WAIT) s.playing = true; if (t > TEXT) setBare(false); if (t >= INTRO) { mode = 'run'; s.playing = false; s.t1 = now; s.rest(); s.hero.t0 = now - 1.4; setIntro(false); auto = now } }
      const want = target(); if (still) { const all = [0, ...STOPS, SEGS.total]; p = all.reduce((a, b) => (Math.abs(b - want) < Math.abs(a - want) ? b : a)) } else { const d = (want - p) * (1 - Math.exp(-dt / 0.06)), cap = 1.55 * dt; p += Math.max(-cap, Math.min(cap, d)); if (Math.abs(want - p) < 1e-4) p = want }
      if (mode !== 'intro' && !still && p < 0.05 && now - Math.max(auto, touched.current) > 5.2) { auto = now; if (s.go(s.place + 1, now)) setCur(s.place) }
      const moving = Math.abs(s.tx - s.mx) + Math.abs(s.ty - s.my) > 0.004
      if (mode === 'intro' || p < 2 || p !== lastP || moving || s.dirty) { s.dirty = false; s.render(now, t, p); lastP = p } if (p !== shown) { words(p); shown = p } }
    const io = ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onToggle: (x) => { seen = x.isActive } })
    let lw = innerWidth, lh = innerHeight; const size = () => { const touch = matchMedia('(pointer: coarse)').matches; if (touch && innerWidth === lw && Math.abs(innerHeight - lh) < 160) return; lw = innerWidth; lh = innerHeight; s.resize(); name(); shown = -1 }
    const gaze = (e) => { if (!still && e.pointerType === 'mouse') { s.tx = (e.clientX / innerWidth - 0.5) * 2; s.ty = (e.clientY / innerHeight - 0.5) * 2 } }
    addEventListener('resize', size); addEventListener('pointermove', gaze); document.fonts?.ready.then(() => { name(); s.dirty = true }); raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); s.lens?.dispose(); clearTimeout(idle); io.kill(); scroll.guard = null; removeEventListener('scroll', onScroll); removeEventListener('keydown', key); removeEventListener('resize', size); removeEventListener('pointermove', gaze) }
  }, [])
  useEffect(() => { const l = scroll.lenis; if (!intro) { l?.start(); onReady?.(); return }
    // scrolling waits for the end of the intro. The scrollbar stays, so the page never changes width.
    l?.stop(); const no = (e) => { if (e.type !== 'keydown' || [' ', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) e.preventDefault() }, on = ['wheel', 'touchmove', 'keydown']; on.forEach((n) => addEventListener(n, no, { passive: false })); return () => on.forEach((n) => removeEventListener(n, no)) }, [intro])
  const pick = (i) => { const s = st.current, now = performance.now() / 1000; touched.current = now + 6; if (s.go(i, now)) setCur(s.place) }
  const skip = () => { fast.current = true }
  // any tap, key or scroll runs the film fast to the photo
  useEffect(() => { if (!intro) return; const on = ['pointerdown', 'keydown', 'wheel']; on.forEach((n) => addEventListener(n, skip, { passive: true })); return () => on.forEach((n) => removeEventListener(n, skip)) }, [intro])
  const sw = useRef(null), swipe = { onPointerDown: (e) => { sw.current = e.clientX }, onPointerUp: (e) => { if (sw.current !== null && Math.abs(e.clientX - sw.current) > 45) pick(st.current.place + (e.clientX < sw.current ? 1 : -1)); sw.current = null } }
  return (
    <section ref={root} id="top" className="relative bg-ink" style={{ height: `${Math.round((SEGS.total + 1) * 100)}svh` }} aria-label="Welcome to Sousse">
      <div className="sticky top-0 h-lvh overflow-hidden"><canvas ref={cv} aria-hidden="true" className="absolute inset-0 size-full" />
        <div className="absolute inset-x-0 top-0 h-svh text-white">
          <div ref={heroUi} {...swipe} className={`absolute inset-0 touch-pan-y select-none transition-[opacity] duration-700 ${bare ? 'pointer-events-none [&>*]:opacity-[0.001]' : '[&>*]:opacity-100'} [&>*]:transition-opacity [&>*]:duration-700 [&>*]:will-change-[opacity]`}>
            <HeroText place={HERO[cur]} cur={cur} />
            <Places cur={cur} pick={pick} />
          </div>
          {BENEFITS.map((b, i) => (
            <article key={b.id} id={`b-${b.id}`} className={`invisible absolute inset-x-5 top-[56.5svh] md:inset-x-auto md:top-1/2 md:w-[min(36rem,40vw)] md:-translate-y-0 ${i % 2 ? 'md:right-10 lg:right-[5vw]' : 'md:left-10 lg:left-[5vw]'}`}>
              <div className="md:-translate-y-1/2"><h2 className="text-[clamp(2.3rem,min(5.4vw,10.5vh),5.6rem)]">{b.title.map((l) => <span className="mask" key={l}><span>{l}</span></span>)}</h2>
                <div className="relative mt-4 grid text-[1.05rem] md:text-[1.25rem] [&>*]:[grid-area:1/1]"><p className="beat-a max-w-[31rem]">{b.a}</p><div className="beat-b max-w-[31rem]"><p>{b.b}</p>{b.list && <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 md:hidden">{b.list.map(([c, t]) => <li key={c}><span className="font-display text-[1.15rem] font-[600] text-sun">{c}</span> {t}</li>)}</ul>}</div></div></div>
            </article>))}
        </div>
      </div>
    </section>)
}
