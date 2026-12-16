import { useId } from 'react'
import type { GameState } from '../sim/types'
import { countries, countryById, type Country, type Possession } from './index'
import { land } from './atlas'

const px = (c: Country) => 360 + c.lon * 2
const py = (c: Country) => 180 - c.lat * 2

/** Actual Natural Earth land outlines. City coordinates, not region centroids,
 * anchor routes. A separate city selector supports adjacent points on phones. */
export function Atlas({
  s,
  selected,
  choose,
}: {
  s: GameState
  selected: string
  choose: (id: string) => void
}) {
  const hq = countryById(s.founder.country)
  const sites = new Set([hq.id, ...s.business.centers, ...s.business.offices])
  const dots = useId()
  return (
    <div className="bo-map">
      <svg viewBox="0 0 720 322" aria-label="World map of regional sites">
        <defs>
          <pattern id={dots} width="6" height="6" patternUnits="userSpaceOnUse">
            <circle cx="3" cy="3" r="1.35" fill="#7fc8e6" opacity=".38" />
          </pattern>
        </defs>
        {Array.from({ length: 14 }, (_, j) => (
          <path key={'v' + j} d={'M' + j * 60 + ' 0v322'} stroke="#265879" opacity=".42" />
        ))}
        {Array.from({ length: 6 }, (_, j) => (
          <path key={'h' + j} d={'M0 ' + j * 60 + 'h720'} stroke="#265879" opacity=".42" />
        ))}
        {Object.entries(land).map(([id, path]) => (
          <g key={id} onClick={id === 'other' ? undefined : () => choose(id)}>
            <path
              d={path}
              stroke="#112940"
              strokeWidth="1.3"
              fill={
                id === selected
                  ? '#207761'
                  : sites.has(id)
                    ? '#435d93'
                    : id === 'other'
                      ? '#204160'
                      : '#315877'
              }
            />
            <path d={path} fill={'url(#' + dots + ')'} />
          </g>
        ))}
        {countries
          .filter((c) => c.id !== hq.id && (sites.has(c.id) || selected === c.id))
          .map((c) => {
            const top = Math.min(py(hq), py(c)) - Math.min(116, Math.abs(px(c) - px(hq)) * 0.3)
            return (
              <path
                key={c.id}
                fill="none"
                strokeWidth="2.1"
                strokeDasharray={sites.has(c.id) ? '' : '6 5'}
                opacity={selected === c.id ? 1 : 0.75}
                stroke={sites.has(c.id) ? '#70ccff' : '#56ffd0'}
                d={
                  'M' +
                  px(hq) +
                  ' ' +
                  py(hq) +
                  'Q' +
                  (px(hq) + px(c)) / 2 +
                  ' ' +
                  top +
                  ' ' +
                  px(c) +
                  ' ' +
                  py(c)
                }
              />
            )
          })}
        {countries.map((c) => {
          const color =
            c.id === selected
              ? '#61ffd6'
              : hq.id === c.id
                ? '#ffc261'
                : sites.has(c.id)
                  ? '#6dbfff'
                  : '#dae9ff'
          return (
            <g key={c.id} transform={'translate(' + px(c) + ' ' + py(c) + ')'} onClick={() => choose(c.id)}>
              <circle r="10" fill="transparent" />
              <circle pointerEvents="none" r={selected === c.id ? 17 : 10} fill={color} opacity=".22" />
              {selected === c.id && (
                <circle pointerEvents="none" r="14" fill="none" stroke={color} strokeWidth="1.7" />
              )}
              <circle r="5" stroke="#102d43" strokeWidth="2" fill={color} />
            </g>
          )
        })}
      </svg>
    </div>
  )
}

export function PriceLine({ history }: { history: number[] }) {
  const id = useId(),
    low = Math.min(...history),
    high = Math.max(...history)
  const values = history.map((p, i) => [
    4 + (292 * i) / Math.max(1, history.length - 1),
    60 - (51 * (p - low)) / Math.max(0.01, high - low),
  ])
  const [x, y] = values[values.length - 1] ?? [4, 60]
  const path = 'M' + values.join('L')
  return (
    <svg viewBox="0 0 300 70" role="img" aria-label="Price history">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#50e7ca" stopOpacity=".4" />
          <stop offset="1" stopColor="#50e7ca" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[8, 26, 44, 62].map((h) => (
        <path key={h} d={'M0 ' + h + 'H300'} stroke="#2b4b63" strokeDasharray="3 5" />
      ))}
      <path d={path + ' V68 H4Z'} fill={'url(#' + id + ')'} />
      <path d={path} fill="none" stroke="#57ead4" strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx={x} cy={y} r="3.5" fill="#aaffe8" />
    </svg>
  )
}

