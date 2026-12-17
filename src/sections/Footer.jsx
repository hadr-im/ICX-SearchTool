import { PHOTOS } from '../photos.js'

// The free licences of the photos ask for these credits. Keep them.
const credits = Object.entries(PHOTOS).filter(([, f]) => f.by)
export default function Footer() {
  return (
    <footer className="bg-ink text-white/85">
      <div className="mx-auto max-w-[78rem] px-5 pb-6 pt-10 text-[0.92rem] md:px-10">
        <div className="flex flex-wrap items-center justify-between gap-x-8 border-t border-white/20 pt-4"><p className="py-2.5">AIESEC in Hadrumet, Sousse, Tunisia</p><a className="flex min-h-11 items-center underline underline-offset-4" href="https://aiesec.org/" target="_blank" rel="noreferrer">aiesec.org</a></div>
        <details>
          <summary className="min-h-11 cursor-pointer py-2.5">Photo credits</summary>
          <ul className="grid gap-x-8 gap-y-1.5 pb-4 pt-2 md:grid-cols-2">{credits.map(([k, f]) => <li key={k}>{f.alt}. {f.by}, <a className="underline underline-offset-2" href={f.link} target="_blank" rel="noreferrer">{f.lic}</a></li>)}</ul>
          <p className="pb-4">Photos are cropped and resized to fit the page.</p>
        </details>
      </div>
    </footer>
  )
}
