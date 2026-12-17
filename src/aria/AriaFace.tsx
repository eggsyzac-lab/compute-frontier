import { useId } from 'react'
import './portrait.css'

/** Hand-drawn vector portrait. One component can appear both on the dock and in the briefing. */
export default function AriaFace({talking=false}:{talking?:boolean}) {
  const key = 'aria' + useId().replace(/:/g, '')
  const ink = (id:string) => 'url(#'+key+id+')'
  return (
    <svg viewBox="0 0 200 200" className="cf-aria-portrait" data-speaking={talking}
      aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={key+'back'} x2=".35" y2="1">
          <stop stopColor="#ffb76f"/><stop offset="1" stopColor="#c65c43"/>
        </linearGradient>
        <linearGradient id={key+'skin'} x1="0" y1=".2" x2=".98" y2=".7">
          <stop stopColor="#ffd2a1"/><stop offset=".2" stopColor="#eaa173"/>
          <stop offset=".64" stopColor="#c77754"/><stop offset="1" stopColor="#8a443a"/>
        </linearGradient>
        <linearGradient id={key+'hair'} x2=".38" y2="1">
          <stop stopColor="#36535c"/><stop offset=".38" stopColor="#222939"/><stop offset="1" stopColor="#191a2b"/>
        </linearGradient>
        <linearGradient id={key+'neck'} x2="0" y2="1">
          <stop stopColor="#743534"/><stop offset="1" stopColor="#ca7551"/>
        </linearGradient>
      </defs>
      <circle cx="99" cy="105" r="88" fill={ink('back')}/>
      <g opacity=".35" fill="none" stroke="#ffe0a8">
        <circle cx="99" cy="105" r="80"/><circle cx="99" cy="105" r="74"/>
      </g>
      <path d="M24 199Q31 171 67 163L126 154Q168 163 177 199" fill="#15353e"/>
      <path d="M105 173Q148 144 167 199H96Z" fill="#22515a"/>
      <path d="M73 199V149H130L111 199" fill="#d2ebdb"/>
      <g className="af-head">
        <g fill={ink('hair')}>
          <path d="M77 39Q69 25 84 14Q86 4 105 6Q120 -2 132 11Q150 14 147 38L135 55Z"/>
          <path d="M57 109C17 67 58 26 91 25C136 20 161 39 156 87Q156 121 119 144Z"/>
        </g>
        <path d="M84 28Q99 17 124 26Q138 31 138 39L92 39Z" fill="#38c4bb"/>
        <path d="M77 125L77 151Q76 165 66 166L90 183L132 156Q118 153 120 125" fill={ink('neck')}/>
        <path d="M78 128L119 122L118 137Q107 154 77 159" fill="#713633"/>
        <path d="M56 72C64 42 118 36 135 70Q144 87 134 106L120 129Q102 148 87 146Q72 145 61 128Q52 113 53 100Z" fill={ink('skin')}/>
        <path d="M61 77Q78 75 102 51Q108 68 130 86Q134 77 139 76L123 46L92 43L60 60Z" fill="#8b4037" opacity=".45"/>
        <path d="M51 88C30 49 65 24 101 24Q150 22 149 63Q154 84 130 105L126 78Q108 65 103 47Q84 69 56 79L55 96Z" fill={ink('hair')}/>
        <g fill="none" strokeLinecap="round">
          <path d="M45 71Q46 35 90 27M56 70Q87 53 93 35M64 56Q77 47 80 38M112 33Q110 54 126 67M89 18Q93 12 102 11M126 13Q134 15 137 23" stroke="#58737b" strokeWidth="2" opacity=".54"/>
          <path d="M57 69Q43 93 59 110M49 82Q45 107 62 116M92 38Q69 58 52 63" stroke="#242330" strokeWidth="3"/>
          <path d="M50 70Q40 78 41 97" stroke="#161d27" strokeWidth="8"/>
        </g>
        <path d="M50 83Q37 79 36 90V104Q37 117 52 112L54 100Z" fill="#1a303b"/>
        <path d="M46 84L43 87V107L48 110" stroke="#5cd7bd" strokeWidth="3" fill="none"/>
        <path d="M127 89Q143 80 143 96Q137 113 124 113" fill="#cb7750"/>
        <g strokeLinecap="round" fill="none">
          <path d="M61 85Q67 80 77 84M94 83Q107 76 117 83" stroke="#492733" strokeWidth="4"/>
          <path d="M84 94Q82 104 78 108Q77 111 85 111" stroke="#974534" strokeWidth="2"/>
          <path d="M82 104L81 106" stroke="#ffcd9b" strokeWidth="3"/>
        </g>
        <g className="af-eyes">
          <g fill="#fff4df" stroke="#442530" strokeWidth="1">
            <path d="M60 94Q66 86 76 94Q68 101 60 94Z"/><path d="M94 93Q104 83 116 91Q106 102 94 93Z"/>
          </g>
          <g fill="#30222b">
            <circle cx="69" cy="93.5" r="4.3"/><circle cx="104" cy="92.4" r="4.9"/>
            <path d="M58 90L62 91Q69 86 77 94Q69 90 60 95ZM93 94Q101 84 114 89L119 86L115 93Q105 87 93 94"/>
          </g>
          <circle cx="67" cy="92" r="1.4" fill="white"/><circle cx="102" cy="91" r="1.6" fill="white"/>
        </g>
        <ellipse cx="68" cy="105" rx="8" ry="3.5" fill="#d06352" opacity=".45"/>
        <ellipse cx="111" cy="103" rx="12" ry="4.5" fill="#cb574a" opacity=".54"/>
        <g fill="#843c35" opacity=".7">
          <circle cx="69" cy="104" r="1"/><circle cx="72" cy="102" r="1.1"/><circle cx="65" cy="102" r=".9"/>
          <circle cx="105" cy="101" r="1"/><circle cx="107" cy="104" r="1.15"/><circle cx="112" cy="102" r="1.05"/>
        </g>
        <path d="M75 119Q84 116 87 118Q91 115 101 116Q88 135 75 119" fill="#ab4141"/>
        <path d="M75 119Q89 122 101 116Q89 127 75 119" fill="#542632" className="af-mouth"/>
        <path d="M81 120Q88 121 96 118Q89 123 81 120" fill="#fff1d9"/>
        <path d="M83 124Q87 125 90 123" fill="none" stroke="#ff9e86" strokeLinecap="round" strokeWidth="1.6"/>
        <path d="M119 32Q152 40 148 94" stroke="#203441" strokeWidth="10" fill="none"/>
        <path d="M122 31Q150 42 149 78" stroke="#9cd4c7" strokeWidth="3" fill="none" strokeLinecap="round"/>
        <rect x="128" y="77" width="29" height="40" rx="13" fill="#0e2333"/>
        <rect x="133" y="81" width="25" height="33" rx="11" fill="#315467" stroke="#81b9bb" strokeWidth="1.8"/>
        <rect x="140" y="88" width="12" height="19" rx="6" fill="#0c2f36" stroke="#5aefcf" strokeWidth="2"/>
        <path d="M143 110Q138 129 110 128" stroke="#152638" fill="none" strokeWidth="3.1"/>
        <rect x="103" y="124" width="15" height="7" rx="3.5" fill="#142335"/>
        <circle cx="107" cy="127.5" r="1.5" fill="#61ffd6"/>
        <circle cx="128" cy="119" r="3.5" fill="#ffce71"/>
      </g>
      <path d="M76 152L61 161L68 196L89 183ZM119 149L133 156L114 193L89 183Z" fill="#faf0d4"/>
      <path d="M66 153L50 163L46 185L56 184L50 193L54 199H73ZM125 149L146 161L151 181L137 183L142 190L134 199H106Z" fill="#34717b"/>
      <path d="M128 152L110 199M64 158L70 199" stroke="#67d9c5" strokeWidth="2"/>
      <path d="M120 182L126 176L132 182L126 188Z" fill="#ffae62"/>
      <circle cx="91" cy="192" r="2" fill="#4c7071"/>
    </svg>
  )
}
