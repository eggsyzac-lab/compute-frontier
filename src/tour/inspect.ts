import type { GameState, Stats } from '../sim/types'
import type { Bay, analyze } from '../works/grid'
import { brief, impact, names, title, W, CW, type Kind, type Estate } from '../works/site'
import { productById } from '../infra/catalog'
import { money } from '../ui/shared'
import { address } from './route'

export type Report = ReturnType<typeof analyze>
type Detail = [string, string]
export const number = (n: number, digits = 1) => n.toLocaleString('en-US', { maximumFractionDigits: digits })
const watts = (v: number) =>
  v >= 1 ? number(v, 3) + ' MW' : v >= 0.001 ? number(v * 1000, 2) + ' kW' : number(v * 1e6) + ' W'
export function inspect(e: Estate, r: Report, hall: number | null, id: number) {
  const room = r.rooms.find((v) => v.at === hall)
  const cell: Bay | undefined = (room?.cells ?? r.cells)[id]
  if (!cell) return null
  const kind = cell.kind as Kind
  const tile = (e.rooms.find((a) => a.at === hall)?.cells ?? e.map).find((v) => v.i === id)
  const gear = tile?.sku ? productById.get(tile.sku) : null
  const bank = cell.quantity
  const details: Detail[] = []
  let description = brief[kind]
  let name = tile ? title(tile) : names[kind]
  if (kind === 'rack' && gear && tile && room) {
    const grade = 1 + ((r.cells[room.at].grade ?? 1) - 1) * 0.08
    const multiplier = impact(tile) * (cell.delivery ?? 0)
    const due =
      gear.maintenance *
      impact(tile) *
      (cell.access ? 1 : 1.5) *
      (1 + Math.max(0, (cell.temperature ?? 0) - 45) / 20)
    description =
      'This rack shares computing power with other halls. Heat, damaged parts and overworked circuits can cut its output.'
    details.push(
      ['Delivered', number(gear.compute * multiplier * grade, 2) + ' CU'],
      ['Memory', number(gear.memory * multiplier) + ' GB'],
      ['Upkeep', money(due) + '/mo'],
    )
  } else if (bank) {
    name = 'Linked rack bank'
    description =
      'This bay represents ' +
      bank +
      ' ' +
      (e.id ? 'regional' : 'Lab') +
      ' ' +
      (bank === 1 ? 'rack' : 'racks') +
      '. Its power and costs are billed at the source. These are the local circuit conditions.'
    details.push(['Linked units', number(bank)], ['Local delivery', number(cell.usage ?? 0) + '%'])
  }
  if (room) {
    if (cell.draw !== undefined && !bank) details.push(['Draw', watts(cell.draw)])
    if (cell.health !== undefined && !bank) details.push(['Condition', number(cell.health) + '%'])
    details.push(
      ['Temperature', cell.temperature + '°C'],
      ['Cooling', cell.cooling + '%'],
      ['Airflow', cell.airflow + '%'],
      ['Panel load', cell.cable ? cell.power + '%' : 'No cable'],
      ['Fiber load', cell.fiber ? cell.network + '%' : 'No fiber'],
    )
    if (kind === 'floor')
      description = cell.reserved
        ? 'Linked equipment uses this bay automatically as inventory grows.'
        : cell.cable && cell.fiber && cell.pipe
          ? 'All three utilities run beneath this empty bay. Inspect the rack quote before buying.'
          : 'To install a server, connect it to power and a live fiber switch and leave space for cooling.'
  } else {
    const selected = r.rooms.find((h) => h.at === id)
    if (selected) {
      name = 'Data center ' + String(cell.hallNumber).padStart(2, '0')
      details.push(
        ['Local racks', number(selected.racks)],
        ['Linked', number(selected.cells.reduce((n, c) => n + (c.quantity ?? 0), 0))],
        ['Local output', number(selected.compute, 2) + ' CU'],
        ['Peak temp', selected.peak + '°C'],
        ['Local draw', watts(selected.mw)],
        ['Upkeep', money(selected.expenses) + '/mo'],
      )
      description =
        'Walk inside to inspect individual machines. Linked Lab and regional equipment keeps its own ledger.'
    } else {
      details.push(
        ['Site power', watts(r.mw)],
        ['Grid limit', watts(r.cap)],
        ['Halls', number(r.rooms.length)],
        ['Site cost', money(r.expenses) + '/mo'],
      )
      if (kind === 'road')
        description =
          'A connected road lets the crew reach your halls. Isolated halls can deliver only 65% output.'
      if (kind === 'grass')
        description = 'This plot is yours. Build alongside a road to keep the new facility connected.'
      if (kind === 'locked')
        description =
          'You must approve purchases of land. Buy a neighboring parcel in the construction editor.'
    }
  }
  const issue =
    cell.issue || (!room && tile && !cell.reachable ? 'Connect a service road to the office' : undefined)
  return { cell, kind, name, description, issue, details, bay: address(id, room ? W : CW) }
}

// These readings use the same company totals as Global. An example trace
// illustrates the processing steps without fabricating or charging real traffic.
export function requestSteps(s: GameState, m: Stats) {
  const used = Math.min(m.tokens, m.demand)
  const gap = m.demand - used
  const active = !!s.liveId
  return [
    [
      'Customers',
      number(m.users) + ' core users',
      'A user sends a prompt. Subscriptions, products and business customers all contribute to demand.',
    ],
    [
      'Network',
      number(m.demand) + ' tokens/s requested',
      'The network carries requests to the servers. In a hall, follow the fiber from the switch to a rack. A break can leave a powered server idle.',
    ],
    [
      'Racks',
      number(m.inferenceCompute, 2) + ' CU for inference',
      m.reservedCompute > 0
        ? number(m.reservedCompute) +
          ' CU are reserved by Dispatch. Shared capacity left after reservations is split between training and answering users.'
        : 'Training builds the next model. Inference is what answers users. Keep enough GPUs available when you launch a training run.',
    ],
    [
      'Model',
      active ? m.live.name + ' · ' + m.live.size : 'No public model',
      !active
        ? s.models.length
          ? 'Choose Plan launch and release a public model.'
          : 'Install computing power and train a model. Commercial launches can attract customers even without paid ads.'
        : m.requiredMemory > m.memory
          ? 'Insufficient memory is slowing the model. Check Models → Research for more efficient formats.'
          : 'The live model generates an answer. Available output is ' +
            number(m.tokens) +
            ' tokens per second across the company.',
    ],
    [
      'Response',
      !active ? 'Awaiting launch' : !m.demand ? 'Ready for traffic' : number(m.uptime, 2) + '% uptime',
      !active
        ? 'After launch, uptime shows the share of customer demand your company can serve. Keep an eye on this number when you begin training another model.'
        : gap > 0
          ? 'Short by ' +
            number(gap) +
            ' tokens/s. Shift compute to inference or add capacity to avoid losing customers.'
          : number(used) +
            ' tokens/s delivered. ' +
            number(m.tokens - used) +
            ' tokens/s remain available for growth.',
    ],
  ] as const
}
