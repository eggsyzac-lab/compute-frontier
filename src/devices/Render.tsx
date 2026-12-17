import { useId } from 'react'
import type { Kind } from './load'

export default function Render({ kind }: { kind: Kind }) {
  const id = useId().replaceAll(':', '')
  const url = (key: string) => 'url(#' + id + key + ')'
  const shell = url('shell'),
    edge = url('edge'),
    glass = url('glass')
  const screen = (
    <>
      <path d="M0 95 Q45 60 85 80 T180 25 L180 110 H0Z" fill="#157b80" />
      <path d="M0 86 Q45 50 92 75 T186 22 V106 H0Z" fill="#61ded3" opacity=".65" />
      <path d="M0 99 Q64 64 107 84 T190 36 V110 H0Z" fill="#214354" />
      <circle cx="115" cy="28" r="12" fill="#ffb376" />
      <g fill="none" stroke="#c7f8f4" opacity=".55">
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} transform={'translate(0 ' + i * 3 + ')'} d="M0 43 Q22 26 58 40 T119 49 T177 32" />
        ))}
      </g>
    </>
  )
  return (
    <svg className="dv-drawing" aria-hidden="true" viewBox="0 0 340 180">
      <defs>
        <linearGradient id={id + 'shell'} x2=".98" y2=".48">
          <stop stopColor="#bacece" />
          <stop offset=".44" stopColor="#75949e" />
          <stop offset="1" stopColor="#2d4959" />
        </linearGradient>
        <linearGradient id={id + 'edge'} x2=".94" y2=".4">
          <stop stopColor="#5a747c" />
          <stop offset=".32" stopColor="#c6e6e6" />
          <stop offset=".9" stopColor="#7c96a0" />
          <stop offset="1" stopColor="#344a55" />
        </linearGradient>
        <linearGradient id={id + 'glass'} x1=".1" x2=".85" y2="1">
          <stop stopColor="#20465a" />
          <stop offset=".44" stopColor="#062031" />
          <stop offset=".46" stopColor="#164057" />
          <stop offset="1" stopColor="#16aaa1" />
        </linearGradient>
        <pattern id={id + 'pattern'} width="5" height="4" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill="#020a12" />
          <circle cx="3.5" cy="3" r=".9" fill="#020a12" />
        </pattern>
        <pattern id={id + 'keys'} width="11" height="5" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="10" height="4" rx=".8" fill="#122b38" />
        </pattern>
      </defs>
      <g opacity=".42" stroke="#75aea8" strokeWidth=".7" fill="none">
        <ellipse cx="170" cy="144" rx="137" ry="22" />
        <ellipse cx="170" cy="144" rx="126" ry="19" />
        <path d="M18 144H322M170 8V173M42 42H298M284 26v124M55 26v124" strokeDasharray="3 4" />
        <path d="M42 37v10m-5-5h10m248-5v10m-5-5h10" />
      </g>
      <ellipse cx="166" cy="146" rx="89" ry="11" fill="#08171b" opacity=".51" />
      {kind === 'phone' && (
        <>
          <g transform="translate(85 24) rotate(-10 41 58)">
            <rect x="-3" y="-1" width="77" height="132" rx="13" fill="#2d4756" />
            <rect x="0" width="76" height="133" rx="12" fill={shell} stroke="#a7c6cf" />
            <rect x="6" y="7" width="41" height="44" rx="10" fill="#3a5662" stroke="#89a7aa" />
            {[
              [18, 19],
              [18, 39],
              [35, 29],
            ].map(([x, y]) => (
              <g key={x + '-' + y}>
                <circle cx={x} cy={y} r="8" fill="#122333" stroke={edge} strokeWidth="2" />
                <circle cx={x} cy={y} r="4" fill={glass} />
                <circle cx={x - 1} cy={y - 1} r="1" fill="#ddf7fa" />
              </g>
            ))}
            <circle cx="36" cy="14" r="3.5" fill="#fad8a8" />
            <path
              d="M30 73l8-4 8 4-8 4zM30 77l8 4 8-4M30 81l8 4 8-4"
              fill="none"
              stroke="#bcdee2"
              strokeWidth="1.5"
            />
          </g>
          <g transform="translate(162 14) rotate(12 40 75)">
            <rect x="0" width="86" height="152" rx="15" fill={edge} />
            <rect x="4" width="84" height="151" rx="14" fill="#07141d" stroke="#b1c9d1" />
            <rect x="8" y="4" width="76" height="143" rx="11" fill={glass} />
            <g transform="translate(8 4) scale(.42 1.33)">{screen}</g>
            <rect x="37" y="8" width="17" height="5" rx="3" fill="#081622" />
            <path d="M34 143h24" stroke="#c7edee" strokeLinecap="round" strokeWidth="2" />
            <path d="M2 34v16m0 7v14" stroke="#475662" strokeWidth="2" />
            <g stroke="white" strokeWidth="2" strokeLinecap="round">
              {[8, 15, 22, 8, 13, 4, 19].map((h, i) => (
                <path key={i} d={'M' + (29 + 5 * i) + ' ' + (73 - h * 0.5) + 'v' + h} />
              ))}
            </g>
          </g>
        </>
      )}
      {kind === 'laptop' && (
        <>
          <g transform="translate(93 12) skewX(-5) rotate(4)">
            <rect x="-2" y="0" width="185" height="117" rx="7" fill={shell} stroke="#ccedeb" />
            <rect x="0" y="1.5" width="184" height="116" rx="7" fill="#0a1923" />
            <rect x="5" y="7" width="174" height="103" rx="3" fill={glass} />
            <g transform="translate(5 6) scale(.965 .94)">{screen}</g>
            <rect x="15" y="17" width="100" height="67" rx="4" stroke="#5b8a91" fill="#0b2332" opacity=".9" />
            {[22, 39, 66, 31, 54, 40, 62].map((v, i) => (
              <path
                key={i}
                stroke={i % 3 === 0 ? '#ffaf7d' : '#75d8da'}
                strokeWidth="2.7"
                d={'M' + (23 + (i % 3) * 7) + ' ' + (28 + 8 * i) + 'h' + v}
              />
            ))}
            <circle cx="94" cy="4" r="1" fill="#738fa2" />
          </g>
          <path d="M74 125L44 149V153L244 168L259 141L258 137Z" fill="#566d76" />
          <path d="M75 124L45 149L242 164L259 137Z" fill={shell} stroke="#c2e1e4" />
          <path d="M83 126L64 140L229 152L242 138Z" fill={url('keys')} />
          <path d="M121 146L174 150L168 157L113 152Z" fill="#527582" stroke="#b9d2db" strokeWidth=".5" />
        </>
      )}
      {kind === 'speaker' && (
        <>
          <path d="M109 41Q103 85 109 139A61 19 0 0 0 231 139Q237 85 231 41Z" fill={shell} />
          <path d="M108 47Q101 92 109 139A61 19 0 0 0 231 139Q237 85 232 47Z" fill={url('pattern')} />
          <path d="M109 132A61 17 0 0 0 231 132" stroke="#273e4d" fill="none" strokeWidth="8" />
          <path d="M109 132A61 17 0 0 0 231 132" stroke="#43ebc6" fill="none" strokeWidth="3" />
          <ellipse cx="170" cy="43" rx="61" ry="20" fill={edge} />
          <ellipse cx="170" cy="43" rx="54" ry="16" fill="#132f3e" stroke="#5dded4" strokeWidth="2" />
          <path d="M137 43h11m43 0h11m-6-4v8" stroke="#cffdf9" strokeWidth="2" />
          <ellipse cx="170" cy="43" rx="6" ry="3" fill="#ffab72" />
          <g fill="white">
            {[156, 164, 172, 180].map((x) => (
              <circle key={x} cx={x} cy="94" r="1.8" />
            ))}
          </g>
        </>
      )}
      {kind === 'glasses' && (
        <>
          <path
            d="M46 86L116 41Q140 32 165 43M287 84L230 30Q214 23 186 33"
            stroke={edge}
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />
          <path d="M40 83L111 37M291 80L232 27" stroke="#1e3646" strokeWidth="6" strokeLinecap="round" />
          <g transform="translate(44 71) rotate(-6 120 28)">
            <path
              d="M0 10Q75 -8 118 10Q211 -9 249 7L243 22Q239 78 187 74Q147 77 133 38Q120 11 109 38Q98 78 49 73Q8 72 0 10Z"
              fill="#0c2130"
              stroke={edge}
              strokeWidth="4"
            />
            {[0, 124].map((x) => (
              <g key={x} transform={'translate(' + x + ' 0)'}>
                <path d="M10 16Q56 4 105 16Q101 66 57 66Q13 66 10 16Z" fill={glass} stroke="#21566a" />
                <path d="M22 35v-8h9m59 7v-8h-8M41 53h34" fill="none" stroke="#82efe7" />
              </g>
            ))}
            <circle cx="237" cy="13" r="4" fill="#63bfca" stroke="#b7e6f7" />
          </g>
        </>
      )}
    </svg>
  )
}
