// What stands over the photo on the cover of a programme: its warm shade, the official logo with the text, and the number of free places.
// Drawn twice from here: by the page, and by the way in from the opportunities (cover.js), so the two are the same to the pixel.

// The official logos, each cut into its round mark and its name by scripts/programmes.mjs. Never recolour them.
const LOGOS = import.meta.glob('../assets/programmes/*.webp', { eager: true, import: 'default' })
export const logo = (id, part) => LOGOS[`../assets/programmes/${id}-${part}.webp`]

// A warm shade for the words, with a faint glow of the programme colour
export const Tint = () => <div className="tint absolute inset-0 bg-[radial-gradient(130%_62%_at_0%_100%,color-mix(in_oklab,var(--c)_46%,transparent),transparent_76%),linear-gradient(to_top,rgb(18_12_9/0.76)_6%,rgb(18_12_9/0.4)_40%,transparent_62%)] wide:bg-[radial-gradient(66%_90%_at_0%_56%,color-mix(in_oklab,var(--c)_46%,transparent),transparent_78%),radial-gradient(44%_62%_at_100%_100%,color-mix(in_oklab,var(--c)_40%,transparent),transparent_74%),linear-gradient(to_right,rgb(18_12_9/0.4),rgb(18_12_9/0.2)_34%,transparent_56%)]" />

// The official logo in its line version, the round mark beside the name, put together from the official files without changing them
export const Say = ({ id, p }) => (
  <div className="say absolute inset-x-5 bottom-[max(1.4rem,4svh)] [text-shadow:0_1px_20px_rgb(0_0_0/0.5)] wide:inset-x-auto wide:bottom-auto wide:left-10 wide:top-[53svh] wide:w-[min(46vw,calc(71vw-min(38svh,23vw)-2.5rem),50rem)] wide:-translate-y-1/2">
    <h1 className="flex items-center gap-[calc(var(--h)*0.13)] [--h:clamp(3.4rem,15vw,5rem)] wide:[--h:clamp(4rem,min(8vw,14svh),9rem)]">
      <img src={logo(id, 'mark')} alt="" width="676" height="685" className="mark h-(--h) w-auto" />
      <span className="block overflow-hidden pb-[0.06em]"><img src={logo(id, 'name')} alt={p.name} width={p.w} height="340" className="name block h-[calc(var(--h)*0.6)] w-auto max-w-none" /></span>
    </h1>
    <p className="mt-4 text-[clamp(0.95rem,min(4.2vw,2.15svh),1.2rem)] font-[300] leading-[1.6] text-white/92 wide:mt-7 wide:text-[clamp(1rem,min(1.3vw,2.6svh),1.3rem)]">{p.about || p.line}</p>
  </div>
)

// How many places are free (null: not known yet), in the middle of the lens. `hold` gives it the size of the lens, and a transform puts it there.
export const Free = ({ free, count }) => (
  <a href="#open-now" className="free group invisible absolute left-0 top-0 grid place-items-center text-center text-white will-change-transform [--r:100px]">
    <span data-wait={free == null ? '1' : undefined} className="in relative grid size-full place-items-center rounded-full [text-shadow:0_2px_22px_rgb(0_0_0/0.5),0_1px_3px_rgb(0_0_0/0.3)]">
      <span className="transition-opacity duration-500 in-data-wait:opacity-0">
        <span ref={count} className="count block font-display text-[calc(var(--r)*0.6)] font-[600] leading-[0.82]">{free}</span>
        <span className="mt-[calc(var(--r)*0.05)] block text-[max(0.72rem,calc(var(--r)*0.095))] leading-tight text-white/90">{free === 1 ? 'slot' : 'slots'}<br />available now</span>
      </span>
    </span>
  </a>
)
export const hold = (num, r) => { Object.assign(num.style, { width: `${r * 2}px`, height: `${r * 2}px`, margin: `${-r}px 0 0 ${-r}px` }); num.style.setProperty('--r', `${r}px`) }
