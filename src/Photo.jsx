import { PHOTOS, src, srcSet } from './photos.js'
export default function Photo({ name, sizes = '100vw', className = '', eager, style, ...p }) {
  const f = PHOTOS[name]
  return <img src={src(name, 1920)} srcSet={srcSet(name)} sizes={sizes} alt={f.alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable="false" className={`object-cover ${className}`} style={{ objectPosition: `${f.fx * 100}% ${f.fy * 100}%`, ...style }} {...p} />
}
