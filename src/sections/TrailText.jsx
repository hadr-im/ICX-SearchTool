import { BENEFITS } from '../content.js'

// The words of every stop. StageSection places them beside the photo and moves them with the map.
export default function TrailText() {
  return BENEFITS.map((b) => (
    <article key={b.id} id={`b-${b.id}`} className={`pointer-events-none invisible absolute will-change-transform ${b.ink ? 'text-ink' : 'text-white'}`}>
      <h2 className="text-[clamp(2.2rem,min(5.1vw,10.5svh),5.4rem)] md:portrait:text-[3.6rem] max-md:[@media(max-height:620px)]:text-[1.9rem]">{b.title.map((l) => <span className="mask" key={l}><span>{l}</span></span>)}</h2>
      <div className="relative mt-3 grid text-[1.05rem] md:mt-5 md:text-[1.2rem] md:portrait:text-[1.4rem] max-md:[@media(max-height:620px)]:mt-2 max-md:[@media(max-height:620px)]:text-[0.95rem] max-md:[@media(max-height:620px)]:leading-[1.45] [&>*]:[grid-area:1/1]">
        <p className="beat-a max-w-[27rem]">{b.a}</p>
        <div className="beat-b max-w-[27rem]">
          <p>{b.b}</p>
          {b.list && (
            <ul className="mt-2 grid w-fit grid-cols-[auto_auto] gap-x-5 gap-y-1 whitespace-nowrap md:mt-4 md:gap-x-9 md:gap-y-2">
              {b.list.map(([city, far]) => <li key={city}><span className="font-display text-[1.2rem] font-[600] text-sun md:text-[1.4rem]">{city}</span> {far}</li>)}
            </ul>
          )}
        </div>
      </div>
    </article>
  ))
}
