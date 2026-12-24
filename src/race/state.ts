import type { GameState, Rival, Scores } from '../sim/types'

// A lab operates a local paid service (the existing stock exchange ledger) and
// distributes its model more widely via licensees. Keep the two books separate.
export const entrants = [
  ['OpenAI', 'Solstice', 1367, 4, 25],
  ['Google DeepMind', 'Kepler', 1370, 4, 22],
  ['Meta', 'Arbor', 1296, 4, 16],
  ['Anthropic', 'Lyric', 1348, 3, 22],
  ['DeepSeek', 'Contour', 1287, 3, 13],
  ['Samsung', 'Wave', 1205, 3, 21],
  ['Nova Intelligence', 'Nova', 1342, 4, 24],
  ['Helix Research', 'Helix', 1284, 3, 22],
  ['DeepForge', 'Forge', 1168, 2, 13],
  ['Atlas Systems', 'Atlas', 1221, 2, 17],
  ['Orion Technologies', 'Vega', 1129, 2, 19],
  ['Vertex Robotics', 'Servo', 1082, 1, 21],
  ['QuantumMind', 'Qubit', 1091, 1, 22],
  ['Aurora Intelligence', 'Fjord', 976, 1, 15],
] as const
export const core = 12
export const specialties = [
  'Multimodal',
  'Coding',
  'Science',
  'Robotics',
  'Language',
  'Reasoning',
  'Multimodal',
  'Language',
  'Audio',
  'Reasoning',
  'Agents',
  'Image',
  'Reasoning',
  'Science',
  'Image',
  'Coding',
  'Coding',
  'Multimodal',
  'Video',
  'Science',
  'Language',
  'Agents',
  'Image',
  'Robotics',
  'Reasoning',
  'Audio',
] as const
export const categories = [
  'teaser',
  'release',
  'patch',
  'delay',
  'price',
  'deal',
  'research',
  'entry',
  'build',
] as const
export type RacePost = {
  id: number
  day: number
  name: string
  model: string
  text: string
  kind: (typeof categories)[number]
  elo: number
  price: number
  due?: number
}
export type Run = {
  name: string
  users: number
  budget: number
  due: number
  released: number
  speed: number
  switched: number
  count: number
  last: string[]
}
export type Response = 'audit' | 'loyalty' | 'sprint'
export type Race = {
  since: number
  posts: RacePost[]
  sequence: number
  runs: Run[]
  response?: { type: Response; until: number }
  insolvency?: number
  desk: boolean
  switched: number
}
export function raceFeed(s: GameState): RacePost[] {
  if (s.race) return s.race.posts
  return s.rivals.slice(0, 4).map((r, i) => ({
    id: 4 - i,
    day: s.day,
    name: r.name,
    model: r.model,
    elo: r.scores.elo,
    price: r.price ?? 20,
    kind: 'research',
    text: [
      r.model + ' is live. We scored ' + r.scores.elo + ' in Arena. Who wants to try our next build?',
      'Our coding team just posted ' +
        r.scores.swe +
        ' on SWE-Bench with ' +
        r.model +
        '. Send us your trickiest bugs.',
      r.model + ' scored ' + r.scores.gpqa + ' on GPQA. We are taking questions from research labs.',
      'Developers can now try ' +
        r.model +
        ' for $' +
        (r.price ?? 20) +
        ' a month. What should our next release include?',
    ][i],
  }))
}
export function post(
  s: GameState,
  i: number,
  kind: RacePost['kind'],
  text: string,
  model?: string,
  due?: number,
) {
  const a = s.race
  if (!a) return
  const r = s.rivals[i]
  a.posts.unshift({
    id: ++a.sequence,
    day: s.day,
    name: r.name,
    kind,
    text,
    model: model ?? r.model,
    elo: r.scores.elo,
    price: r.price ?? 20,
    ...(due ? { due } : {}),
  })
  if (a.posts.length > 72) a.posts.pop()
}
export function newRun(r: Rival, seats: number): Run {
  return {
    name: r.name,
    users: Math.round(seats * Math.max(1, r.scores.elo - 990) * 2),
    budget: 0,
    due: 0,
    released: 0,
    speed: 0,
    switched: 0,
    count: 0,
    last: [r.model],
  }
}
export function beginRace(s: GameState) {
  if (!s.economy || s.race) return
  const posts = raceFeed(s)
  for (const p of posts) p.day = Math.max(1, s.day - 1)
  s.race = {
    since: s.day,
    posts,
    sequence: 4,
    runs: s.rivals.map((r, i) => newRun(r, s.economy!.labs[i].subscribers)),
    desk: false,
    switched: 0,
  }
}
export function validRace(s: GameState) {
  const a = s.race
  if (a === undefined) return s.rivals.length === core
  const int = (n: number, b = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= 0 && n <= b
  const str = (t: string, n = 100) => typeof t === 'string' && t.length > 0 && t.length <= n
  return (
    !!a &&
    int(a.since, s.day) &&
    a.since > 0 &&
    typeof a.desk === 'boolean' &&
    int(a.switched) &&
    int(a.sequence) &&
    int(a.insolvency ?? 0, 30) &&
    Array.isArray(a.runs) &&
    a.runs.length === s.rivals.length &&
    a.runs.every(
      (r, i) =>
        r &&
        r.name === s.economy?.labs[i].name &&
        int(r.users, 2e9) &&
        int(r.budget, 1e10) &&
        int(r.due, s.day + 120) &&
        int(r.released, s.day) &&
        int(r.count) &&
        int(r.switched) &&
        Number.isFinite(r.speed) &&
        r.speed >= 0 &&
        r.speed <= 1 &&
        Array.isArray(r.last) &&
        r.last.length > 0 &&
        r.last.length <= 4 &&
        r.last.every((m: string) => str(m)),
    ) &&
    (!a.response ||
      (['audit', 'loyalty', 'sprint'].includes(a.response.type) && int(a.response.until, s.day + 30))) &&
    Array.isArray(a.posts) &&
    a.posts.length <= 72 &&
    a.posts.every(
      (p, i) =>
        p &&
        int(p.day, s.day) &&
        p.day > 0 &&
        int(p.id, a.sequence) &&
        p.id > 0 &&
        (!i || p.id < a.posts[i - 1].id) &&
        str(p.model) &&
        str(p.name) &&
        str(p.text, 390) &&
        categories.includes(p.kind) &&
        int(p.elo, 10000) &&
        int(p.price, 100) &&
        (!('due' in p) || int(p.due!, s.day + 120)),
    )
  )
}
export function projectedUsers(s: GameState, i: number) {
  const run = s.race?.runs[i]
  if (run) return run.name === s.rivals[i]?.name ? run.users : 0
  return newRun(s.rivals[i], s.economy?.labs[i]?.subscribers ?? 12800).users
}
export const audience = (s: GameState) => s.users.free + s.users.pro + s.users.ultra
function total(s: GameState) {
  return Math.max(
    1,
    s.rivals.reduce((sum, r, i) => sum + projectedUsers(s, i), audience(s)),
  )
}
export function marketShare(s: GameState) {
  return (100 * audience(s)) / total(s)
}
export function league(s: GameState) {
  const t = total(s)
  return s.rivals.map((r, index) => {
    const users = projectedUsers(s, index)
    return { name: r.name, index, elo: r.scores.elo, users, share: (100 * users) / t }
  })
}
// A common conversion of the three published evaluations for head-to-head
// comparison. These are explicitly labelled projections in the comparison view.
export function inferred(scores: Scores, focus?: string) {
  const { gpqa: g, swe: c, mmlu: m } = scores
  const score = (v: number) => Math.min(100, Math.round(v))
  return {
    Reasoning: score(0.6 * g + 0.4 * m + (focus === 'Reasoning' ? 4 : 0)),
    Math: score(0.55 * g + 0.45 * c + (focus === 'Science' ? 4 : 0)),
    Creativity: score(0.77 * m + 0.23 * g + (['Image', 'Audio', 'Video'].includes(focus ?? '') ? 6 : 0)),
    Image: score(0.65 * m + 0.35 * c + (focus === 'Image' ? 10 : focus === 'Multimodal' ? 6 : 0)),
    Video: score(0.58 * m + 0.42 * g + (focus === 'Video' ? 10 : focus === 'Multimodal' ? 6 : 0)),
    Safety: score(0.42 * g + 0.38 * m + 0.2 * c),
  }
}
