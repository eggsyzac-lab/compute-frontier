import { bar, buffer, linear, polygon, segment, type Ctx } from './brush'
import { project } from './plan'

// Align a local plane to either the front/back I/O panel or visible side door
// of the existing Blender rack. Coefficients match forge.py's 54 x 72 case.
function sideDoor(c: Ctx, d: number) {
  const p = project(d < 2 ? 0.289 : -0.289, 0, d, 0.49)
  c.transform(1, d % 2 ? 0.5 : -0.5, 0, 1, p.x, p.y)
}

function jackPanel(c: Ctx, d: number) {
  const p = project(0, d === 3 || d === 0 ? 0.407 : -0.407, d, 0.49)
  c.transform(1, d % 2 ? -0.5 : 0.5, 0, 1, p.x, p.y)
}

// Cache the glass reflections, heat sinks and patch leads once per visible
// orientation. A hall with 100 identical cabinets needs only one overlay.
export class CabinetGlass {
  private pieces = new Map<number, HTMLCanvasElement>()
  clear() {
    this.pieces.forEach((canvas) => (canvas.width = 1))
    this.pieces.clear()
  }
  paint(c: Ctx, turn: number, network: boolean) {
    const key = turn + (network ? 4 : 0)
    let image = this.pieces.get(key)
    if (!image) {
      image = buffer(212, 240)
      const plate = image.getContext('2d')!
      plate.setTransform(2, 0, 0, 2, 106, 224)
      plate.save()
      sideDoor(plate, turn)
      const copper = network ? '#e7aa47' : '#bf7556'
      bar(plate, '#0e2430', -23, -36, 46, 72)
      bar(plate, '#09151f', -21, -34, 42, 68)
      // Four processor sleds set back behind a smoked service door.
      for (let i = 0; i < 4; i++) {
        const y = -29 + i * 14
        bar(plate, '#273c4d', -16, y, 31, 12)
        bar(plate, '#455b6b', -16, y, 30, 1)
        for (const x of [-14, 0]) {
          bar(plate, '#11222e', x, y + 2, 12, 8)
          for (let fin = 0; fin < 5; fin++) bar(plate, '#3a576b', x + 1 + fin * 2.1, y + 3, 1, 6)
        }
        segment(plate, '#7091a4', 1.2, -16, y + 11, 9, y + 11)
        segment(plate, i % 2 ? copper : '#358daf', 1.6, 18, y - 2, 18, y + 10, 13, y + 10, 13, y + 6)
        bar(plate, '#8198a5', 16, y - 1, 4, 2.5)
      }
      bar(plate, copper, -19, -33, 1.8, 63)
      for (let x = -15; x < 15; x += 3) bar(plate, '#3e5869', x, 27, 1.2, 5)
      // Diagonal highlights break across the seam where the two glass doors meet.
      bar(plate, linear(plate, -22, -30, 34, 57, '#b0e1ee29', '#18394a25', '#081c3255'), -22, -35, 44, 70)
      polygon(plate, '#c4e2ef1e', -22, -35, -10, -35, 22, 15, 22, 34)
      polygon(plate, '#c4e2ef14', -7, -35, -2, -35, 22, 2, 22, 10)
      bar(plate, '#c1d8dd8c', -22, -35, 42, 1)
      plate.restore()
      jackPanel(plate, turn)
      bar(plate, '#5593a41f', -17, -33, 34, 69)
      polygon(plate, '#d0eefd29', -17, -33, -8, -33, 17, 6, 17, 19)
      bar(plate, '#b3d6eb6c', -17, -33, 1, 68)
      bar(plate, '#0e1920', -17, -34, 34, 4)
      bar(plate, network ? '#e1a247' : '#8eb0bf', -14, -33, 12, 2)
      this.pieces.set(key, image)
    }
    c.drawImage(image, -53, -112, 106, 120)
  }
}

// Omit the moving transfer indicators on budget devices.
// A red status on a damaged rack always wins over normal activity.
export function transfers(c: Ctx, d: number, t: number, load: number, ink: string) {
  c.save()
  sideDoor(c, d)
  const tick = Math.floor(t * (3 + Math.min(100, load) * 0.025))
  for (let i = 0; i < 4; i++) {
    bar(c, (i + tick) % 3 === 0 ? '#376573' : ink, -16, -19 + i * 14, 3.6, 1.8)
    if (i === tick % 4) bar(c, '#c2fff6', -9 + (tick % 5) * 3, -19 + i * 14, 4.2, 1.5)
  }
  c.restore()
  c.save()
  jackPanel(c, d)
  bar(c, ink, 5, -33, 9, 2)
  c.restore()
}
