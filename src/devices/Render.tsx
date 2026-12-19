import type { Parts } from './parts'
import { useId } from 'react'
import type { Kind } from './load'

export default function Render({ kind, parts, symbol }: { kind: Kind; parts?: Parts; symbol?: string }) {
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
          <stop offset=".44" stopColor={parts?.finish ?? '#75949e'} />
          <stop offset="1" stopColor="#2d4959" />
        </linearGradient>
        <linearGradient id={id + 'edge'} x2=".94" y2=".4">
          <stop stopColor="#5a747c" />
          <stop offset=".32" stopColor="#c6e6e6" />
          <stop offset=".9" stopColor={parts?.finish ?? '#7c96a0'} />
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
            ]
              .slice(0, (parts?.camera ?? 2) + 1)
              .map(([x, y]) => (
                <g key={x + '-' + y}>
                  <circle cx={x} cy={y} r="8" fill="#122333" stroke={edge} strokeWidth="2" />
                  <circle cx={x} cy={y} r="4" fill={glass} />
                  <circle cx={x - 1} cy={y - 1} r="1" fill="#ddf7fa" />
                </g>
              ))}
            <circle cx="36" cy="14" r="3.5" fill="#fad8a8" />
            {symbol ? (
              <text x="38" y="84" fontSize="12" textAnchor="middle" fontWeight="bold" fill="white">
                {symbol.slice(0, 3)}
              </text>
            ) : (
              <path
                d="M30 73l8-4 8 4-8 4zM30 77l8 4 8-4M30 81l8 4 8-4"
                fill="none"
                stroke="#bcdee2"
                strokeWidth="1.5"
              />
            )}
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
      {kind === 'tablet' && (
        <g transform="translate(170 91) rotate(-8) skewX(-5)">
          <rect x="-106" y="-65" width="209" height="133" rx="12" fill={shell} stroke={edge} strokeWidth="3" />
          <rect x="-103" y="-66" width="206" height="129" rx="10" fill="#081722" />
          <rect x="-97" y="-60" width="194" height="117" rx="7" fill={glass} />
          <g transform="translate(-97 -60) scale(1.075 1.06)">{screen}</g>
          <path
            d="M-62 9Q-48 -43 -47 -16T-28 -26T-9 -15Q-23 11 -4 6T12 -14T43 -19"
            fill="none"
            stroke="#f7efe2"
            strokeWidth="2"
          />
          <path d="M22 27l8-8 80 36-3 7-80-29z" fill={edge} stroke="#daeff2" />
        </g>
      )}
      {kind === 'watch' && (
        <g transform="translate(170 90) rotate(-18)">
          <path d="M-30 -88h60v176h-60z" fill={shell} stroke={edge} />
          <path d="M-25 -85h50M-25 85h50" stroke="#102938" strokeDasharray="3 3" strokeWidth="19" />
          <rect x="42" y="-23" width="10" height="19" rx="3" fill={edge} />
          <rect x="-48" y="-56" width="96" height="112" rx="28" fill={shell} stroke={edge} strokeWidth="3" />
          <rect x="-42" y="-50" width="84" height="100" rx="23" fill={glass} stroke="#03141c" strokeWidth="5" />
          {[27, 21, 15].map((r, i) => (
            <circle
              key={r}
              cx="0"
              cy="-9"
              r={r}
              stroke={['#8cf5ba', '#feac7c', '#73d1f3'][i]}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="73 30"
              fill="none"
            />
          ))}
          <text x="0" y="34" fontSize="12" fill="white" textAnchor="middle">
            09:45
          </text>
        </g>
      )}
      {kind === 'desktop' && (
        <g transform="translate(93 31)">
          <path d="M0 0L101 8L153 -10L55 -18Z" fill={edge} />
          <path d="M0 0L101 8V130L0 116Z" fill={glass} stroke={edge} strokeWidth="4" />
          <path d="M101 8L153 -10V110L101 130Z" fill={shell} />
          <path d="M102 8L153 -10V110L102 130Z" fill={url('pattern')} />
          {[27, 64, 101].map((y) => (
            <ellipse
              key={y}
              cx="127"
              cy={y - 3}
              rx="15"
              ry="17"
              fill="#11222d"
              stroke="#65edcf"
              strokeWidth="2"
            />
          ))}
          <g transform="skewY(7)">
            <path d="M7 9h85v74H8Z" fill="#152a38" stroke="#427689" />
            <path d="M13 61h75v19H13Z" fill={edge} />
            <path d="M20 70h42M63 18v34M69 18v34M75 18v34" stroke="#71e2bc" strokeWidth="3" />
            <circle cx="34" cy="34" r="18" stroke={shell} strokeWidth="6" fill={glass} />
            <path d="M5 97h90v16H5Z" fill={shell} />
          </g>
        </g>
      )}
      {kind === 'earbuds' && (
        <>
          <rect x="105" y="62" rx="29" width="130" height="91" fill={shell} stroke={edge} strokeWidth="2" />
          <path d="M105 96Q164 108 235 96" stroke="#0c1c25" strokeWidth="2" fill="none" />
          <circle cx="170" cy="114" r="2.8" fill="#68ffe1" />
          {[-1, 1].map((dir) => (
            <g key={dir} transform={'translate(170 43) scale(' + dir + ' 1) rotate(-33)'}>
              <rect x="78" y="50" width="17" height="65" rx="8" fill={edge} stroke="#d2e5ec" />
              <ellipse cx="64" cy="48" rx="31" ry="22" fill={shell} stroke={edge} />
              <ellipse cx="40" cy="47" rx="10" ry="15" fill="#132632" />
              <rect x="63" y="33" rx="4" width="21" height="8" fill="#08141c" />
            </g>
          ))}
        </>
      )}
      {kind === 'tv' && (
        <>
          <path
            d="M85 139l-18 21m19-21 13 17m154-17 18 21m-19-21-13 17"
            stroke={edge}
            strokeWidth="5"
            fill="none"
          />
          <rect x="48" y="12" width="244" height="132" rx="4" fill={glass} stroke={shell} strokeWidth="5" />
          <g transform="translate(50 10) scale(1.33 1.18)">{screen}</g>
          <circle cx="170" cy="77" r="22" fill="#0b2032" fillOpacity=".8" stroke="#d8fbfc" />
          <path d="M165 68v18l15-9z" fill="white" />
        </>
      )}
      {kind === 'robot' && (
        <g transform="translate(170 0)">
          {[-1, 1].map((dir) => (
            <g key={dir} transform={'scale(' + dir + ' 1)'}>
              <rect x="21" y="120" width="26" height="40" rx="10" fill="#0a1a22" stroke={edge} />
              <path
                d="M35 79Q68 86 65 114L79 127"
                stroke={shell}
                fill="none"
                strokeWidth="18"
                strokeLinecap="round"
              />
              <circle cx="65" cy="109" r="10" fill={glass} stroke={edge} />
              <path d="M78 128l-4 12m8-16 12 6" stroke={edge} strokeWidth="6" strokeLinecap="round" />
            </g>
          ))}
          <rect x="-41" y="61" width="82" height="81" rx="22" fill={shell} stroke={edge} />
          <rect x="-47" y="15" width="94" height="58" rx="23" fill={shell} stroke={edge} />
          <rect x="-40" y="22" width="80" height="40" rx="16" fill={glass} />
          <path
            d="M-15 36v11M15 36v11M-11 96h22"
            fill="none"
            stroke="#7cffe4"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path d="M-20 117H20m-40 5H20" stroke="#1f3d49" strokeWidth="2" />
        </g>
      )}
      {kind === 'car' && (
        <>
          <path
            d="M33 111L43 82L91 72Q128 38 162 38H201Q213 38 237 61L258 79Q301 85 308 103L312 125L292 131L50 131L29 120Z"
            fill={shell}
            stroke={edge}
            strokeWidth="2"
          />
          <path d="M101 74Q135 43 168 43H198Q210 43 247 78Z" fill={glass} stroke="#94bbc2" strokeWidth="2" />
          <path d="M166 43L161 76M218 57L224 78" stroke="#173442" strokeWidth="5" />
          <path d="M32 111l32-3M41 87l29 4" stroke="#fe8359" strokeWidth="6" />
          <path d="M272 94l30 8" stroke="#e9ffff" strokeWidth="5" />
          <path d="M105 123l121-2M165 79l7 34M143 86h10M196 86h10" stroke="#234455" strokeWidth="2" />
          {[86, 252].map((x) => (
            <g key={x}>
              <circle cx={x} cy="125" r="27" fill="#09131b" stroke="#233944" strokeWidth="3" />
              <circle cx={x} cy="125" r="18" fill={edge} />
              <circle
                cx={x}
                cy="125"
                r="11"
                stroke="#203543"
                strokeDasharray="8 6"
                strokeWidth="10"
                fill="#0b1e25"
              />
            </g>
          ))}
        </>
      )}
    </svg>
  )
}
