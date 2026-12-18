// What stands in the section of the programmes: the title and the three lenses. Drawn twice from here, so the two are the same to the
// pixel: by the section itself (Opportunities.jsx), and out of sight by the way back from a programme (cover.js), which needs a picture of it.
import { PROGRAMMES } from '../content.js'
import Photo from '../Photo.jsx'
import Ring from '../Ring.jsx'
import { logo } from './CoverWords.jsx'

export const LIST = Object.entries(PROGRAMMES)
export const SECTION = 'overflow-clip pb-28 pt-20 text-white md:flex md:min-h-svh md:flex-col md:justify-center md:py-24 md:[@media(max-height:720px)]:pb-10'

// cur: the programme whose photo is behind. title: the id of the title
export default function Choices({ cur, hover, title, onClick, onPoint, onFocus }) {
  return (
    <>
      <h2 id={title} className="px-5 text-center text-[clamp(2.7rem,7vw,6.4rem)] [text-shadow:0_2px_30px_rgb(7_24_43/0.6)]">Choose how you stay</h2>
      <ul className="mx-auto mt-12 grid w-full max-w-[84rem] gap-20 px-5 md:grid-cols-3 md:[@media(max-height:720px)]:mt-8 md:gap-[3vw] md:px-10">
        {LIST.map(([id, p], i) => (
          <li key={id}>
            <a href={`#${id}`} onClick={(e) => onClick?.(e, id)} onPointerEnter={(e) => e.pointerType === 'mouse' && onPoint?.(id)} onFocus={() => onFocus?.(id)} className={`opp block text-center [--lens:min(80vw,22rem)] [--mark:calc(var(--lens)*0.5)] md:[--lens:min(28vw,26rem,max(17rem,42svh))] ${!hover && cur === id ? 'near' : ''}`} style={{ '--c': p.color, '--i': i }}>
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
    </>
  )
}
