import type { GameState } from '../sim/types'
import { active, programs } from '../venture/platform'
import type { Kind } from './load'
import { catalog, fields, finishes, osFor, standard, type Parts } from './parts'

export function Finish({ color, pick, s }: { color: string; pick: (v: string) => void; s: GameState }) {
  const colors = [...new Set([s.brand?.primary, ...finishes].filter((x): x is string => !!x))]
  return (
    <div className="dv-colors">
      {colors.map((x) => (
        <button key={x} aria-label={'Finish ' + x} aria-pressed={color === x} onClick={() => pick(x)}>
          <i style={{ backgroundColor: x }} />
        </button>
      ))}
      <input type="color" aria-label="Custom finish" value={color} onChange={(e) => pick(e.target.value)} />
    </div>
  )
}
export default function Design({
  s,
  kind,
  value,
  set,
  locked,
  go,
}: {
  s: GameState
  kind: Kind
  value?: Parts
  set: (p: Parts) => void
  locked: boolean
  go: (key: string, detail?: string) => void
}) {
  const options = catalog(kind)
  const os = osFor(kind)
  const chips = s.silicon?.designs ?? []
  return (
    <details className="dv-parts">
      <summary>Design hardware</summary>
      {!value ? (
        <>
          <p>Your existing design stays in production until you change it.</p>
          <button disabled={locked} onClick={() => set(standard(s))}>
            Customize next batch
          </button>
        </>
      ) : (
        <>
          <fieldset disabled={locked}>
            <legend>Finish · {value.finish}</legend>
            <Finish s={s} color={value.finish} pick={(finish) => set({ ...value, finish })} />
            <div className="dv-custom">
              {fields.map((k) => (
                <label key={k}>
                  {options[k][0]}
                  <select
                    aria-label={options[k][0]}
                    value={value[k]}
                    onChange={(e) => set({ ...value, [k]: +e.target.value })}
                  >
                    {options[k].slice(1).map((title, i) => (
                      <option key={title} value={i}>
                        {title}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <label>
                Silicon IP
                <select
                  value={value.chip ?? -1}
                  onChange={(e) => {
                    const mod = { ...value }
                    if (+e.target.value === -1) delete mod.chip
                    else mod.chip = +e.target.value
                    set(mod)
                  }}
                >
                  <option value={-1}>Licensed</option>
                  {chips.map((c, i) => (
                    <option key={i} value={i}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Operating system
                <select value={+value.ownOS} onChange={(e) => set({ ...value, ownOS: !!+e.target.value })}>
                  <option value={0}>Licensed</option>
                  <option disabled={!active(s, os)} value={1}>
                    {s.venture?.services.find((x) => x.key === os)?.name ?? programs[os][0] + ' · locked'}
                  </option>
                </select>
              </label>
            </div>
          </fieldset>
          <p>Own chip technology saves 5% on derivatives. Your own system saves another 4%.</p>
        </>
      )}
      <p>
        {locked
          ? 'Sell all stock before changing parts.'
          : 'Reworking a line costs 30% of its original tooling. Parts lock when you order.'}
      </p>
      <div className="dv-mode">
        <button onClick={() => go('factory', 'gpu')}>GPU studio</button>
        <button onClick={() => go('factory', 'software')}>Software</button>
      </div>
    </details>
  )
}
