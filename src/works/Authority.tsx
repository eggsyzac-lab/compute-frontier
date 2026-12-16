import { useState } from 'react'
import { CircleCheck, CircleAlert, Radar, ShieldCheck } from 'lucide-react'
import { money } from '../ui/shared'
import type { GameState } from '../sim/types'
import { dismiss, getWorks, limit, names, quote, setManager, siteName, type Order } from './index'

export type Control = { s: GameState; update: (fn: (draft: GameState) => void | string) => void }
export default function Manager({ s, update, review }: { review: (o: Order) => void } & Control) {
  const w = getWorks(s),
    m = w.manager,
    p = w.proposal
  const [mode, setMode] = useState(m.mode)
  const [adaptive, setAdaptive] = useState(m.enabled)
  const [budget, setBudget] = useState(String(m.budget))
  const [reserve, setReserve] = useState(String(m.reserve))
  const [saved, setSaved] = useState(false)
  const q = p && quote(s, p.order)
  const valid = adaptive || [budget, reserve].every((v) => /^\d+$/.test(v) && Number(v) <= limit)
  const set = (v: string, apply: (n: string) => void) => {
    apply(v.replace(/[^0-9]/g, '').slice(0, 14))
    setSaved(false)
  }
  return (
    <div className="wk-stack">
      {w.crisis && (
        <section className="wk-alert">
          <strong>
            <CircleAlert />
            Action required
          </strong>
          <p>{w.crisis}</p>
          <button
            onClick={() =>
              update((d) => {
                if (d.works) d.works.crisis = null
              })
            }
          >
            Acknowledge
          </button>
        </section>
      )}
      {p && (
        <section className="wk-alert">
          <strong>
            <Radar />
            Owner approval
          </strong>
          <p>
            {siteName(s, p.order.site)} · {names[p.order.kind]}
          </p>
          <p>{p.why}</p>
          {q && typeof q === 'object' ? (
            <button className="wk-go" onClick={() => review(p.order)}>
              Inspect · {money(q.amount)}
            </button>
          ) : (
            <p>{String(q)}</p>
          )}
          <button onClick={() => update(dismiss)}>Defer 7 days</button>
        </section>
      )}
      <div className="wk-title">
        <ShieldCheck />
        <h3>Construction lead</h3>
      </div>
      <div className="wk-line">
        <span>Spent this month</span>
        <b>
          {money(m.spent)} / {money(m.budget)}
        </b>
      </div>
      <progress value={Math.min(m.spent, m.budget)} max={m.budget || 1} />
      <div className="wk-line">
        <span>Cash reserve</span>
        <b>{money(m.reserve)}</b>
      </div>
      <div className="wk-segments">
        {(['auto', 'review', 'manual'] as const).map((k, i) => (
          <button
            key={k}
            data-on={mode === k}
            onClick={() => {
              setMode(k)
              setSaved(false)
            }}
          >
            {['Auto', 'Review', 'Manual'][i]}
          </button>
        ))}
      </div>
      <p>
        {mode === 'auto'
          ? 'Repair and expand existing sites within both limits. Larger orders wait for approval.'
          : mode === 'review'
            ? 'Get one recommendation at a time. Approve each order yourself.'
            : 'Build entirely by hand. Maintenance and alerts continue.'}
      </p>
      <p>Only you can buy land, open campuses or borrow.</p>
      <label className="wk-check">
        <input
          type="checkbox"
          checked={adaptive}
          onChange={(e) => {
            setAdaptive(e.target.checked)
            setSaved(false)
          }}
        />{' '}
        Recalculate each month
      </label>
      {adaptive ? (
        <p>Set aside 40% of opening cash. Spend up to 8% on construction.</p>
      ) : (
        <>
          <label>
            Monthly budget ($)
            <input inputMode="numeric" value={budget} onChange={(e) => set(e.target.value, setBudget)} />
          </label>
          <label>
            Cash reserve ($)
            <input inputMode="numeric" value={reserve} onChange={(e) => set(e.target.value, setReserve)} />
          </label>
          {!valid && <p className="wk-warn">Enter whole dollars up to $10T.</p>}
        </>
      )}
      <button
        className="wk-go"
        disabled={!valid}
        onClick={() =>
          update((d) => {
            const err = setManager(d, mode, Number(budget), Number(reserve), adaptive)
            if (!err) setSaved(true)
            return err
          })
        }
      >
        {saved ? (
          <>
            <CircleCheck />
            Policy active
          </>
        ) : (
          'Apply policy'
        )}
      </button>
      {w.history.length > 0 && (
        <>
          <h4>Works log</h4>
          {w.history.map((row, i) => (
            <div className="wk-event" key={i}>
              <b>D{row.day}</b>
              <p>{row.text}</p>
            </div>
          ))}
        </>
      )}
    </div>
  )
}
