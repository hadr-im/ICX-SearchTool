// The same gold lens as the film, for use in the page
const T = Array.from({ length: 120 }, (_, i) => { const a = (i / 120) * Math.PI * 2, L = i % 10 === 0 ? 9 : 4.5; return `M${(250 + Math.cos(a) * 236).toFixed(1)} ${(250 + Math.sin(a) * 236).toFixed(1)}L${(250 + Math.cos(a) * (236 + L)).toFixed(1)} ${(250 + Math.sin(a) * (236 + L)).toFixed(1)}` }).join('')
const arc = (r, a, b) => `M${250 + Math.cos(a) * r} ${250 + Math.sin(a) * r}A${r} ${r} 0 0 1 ${250 + Math.cos(b) * r} ${250 + Math.sin(b) * r}`
const ALL = { viewBox: '0 0 500 500', className: 'absolute inset-0 size-full', fill: 'none' }
// Three pictures, one over the other: the two that turn are moved by the graphics card, so nothing is painted again meanwhile
export default function Ring({ id }) {
  const gold = `url(#m-${id})`
  return (
    <span className="lens-ring pointer-events-none absolute inset-0" aria-hidden="true">
      <svg {...ALL}>
        <defs><linearGradient id={`m-${id}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff3cf" /><stop offset=".3" stopColor="#e9c46f" /><stop offset=".55" stopColor="#a8752a" /><stop offset=".8" stopColor="#e9c46f" /><stop offset="1" stopColor="#fff3cf" /></linearGradient></defs>
        <circle cx="250" cy="250" r="214" strokeWidth="1.5" stroke={gold} />
      </svg>
      <svg {...ALL} className={`arcs ${ALL.className}`}><path strokeWidth="5" stroke={gold} d={arc(222, -0.98, 0.98) + arc(222, 2.16, 4.12)} /></svg>
      <svg {...ALL} className={`ticks ${ALL.className}`}><path stroke={gold} d={T} opacity=".75" /></svg>
    </span>
  )
}