// Poster art for property and car cards. All artwork is generated offline.
export function Skyline({ light = false }: { light?: boolean }) {
  const gradient = useId()
  return (
    <svg className="bo-art" viewBox="0 0 400 140" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={light ? '#4c3daf' : '#0b2156'} />
          <stop offset=".72" stopColor={light ? '#ff9471' : '#4063bd'} />
          <stop offset="1" stopColor="#e0a7fd" />
        </linearGradient>
      </defs>
      <rect width="400" height="140" fill={'url(#' + gradient + ')'} />
      <circle cx="282" cy="70" r="58" fill={light ? '#ffbb99' : '#7ad3fb'} opacity=".2" />
      <circle cx="282" cy="70" r="33" fill={light ? '#ffdd95' : '#c7f9ff'} />
      {Array.from({ length: 48 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 79) % 397}
          cy={(i * 127) % 84}
          r={i % 5 === 0 ? 1 : 0.5}
          fill="#ebfaff"
          opacity=".65"
        />
      ))}
      <path
        d="M0 95L90 44L148 89L180 83L210 94L255 79L299 95L370 54L400 72V140H0Z"
        fill="#503d88"
        opacity=".6"
      />
      {Array.from({ length: 27 }, (_, i) => {
        const h = i === 23 ? 112 : 23 + Math.round((Math.sin(i * 1.8) + 1) * 18) + ((i * 41) % 25)
        return (
          <g key={i} transform={'translate(' + 15 * i + ' ' + (140 - h) + ')'}>
            {i % 3 === 2 && <path d="M3 0v-6h3v-7h1v7h5v6Z" fill="#273b67" />}
            <rect width="16" height={h} fill={i % 3 === 0 ? '#13294e' : '#223766'} />
            <rect width="4" height={h} x="12" fill="#0b2046" />
            {Array.from({ length: Math.floor(h / 6) }, (_, j) => (
              <path
                key={j}
                d={'M2 ' + (3 + 6 * j) + 'h8'}
                strokeDasharray="1.8 2"
                stroke={(i * 5 + j) % 4 === 0 ? '#ffb780' : '#6dbbe0'}
                opacity={(i + j) % 3 === 0 ? 0.12 : 0.7}
                strokeWidth="2"
              />
            ))}
          </g>
        )
      })}
      <path d="M0 108L168 117L221 108L282 122L337 110L400 103V140H0Z" fill="#102446" />
    </svg>
  )
}

export function PropertyArt({ item }: { item: Possession }) {
  const hue = item.id === 'ev' ? '#75e1f0' : item.id === 'gt' ? '#f26159' : '#ffd174'
  const track = item.id === 'track',
    tall = item.id === 'ev'
  const height =
    item.id === 'tower'
      ? 80
      : item.id === 'suite'
        ? 58
        : item.id === 'villa'
          ? 40
          : item.id === 'loft'
            ? 34
            : 29
  return (
    <div className="bo-thumb">
      <Skyline light={!['ev', 'tower', 'loft'].includes(item.id)} />
      <svg className="bo-art" viewBox="0 0 160 100" preserveAspectRatio="xMidYMid meet" aria-hidden>
        <path d="M-30 74L190 65V110H-30Z" fill="#102037" />
        <path d="M-30 86L190 77" stroke="#5e6895" strokeWidth="1.5" />
        {item.category === 'Car' ? (
          <g>
            <ellipse cx="80" cy="82" rx="76" ry="6" fill="#040e1d" />
            <path
              d={
                tall ? 'M16 48L31 31H81L109 49L142 58L150 75H12Z' : 'M14 56L46 41H85L111 54L145 63L153 75H7Z'
              }
              fill={hue}
            />
            <path d={tall ? 'M24 48L33 34H78L102 49Z' : 'M23 55L48 44H82L105 54Z'} fill="#10284a" />
            <path d={tall ? 'M56 34V49H63L60 34Z' : 'M52 44L48 54H56L58 44Z'} fill="#203a5e" />
            <path d="M12 62L119 56L148 66L151 77H8Z" fill={hue} />
            <path d="M11 70L138 63L151 76H8Z" fill="#020e29" opacity=".39" />
            <path d="M46 64L114 58L67 66L60 72H52Z" fill="#061833" opacity=".65" />
            <path d="M128 62L146 65L143 68L136 67Z" fill="#edffff" />
            <path d="M12 59L23 59L19 63L12 63Z" fill="#ff4450" />
            {track && <path d="M16 54L14 49H5V46H28V49H19L21 54Z" fill="#142036" />}
            {[35, 119].map((x) => (
              <g key={x}>
                <circle cx={x} cy="73" r="13" fill="#07102a" />
                <circle cx={x} cy="73" r="8" fill="#7f91ac" />
                <circle cx={x} cy="73" r="5.5" fill="#152541" />
                <circle cx={x} cy="73" r="2.8" fill={hue} />
              </g>
            ))}
          </g>
        ) : (
          <g transform={'translate(0 ' + (87 - height) + ')'}>
            <path d={'M23 2H101V' + height + 'H23Z'} fill="#ecdfca" />
            <path d={'M101 2H137V' + height + 'H101Z'} fill="#7b83a1" />
            {Array.from({ length: Math.floor(height / 13) }, (_, j) => (
              <g key={j} transform={'translate(0 ' + j * 13 + ')'}>
                <path d="M30 3H95V13H30Z" fill={j % 2 === 0 ? '#5f98bf' : '#244263'} />
                <path d="M30 8H96" stroke="#ffd786" strokeWidth="8" strokeDasharray="8 15" />
                <path d="M106 9H132" stroke="#23375b" strokeWidth="8" strokeDasharray="7 5" />
                <path d="M18 1H141" stroke="#102340" strokeWidth="3" />
              </g>
            ))}
            <path d={'M14 ' + height + 'H145'} stroke="#bdc7de" strokeWidth="3" />
            <path d={'M90 ' + height + 'v-14h9v14Z'} fill="#172541" />
          </g>
        )}
      </svg>
    </div>
  )
}
