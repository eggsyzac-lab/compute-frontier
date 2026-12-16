import { useId } from 'react'
import type { Product } from './catalog'
import { cheap } from './dispatch'
import type { Hour } from './state'

// Small field-guide drawings. All faces, grilles and indicator lights are vector
// geometry so the same catalogue is legible on low-resolution displays.
export function Chassis({ p }: { p: Product }) {
  const id = useId().replace(/:/g, '')
  const optical = p.kind === 'fiber' || p.kind === 'switch'
  const compute = p.compute > 0
  const color =
    p.kind === 'power'
      ? '#f7bc59'
      : optical
        ? '#6cbbff'
        : p.kind === 'quantum'
          ? '#c3adff'
          : compute
            ? '#4ee9bb'
            : '#93bdcf'
  const bays = p.kind === 'storage' ? 8 : optical ? 12 : p.kind === 'power' ? 4 : p.kind === 'ram' ? 5 : 3
  const chips = p.kind === 'quantum' ? 1 : p.kind === 'cpu' ? 2 : compute ? 4 : 0
  const depth = p.power > 0.01 ? 4 : optical ? 1 : 2
  return (
    <svg viewBox="0 0 188 132" aria-hidden="true" className="if-chassis">
      <defs>
        <linearGradient id={id + 'lid'} x2="1" y2="1">
          <stop stopColor="#7396a5" />
          <stop offset=".52" stopColor="#b3ccd3" />
          <stop offset="1" stopColor="#7893aa" />
        </linearGradient>
        <linearGradient id={id + 'panel'} x2="1" y2="0">
          <stop stopColor="#263541" />
          <stop offset="1" stopColor="#45586c" />
        </linearGradient>
        <pattern id={id + 'vent'} width="3.5" height="3.5" patternUnits="userSpaceOnUse">
          <circle cx="1.7" cy="1.7" r=".9" fill="#172433" />
        </pattern>
      </defs>
      <path d="M3 83 68 52 185 79 117 130Z" fill="#060b15" opacity=".56" />
      <g transform={'translate(0 ' + (4 - depth) * 4 + ')'}>
        <g transform="matrix(1 .276 -.8 .47 70 9)">
          <rect width="107" height="72" fill={'url(#' + id + 'lid)'} stroke="#cadbe2" />
          <rect x="4" y="4" width="99" height="64" rx="2" fill="#354a59" />
          <rect x="6" y="6" width="95" height="60" fill="#1b4149" />
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              d={'M8 ' + (9 + i * 7) + ' h22 l7 5 h62'}
              stroke="#6c9698"
              strokeWidth=".7"
              fill="none"
            />
          ))}
          {Array.from({ length: chips }, (_, i) => (
            <g
              key={i}
              transform={'translate(' + (10 + (i % 2) * 33) + ' ' + (10 + Math.floor(i / 2) * 27) + ')'}
            >
              <rect width="30" height="24" fill="#24313b" stroke={color} />
              <rect x="4" y="2" width="22" height="20" fill="#9fb2bf" rx="2" />
              {Array.from({ length: 5 }, (_, j) => (
                <path key={j} d={'M' + (7 + j * 4) + ' 3 v18'} stroke="#465765" strokeWidth="2.3" />
              ))}
            </g>
          ))}
          {!compute &&
            Array.from({ length: 7 }, (_, i) => (
              <rect key={i} x={9 + i * 9} y="10" width="5" height="49" fill="#7699a9" stroke="#142b38" />
            ))}
          {Array.from({ length: 3 }, (_, i) => (
            <g key={i} transform={'translate(88 ' + (17 + i * 19) + ')'}>
              <circle r="9" fill="#0c1a27" stroke="#93aab6" strokeWidth="1.5" />
              {Array.from({ length: 6 }, (_, j) => (
                <path
                  transform={'rotate(' + j * 60 + ')'}
                  key={j}
                  d="M0 0 Q-6 -1 -2 -7.8 L1 -7Z"
                  fill="#698190"
                />
              ))}
              <circle r="2" fill={color} />
            </g>
          ))}
        </g>
        <g transform="matrix(.8 -.47 0 1 119.4 72.4)">
          <rect width="72" height={depth * 9 + 6} fill="#637986" />
          <rect x="6" y="3" width="60" height={depth * 9} fill={'url(#' + id + 'vent)'} />
          <path d="M0 1 h72" stroke="#cbdae3" />
        </g>
        <g transform="matrix(1 .276 0 1 12.4 42.84)">
          <rect width="107" height={depth * 9 + 6} fill={'url(#' + id + 'panel)'} />
          <rect width="107" height="1.4" fill="#b6cbd3" />
          <rect x="1.4" y="3" width="3" height={depth * 9} rx="1" fill="#7d919b" />
          {Array.from({ length: depth }, (_, i) => (
            <g key={i} transform={'translate(7 ' + (4 + i * 9) + ')'}>
              <rect width="95" height="7" fill="#0d1d2a" rx=".6" />
              {Array.from({ length: bays }, (_, j) => (
                <g key={j} transform={'translate(' + (2 + (j * 84) / bays) + ' 1)'}>
                  <rect width={84 / bays - 2} height="5" fill="#536679" />
                  <rect
                    x="1"
                    y="1"
                    width={84 / bays - 4}
                    height="3"
                    fill={optical ? '#112333' : 'url(#' + id + 'vent)'}
                  />
                  {j === 0 && <rect x="1" width="1.5" height="5" fill={color} />}
                </g>
              ))}
              <circle cx="88" cy="3.5" r="1.2" fill={color} />
              <circle cx="92" cy="3.5" r="1.2" fill="#a2acbe" />
            </g>
          ))}
        </g>
      </g>
    </svg>
  )
}
export function LoadChart({
  hours,
  selected,
  select,
}: {
  hours: Hour[]
  selected: number
  select: (i: number) => void
}) {
  const topRate = Math.max(...hours.map((h) => h.price), 1)
  const topMw = Math.max(0.00001, ...hours.map((h) => Math.max(h.mw, h.generated)))
  return (
    <div className="if-graph">
      <svg
        viewBox="0 0 480 90"
        role="img"
        aria-label="Electricity price, total demand and local generation over 24 hours"
        preserveAspectRatio="none"
      >
        {[5, 25, 45, 65, 85].map((y) => (
          <path d={'M0 ' + y + ' h480'} key={y} stroke="#2e4150" strokeDasharray="3 4" />
        ))}
        {hours.map((h, i) => (
          <g key={i}>
            {selected === i && <rect x={20 * i} y="0" width="20" height="90" fill="#c5e5ff22" />}
            <rect
              x={20 * i + 2}
              y={86 - (h.price / topRate) * 77}
              width="16"
              height={(77 * h.price) / topRate}
              fill={cheap(i) ? '#577fa4' : '#97683c'}
              rx="1"
            />
          </g>
        ))}
        {(['mw', 'generated'] as const).map((field, i) => (
          <polyline
            key={field}
            points={hours.map((h, idx) => [10 + idx * 20, 86 - (77 * h[field]) / topMw].join(',')).join(' ')}
            stroke={i ? '#5ff6bf' : '#e2f5ff'}
            strokeWidth="2.6"
            strokeLinejoin="round"
            fill="none"
          />
        ))}
        {hours.map((_, i) => (
          <rect x={20 * i} width="20" height="90" key={i} fill="transparent" onClick={() => select(i)} />
        ))}
      </svg>
      <div className="if-chart-axis">
        {[0, 4, 8, 12, 16, 20, 24].map((n) => (
          <span key={n}>{String(n).padStart(2, '0')}</span>
        ))}
      </div>
    </div>
  )
}
