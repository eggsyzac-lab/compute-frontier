export const W = 12,
  H = 10,
  CW = 8,
  CH = 7
export function neighbors(i: number, w: number, h: number) {
  const near: number[] = []
  if (i >= w) near.push(i - w)
  if ((i + 1) % w) near.push(i + 1)
  if (i < w * (h - 1)) near.push(i + w)
  if (i % w) near.push(i - 1)
  return near
}
export function connected(path: number[], w: number, h: number) {
  if (!path.length || path.some((i) => !Number.isInteger(i) || i < 0 || i >= w * h)) return []
  const out = new Set<number>([path[0]])
  for (let k = 1; k < path.length; k++) {
    let i = path[k - 1],
      dest = path[k]
    while (i % w !== dest % w) {
      i += i % w < dest % w ? 1 : -1
      out.add(i)
    }
    while (i !== dest) {
      i += i < dest ? w : -w
      out.add(i)
    }
  }
  return [...out]
}
