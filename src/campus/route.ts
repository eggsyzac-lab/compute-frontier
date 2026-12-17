import type { Room } from '../works/site'
import { CH, CW, H, W, estateOf, siteExists, starterAt, sockets } from '../works/site'
import type { GameState } from '../sim'

export function yard(site: number, room: number | null = null, cell?: number) {
  return ['yard', site, room ?? -1, cell].join(':')
}

// Global and the home map share these links. A sold site, removed room or
// edited plan may invalidate a link by the time the editor is opened.
export function constructionTarget(s: GameState, initial?: string) {
  if (initial === 'rack') return vacantRack(s)
  const [mode, region, roomId, id] = (initial ?? '').split(':')
  const n = Number(region)
  const site = ['site', 'yard'].includes(mode) && siteExists(s, n) ? n : 0
  const hall =
    initial === 'campus' || (mode === 'yard' && roomId === '-1')
      ? null
      : mode === 'yard' && estateOf(s, site).rooms.some((r) => r.at === Number(roomId))
        ? Number(roomId)
        : starterAt
  const i = Number(id)
  const path =
    mode === 'yard' &&
    id &&
    n === site &&
    Number(roomId) === (hall ?? -1) &&
    Number.isInteger(i) &&
    i >= 0 &&
    i < (hall === null ? CW * CH : W * H)
      ? [i]
      : []
  return { site, hall, path }
}

// Recommend a connected empty bay. The quote is only a preview and always
// goes through the ordinary collision, hardware and cash checks at purchase.
export function wiredBay(room: Room) {
  return room.lines.findIndex(
    (mask, j) => mask === 7 && !(room.at === starterAt && sockets.includes(j)) && !room.cells.some(t => t.i === j),
  )
}

export function vacantRack(s: GameState) {
  const e = estateOf(s, 0)
  for (const r of e.rooms) {
    const i = wiredBay(r)
    if (i >= 0) return { site: 0, hall: r.at, path: [i] }
  }
  return { site: 0, hall: starterAt, path: [] }
}
