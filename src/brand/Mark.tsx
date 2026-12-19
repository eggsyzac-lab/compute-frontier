import type { GameState } from '../sim/types'
import { newBrand, type Design, typeface } from './index'

const luminance = (color: string) => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export const ink = (color: string) => (luminance(color) > 0.197 ? '#07151C' : '#ffffff')
export const contrast = (a: string, b: string) => {
  const x = luminance(a) + 0.05,
    y = luminance(b) + 0.05
  return Math.max(x / y, y / x)
}
export function Seal({ d, size }: { d: Design; size: number }) {
  const p = d.primary,
    s = contrast(p, d.secondary) >= 3 ? d.secondary : ink(p),
    a = contrast(p, d.accent) >= 2 ? d.accent : s
  if (d.logo)
    return (
      <img
        src={d.logo}
        width={size}
        height={size}
        alt=""
        style={{ width: size, height: size, flexShrink: 0, objectFit: 'contain' }}
      />
    )
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      style={{ width: size, height: size, flexShrink: 0, borderRadius: '23%' }}
    >
      <rect width="64" height="64" rx="14" fill={p} />
      {d.mark === 'Monogram' ? (
        <text
          x="32"
          y="45"
          fill={s}
          textAnchor="middle"
          fontFamily={typeface(d.font)}
          fontWeight="850"
          fontSize="37"
          textLength={d.symbol.length === 1 ? 26 : 47}
          lengthAdjust="spacingAndGlyphs"
        >
          {d.symbol.slice(0, 2) || 'A'}
        </text>
      ) : d.mark === 'Orbit' ? (
        <>
          <circle cx="32" cy="32" r="13" fill={s} />
          <ellipse
            cx="32"
            cy="32"
            rx="27"
            ry="10"
            transform="rotate(-34 32 32)"
            fill="none"
            stroke={s}
            strokeWidth="4"
          />
          <circle cx="42" cy="16" r="5" fill={a} />
        </>
      ) : d.mark === 'Summit' ? (
        <>
          <path d="M6 51 30 10 54 51H42L30 30 18 51Z" fill={s} />
          <path d="M25 51 31 41 37 51Z M40 22 45 14 59 38 53 47Z" fill={a} />
        </>
      ) : d.mark === 'Bolt' ? (
        <path d="M35 7 10 37 27 37 21 58 55 23 36 23 45 7Z" fill={s} />
      ) : d.mark === 'Bloom' ? (
        <>
          {Array.from({ length: 6 }, (_, i) => (
            <ellipse
              key={i}
              cx="32"
              cy="17"
              rx="5.5"
              ry="11"
              transform={'rotate(' + i * 60 + ' 32 32)'}
              fill={i === 0 ? a : s}
            />
          ))}
          <circle cx="32" cy="32" r="4" fill={s} />
        </>
      ) : (
        <>
          {Array.from({ length: 9 }, (_, i) => (
            <rect
              key={i}
              x={11 + (i % 3) * 15}
              y={11 + Math.floor(i / 3) * 15}
              width="12"
              height="12"
              rx={i === 2 || i === 6 ? 6 : 2}
              fill={i % 4 === 2 ? a : s}
            />
          ))}
        </>
      )}
    </svg>
  )
}
export default function Mark({ s, size }: { s: GameState; size: number }) {
  return <Seal d={s.brand ?? newBrand(s)} size={size} />
}
