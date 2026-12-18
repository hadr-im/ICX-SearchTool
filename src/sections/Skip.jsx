// A quiet way past a film, for a visitor who has seen enough: plain dark blue words in the corner, no button around them (Selim).
// The maps keep that corner free of drawings (`skipAt`). The film shows it with data-on and turns it white with data-dark, where the
// ground is dark, through a ref, and does the jump itself.
export default function Skip({ ref, label, name, className = '' }) {
  return (
    <button ref={ref} type="button" aria-label={name} className={`skip group invisible flex min-h-11 items-center gap-2 whitespace-nowrap px-3 text-[0.98rem] font-[500] text-ink opacity-0 [transition:opacity_500ms_var(--ease-out),visibility_500ms,color_500ms] data-[dark='1']:text-white data-[on='1']:visible data-[on='1']:opacity-100 motion-reduce:transition-none ${className}`}>
      {label}
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 transition-transform duration-200 group-hover:translate-y-0.5" aria-hidden="true"><path d="M3.5 6 8 10.5 12.5 6" /></svg>
    </button>
  )
}
