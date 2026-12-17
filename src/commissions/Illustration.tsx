import { clients, type Client } from './terms'

// Block-print vignettes, drawn once per opened brief. All three share the
// same three depths, offset sun and ink used by the client emblems.
export function Illustration({ id }: { id: Client }) {
  return (
    <svg
      viewBox="0 0 214 100"
      preserveAspectRatio="xMaxYMax meet"
      aria-hidden="true"
      className="cm-vignette"
      color="#132128"
      fill="currentColor"
    >
      <circle cx={id === 2 ? 92 : 124} cy="52" r="44" fill={clients[id].color} />
      <path
        d="M45 25h31m-34 5h20m115 9h37m-31 6h19M88 9h8"
        stroke="currentColor"
        strokeWidth="2"
        opacity=".3"
      />
      {id === 0 ? (
        <g>
          <path
            opacity=".26"
            d="M23 79V64h9V54h7V29h3v25h7v6h7v-5h17v8h13v16zm124 0V55h11V45h7V31h4v14h13v-7h7v25h8V24h12v38h5v17Z"
          />
          <path d="M9 78h205v22H9z" opacity=".55" />
          <path d="M71 51h76l3 8h12v7H63v-7h8zm14-13h49l6 11H83zm4-11h19v9H91zm29-12h2v21h-2z" />
          <path d="M52 67h78l50-4-24 19H64Z" />
          <g stroke="#e8e4d8" fill="none">
            <path d="M69 63h88m-81-8h66m-53-11h41" strokeWidth="3" strokeDasharray="7 3" />
            <path d="M18 82h148m-62 5h89m-177 3h66m53 5h40" strokeWidth="2" />
          </g>
          <g fill={clients[0].color}>
            <circle cx="143" cy="71" r="1.9" />
            <circle cx="152" cy="70" r="1.9" />
          </g>
          <path d="m117 15-17 4 17 4Z" />
        </g>
      ) : id === 1 ? (
        <g>
          <path opacity=".34" d="M18 99 84 42l26 15 30-21 35 26 39-34v72Z" />
          <path d="m15 100 65-27 52 5 31-8 51 18v12Z" />
          <path d="M94 57h65v24H94zm-3-3a35 35 0 0 1 70 0Z" />
          <path d="M113 54c0-18 6-29 17-35l12 4c-9 8-11 20-11 31Z" fill="#e8e4d8" />
          <g transform="rotate(-31 126 50)">
            <rect x="120" y="44" width="57" height="12" />
            <rect x="168" y="41" width="9" height="18" />
          </g>
          <path stroke="#e8e4d8" d="M98 63h57m-33 7h31" strokeWidth="2" strokeDasharray="3 4" />
          <path stroke="currentColor" d="M75 23h10m-5-5v10m73-19h8m-4-4v8m23 26h13m-6-6v12" strokeWidth="2" />
          <path d="m51 98 10-22 10 22zm12-7 12-30 11 30zm110-6 8-27 9 27zm15 7 12-38 12 38z" />
        </g>
      ) : (
        <g>
          <path opacity=".25" d="M13 100V77l26-3V61h8v12h14V53h18v12h11V51h12v17h22v9h90v23Z" />
          <path d="m21 100 55-17 46-5 92 16v6z" />
          <g stroke="currentColor" fill="none">
            <path
              d="m105 87 17-68 17 68m-30-18 21-15h-16l20 15h-24l28 15h-32l27-15m-19-16 11-13h-8l13 13"
              strokeWidth="3"
            />
            {[11, 19, 27].map((r) => (
              <path
                key={r}
                d={
                  'M' +
                  (122 - r * 0.75) +
                  ' ' +
                  (29 - r * 0.7) +
                  'q' +
                  -r * 0.6 +
                  ' ' +
                  r * 0.7 +
                  ' 0 ' +
                  r * 1.4 +
                  ' M' +
                  (122 + r * 0.75) +
                  ' ' +
                  (29 - r * 0.7) +
                  'q' +
                  r * 0.6 +
                  ' ' +
                  r * 0.7 +
                  ' 0 ' +
                  r * 1.4
                }
                strokeWidth="2.5"
              />
            ))}
          </g>
          <circle cx="122" cy="29" r="4" />
          <path d="M154 87v-22l12-9 12 9v21h-24Zm-8-20 20-14 20 14z" />
          <path d="M160 73h5v6h-5zm8 0h5v6h-5z" fill="#e8e4d8" />
          <path d="m189 91 8-28 8 28zm-129 0 7-25 7 25zm10-5 9-31 10 31z" />
        </g>
      )}
    </svg>
  )
}

export function Mark({ id }: { id: Client }) {
  return (
    <svg
      viewBox="0 0 36 36"
      className="cm-mark"
      stroke="currentColor"
      strokeWidth="2.8"
      fill="none"
      aria-hidden="true"
    >
      {id === 0 ? (
        <path d="M2 15h31L20 25H10ZM10 15l3-8h11v8M3 30l6-2 6 2 6-2 6 2 6-2" />
      ) : id === 1 ? (
        <>
          <path d="M5 22a13 13 0 1 0 17-17L5 22Zm7-10L4 4M24 22l4 9M13 26l-3 5M5 31h28M3 10l7-7" />
        </>
      ) : (
        <>
          <path d="M9 4Q-4 16 9 28M27 4q13 12 0 24M13 9q-7 7 0 14M23 9q7 7 0 14M18 17v16" />
          <circle cx="18" cy="16" r="2.5" />
        </>
      )}
    </svg>
  )
}
