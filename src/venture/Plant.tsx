import { useId } from 'react'
import type { GameState } from '../sim/types'

export default function Plant({ s, wafer = false }: { s: GameState; wafer?: boolean }) {
  const id = useId().replace(/[^a-z0-9]/gi, '')
  const fill = (key: string) => 'url(#' + id + key + ')'
  const level = wafer ? (s.silicon?.fabs ?? 0) : (s.venture?.assembly ?? 0)
  const live = wafer ? !!(s.silicon?.orders.length || s.silicon?.project) : s.devices?.lines.some((l) => l.order)
  return (
    <svg
      className={'vf-plant' + (live ? ' vf-running' : '')}
      viewBox="0 0 412 178"
      role="img"
      aria-label={wafer ? 'Wafer etching station' : 'Assembly robots and conveyor'}
    >
      <defs>
        <linearGradient id={id + 'steel'} x2=".32" y2="1">
          <stop stopColor="#b7ced0" />
          <stop offset=".36" stopColor="#688597" />
          <stop offset="1" stopColor="#233848" />
        </linearGradient>
        <linearGradient id={id + 'arm'} x2="0" y2="1">
          <stop stopColor="#fcd597" />
          <stop offset=".18" stopColor="#ffac4c" />
          <stop offset=".9" stopColor="#b05029" />
          <stop offset="1" stopColor="#7d3822" />
        </linearGradient>
        <linearGradient id={id + 'silica'} x2=".94" y2=".54">
          {['#426ad8', '#7ff6ef', '#ffcf94', '#c282fa', '#4275b1'].map((color, i) => (
            <stop key={i} offset={i * 0.25} stopColor={color} />
          ))}
        </linearGradient>
        <pattern id={id + 'wall'} width="82" height="124" patternUnits="userSpaceOnUse">
          <rect x="2" width="78" height="124" fill="#253947" />
          <path d="M5 9H79M5 43H79M8 71H74" stroke="#385665" strokeWidth="2" />
          <rect x="10" y="18" width="62" height="15" rx="2" fill="#071624" stroke="#486170" />
          <path d="M12 20H70M12 25H70M12 30H70" stroke="#2f4955" strokeWidth="3" />
          <path d="M12 13H69" stroke="#afedf1" strokeWidth="3" />
        </pattern>
        <pattern id={id + 'rollers'} width="13" height="58" patternUnits="userSpaceOnUse">
          <rect x="1" width="10" height="56" fill="#92a9b8" />
          <rect x="5" width="6" height="56" fill="#567184" />
          <rect x="9" width="3" height="56" fill="#2b4655" />
        </pattern>
        <pattern id={id + 'units'} width="103" height="50" patternUnits="userSpaceOnUse">
          {wafer ? (
            <>
              <ellipse cx="50" cy="24" rx="38" ry="19" fill={fill('silica')} stroke="#c2d8e2" strokeWidth="2" />
              {[-2, -1, 0, 1, 2].map((x) => (
                <path
                  key={x}
                  d={'M' + (50 + x * 10) + ' 10v28 M21 ' + (24 + x * 5) + 'H79'}
                  stroke="#112d43"
                  strokeWidth=".7"
                />
              ))}
            </>
          ) : (
            <>
              <rect x="16" y="7" width="67" height="34" rx="6" fill="#1a3038" stroke="#b8d4d9" strokeWidth="2" />
              <rect x="20" y="11" width="59" height="26" rx="4" fill={s.brand?.primary ?? '#286963'} />
              <path d="M24 17h17l5 5h15M24 31h12l6-6h32" stroke="#cedd8f" fill="none" />
              <rect x="47" y="14" width="20" height="19" fill="#09141c" stroke="#ffbe77" />
              <circle cx="29" cy="24" r="4" fill="#1c3443" stroke="#b6d6ec" />
            </>
          )}
        </pattern>
      </defs>
      <rect width="412" height="135" fill={fill('wall')} />
      <path d="M0 58H412M0 78H412" stroke="#041321" strokeWidth="12" />
      <path d="M0 57H412M0 77H412" stroke={fill('steel')} strokeWidth="7" />
      <path d="M0 55H412M0 75H412" stroke="#759da6" strokeWidth="2" />
      {Array.from({ length: Math.min(6, level) }, (_, i) => (
        <g key={i} transform={'translate(' + (13 + i * 65) + ' 39)'}>
          <rect width="56" height="50" rx="4" fill={fill('steel')} />
          <rect x="4" y="4" width="48" height="31" fill="#092531" />
          <path d="M8 12h33M8 17h17M8 23h27" stroke="#64ffe2" strokeWidth="2" />
        </g>
      ))}
      <path d="M0 93H412V178H0Z" fill="#11222d" />
      <rect y="102" width="412" height="56" fill={fill('rollers')} />
      <g transform="translate(0 104)">
        <rect className="vf-belt" width="515" height="50" fill={fill('units')} />
      </g>
      <rect y="154" width="412" height="22" fill={fill('steel')} />
      {[-1, 1].map((dir) => (
        <g key={dir} transform={'translate(206 0) scale(' + dir + ' 1)'}>
          <path d="M94 102H185L178 76H103Z" fill={fill('steel')} stroke="#0c1724" strokeWidth="2" />
          <path d="M105 81H177" stroke="#ffc483" strokeWidth="4" />
          <path d="M142 76L161 29" stroke={fill('arm')} strokeWidth="28" />
          <path d="M162 74Q209 16 159 14L69 52" stroke="#132738" strokeWidth="6" fill="none" />
          <g className="vf-arm">
            <path d="M161 29L67 63" stroke={fill('arm')} strokeWidth="25" strokeLinecap="round" />
            <path d="M144 41L88 62" stroke="#281c1b" strokeWidth="3" />
            <path d="M67 60V99" stroke={fill('steel')} strokeWidth="22" />
            <path d="M62 98v17m10-17v17" stroke="#102437" strokeWidth="5" />
            <circle cx="67" cy="66" r="15" fill={fill('steel')} stroke="#112733" strokeWidth="3" />
            <circle cx="67" cy="66" r="7" fill="#0d2735" stroke="#749fb6" />
            {live && (
              <path className="vf-spark" d="M67 112v18m-13-9 5-6m14-1 11 9" stroke="#8ef6ff" strokeWidth="3" />
            )}
          </g>
          <circle cx="161" cy="29" r="18" fill={fill('steel')} stroke="#0e1e26" strokeWidth="3" />
          <circle cx="161" cy="29" r="11" fill="#0b1520" stroke="#a2b7bf" />
          <path d="M159 22v14m6-14v14" stroke="#ffcf9c" strokeWidth="2" />
          <rect x="136" y="159" width="60" height="11" rx="2" fill="#13232f" />
          <path d="M147 164h41" stroke={live ? '#70fcd0' : '#a7bdc2'} strokeWidth="4" strokeDasharray="3 3" />
        </g>
      ))}
    </svg>
  )
}
