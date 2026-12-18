import { BENEFITS, COMMITTEE } from '../content.js'
import logo from '../assets/logo.svg'

// Every word on its own, so they can appear one after the other while the ring of the photo fills
const Words = ({ children }) => children.split(' ').map((w, i) => [i ? ' ' : null, <span className="word" key={i}>{w}</span>])

// The words of every stop. StageSection places them beside the photo, moves them with the map and lets them appear.
export default function TrailText() {
  return BENEFITS.map((b) => (
    <article key={b.id} id={`b-${b.id}`} className={`pointer-events-none invisible absolute will-change-transform ${b.ink ? 'text-ink' : 'text-white'}`}>
      <h2 className="text-[clamp(2.2rem,min(5.1vw,10.5svh),5.4rem)] md:portrait:text-[3.6rem] max-md:[@media(max-height:620px)]:text-[1.9rem]">{b.title.map((l) => <span className="mask" key={l}><span>{l}</span></span>)}</h2>
      <div className="relative mt-3 grid text-[1.05rem] md:mt-5 md:text-[1.2rem] md:portrait:text-[1.4rem] max-md:[@media(max-height:620px)]:mt-2 max-md:[@media(max-height:620px)]:text-[0.95rem] max-md:[@media(max-height:620px)]:leading-[1.45] [&>*]:[grid-area:1/1]">
        <div className="beat-a max-w-[27rem]">
          <p><Words>{b.a}</Words></p>
          {b.list && (
            <ul className="mt-2 grid w-fit grid-cols-[auto_auto] gap-x-5 gap-y-1 whitespace-nowrap md:mt-4 md:gap-x-9 md:gap-y-2 max-md:[@media(max-height:620px)]:mt-1 max-md:[@media(max-height:620px)]:gap-x-3 max-md:[@media(max-height:620px)]:gap-y-0 max-md:[@media(max-height:620px)]:text-[0.85rem]">
              {b.list.map(([city, far]) => <li className="word" key={city}><span className="font-display text-[1.2rem] font-[600] text-sun md:text-[1.4rem] max-md:[@media(max-height:620px)]:text-[1rem]">{city}</span> {far}</li>)}
            </ul>
          )}
        </div>
        {b.b && <p className="beat-b max-w-[27rem]"><Words>{b.b}</Words></p>}
      </div>
    </article>
  ))
}

// Who we are, over the photo at the end of the road
export function HomeText() {
  return (
    <article id="committee" tabIndex={-1} className="pointer-events-none invisible absolute inset-0 outline-none">
      <div className="veil absolute inset-0 bg-gradient-to-t from-ink from-[10%] via-ink/70 via-[44%] to-transparent to-[64%] wide:bg-gradient-to-r wide:from-ink/80 wide:from-0% wide:via-ink/55 wide:via-[36%] wide:to-transparent wide:to-[60%]" />
      <div className="say will-change-[opacity,transform] absolute inset-x-5 bottom-[max(1.4rem,4svh)] [text-shadow:0_1px_22px_rgb(2_11_21/0.75)] wide:inset-x-auto wide:bottom-auto wide:left-10 wide:top-[53svh] wide:[@media(max-height:460px)]:top-[58svh] wide:w-[min(39vw,41rem)] wide:-translate-y-1/2">
        {/* the logo is as tall as the two lines beside it */}
        <div className="flex items-center gap-[0.42em] text-[clamp(1.8rem,min(9vw,5svh),3.6rem)] wide:text-[clamp(1.9rem,min(4.7vw,10svh),5rem)] wide:[@media(max-height:460px)]:text-[1.7rem]">
          <img src={logo} alt="The logo of AIESEC in Hadrumet" width="75" height="100" className="sign h-[2.5em] w-auto" />
          <h2 className="text-[1em]">{COMMITTEE.title.map((l) => <span className="mask" key={l}><span>{l}</span></span>)}</h2>
        </div>
        <div className="mt-3 space-y-3 text-[clamp(0.9rem,min(4.2vw,2.1svh),1.3rem)] leading-[1.5] wide:mt-6 wide:space-y-4 wide:text-[clamp(0.9rem,min(1.35vw,2.6svh),1.4rem)] wide:[@media(max-height:460px)]:mt-3 wide:[@media(max-height:460px)]:space-y-2 wide:[@media(max-height:460px)]:text-[0.82rem] wide:[@media(max-height:460px)]:leading-[1.42]">{COMMITTEE.text.map((t) => <p key={t}><Words>{t}</Words></p>)}</div>
      </div>
    </article>
  )
}
