/**
 * The Upshift sunburst (the star on the can): twelve points around a small centre.
 *   badge  draw it as the can's roundel: a disc in `disc` colour with the star in `star`
 */
export default function Sunburst({ size = 24, star = 'currentColor', disc = null, badge = false, className = '', title }) {
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2
    const b = a + Math.PI / 12
    const p = (r, t) => `${(12 + Math.cos(t) * r).toFixed(2)},${(12 + Math.sin(t) * r).toFixed(2)}`
    return `${p(badge ? 9 : 10.5, a)} ${p(badge ? 4.6 : 5, b)}`
  }).join(' ')
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : 'true'}>
      {badge && <circle cx="12" cy="12" r="12" fill={disc || '#c3001b'} />}
      <polygon points={rays} fill={star} />
      <circle cx="12" cy="12" r={badge ? 2.2 : 2.6} fill={badge ? disc || '#c3001b' : 'var(--sunburst-core, #fff)'} />
    </svg>
  )
}
