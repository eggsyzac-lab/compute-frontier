import { bar, buffer, glow, linear, oval, prism, segment, type Ctx } from './brush'
import { project, Z } from './plan'
import type { Cell } from './types'

// Facades are drawn onto transparent plates in the coordinate system of the
// baked Blender kit. A plate is shared by every building of its tier and turn.
// Status lights, rotors and heat plumes are drawn separately in real time.
export class Facades {
  private plates = new Map<number, HTMLCanvasElement>()
  release() {
    for (const sheet of this.plates.values()) sheet.width = 1
    this.plates.clear()
  }
  paint(c: Ctx, cell: Cell, turn: number, low: boolean) {
    const office = cell.kind === 'office'
    if (!office && cell.kind !== 'hall') return
    const tier = office ? 0 : cell.grade || 1
    const id = tier * 4 + turn
    let sheet = this.plates.get(id)
    if (!sheet) {
      const scale = low ? 1 : 2
      sheet = buffer(160 * scale, 176 * scale)
      const plate = sheet.getContext('2d')!
      plate.scale(scale, scale)
      plate.translate(80, 136)
      if (office) headquarters(plate, turn)
      else plant(plate, turn, tier)
      this.plates.set(id, sheet)
    }
    c.drawImage(sheet, -80, -136, 160, 176)
  }
}

const roofs = [0, 0.34, 0.507, 0.719]

// Along each wall the horizontal axis follows the receding perspective.
// Reserve the front delivery doors and the radiator fins along the sides.
function plant(c: Ctx, turn: number, tier: number) {
  const top = roofs[tier] * Z
  const accent = ['', '#1c998e', '#0799ac', '#7960a8'][tier]
  for (const side of [-1, 1]) {
    const front = (turn === 0 && side === -1) || (turn === 3 && side === 1)
    const rear = (turn === 1 && side === 1) || (turn === 2 && side === -1)
    c.save()
    c.transform(side, -0.5, 0, 1, 0, 35)
    if (front) {
      // Three loading doors under a cantilevered canopy.
      bar(c, '#122739', 10, -27, 47, 4)
      bar(c, accent, 10, -29, 47, 3)
      for (const x of [11, 26, 41, 56]) {
        bar(c, '#273643', x, -19, 2.8, 15)
        for (let y = -15; y <= -6; y += 5) bar(c, '#ffb745', x, y, 2.8, 2.3)
      }
      for (const x of [15, 30, 45]) {
        bar(c, '#ffcb77', x, -23, 9, 1.6)
        glow(c, '#ffb34677', x + 4, -21, 7, 0.77)
      }
      if (tier > 1) {
        bar(c, '#50d4c3', 10, -top + 2, 47, 1.4)
        for (let j = 0; j < 5; j++) bar(c, '#9bded533', 14 + j * 9, -top + 4, 3, top - 34)
      }
    } else {
      const start = rear ? 2 : 7
      const width = rear ? 65 : 58
      bar(c, '#102633', start, -top, width, top - 5)
      bar(c, accent, start, -top + 1, width, 4.5)
      bar(c, '#9bf5e0', start, -top + 1, width, 1.2)
      if (rear) {
        // Paired coolant headers feeding a bank of intake louvers.
        for (let j = 0; j < 6; j++) {
          const x = 5 + j * 10
          bar(c, '#435860', x, -top + 7, 8, top - 14)
          for (let y = -top + 9; y < -7; y += 3) bar(c, '#1c3244', x, y, 8, 1.6)
        }
        for (const [i, color] of ['#cb662d', '#3fb7c3'].entries()) {
          const y = -10 - 4 * i
          segment(c, '#0b2334', 4, 5, y + 1, 58, y + 1, 58, -top + 6)
          segment(c, color, 2.5, 5, y, 58 - 4 * i, y, 58 - 4 * i, -top + 6)
          segment(c, '#e0eed68c', 0.8, 5, y - 1, 58 - 4 * i, y - 1)
        }
      } else {
        // Vented steel enclosure with a recognizable server-stack insignia.
        const x = start + 3
        const ledge = -top + 8
        bar(c, '#28464f', x, ledge - 1, 25, top - 14)
        for (let j = 0; j < 3; j++) {
          const y = ledge + j * 5 + (top - 33) * 0.49
          bar(c, '#d5f7ee', x + 3, y, 19, 3.6)
          bar(c, '#18313d', x + 5, y + 1, 2, 1.6)
          bar(c, '#57959b', x + 16, y + 1, 4, 1.6)
        }
        if (tier > 1) {
          // Horizontal service reveals distinguish expanded facilities.
          for (const v of [ledge + 3, -10]) {
            bar(c, '#152e39', x + 2, v, 21, 1.8)
            bar(c, '#567880', x + 2, v + 1.8, 21, 0.7)
          }
          if (tier === 3) {
            for (const v of [ledge + 9, -16]) {
              for (let k = 0; k < 5; k++) bar(c, '#6f939a', x + 3 + k * 4, v, 2, 3)
            }
          }
        }
        for (let j = 0; j < 7; j++) {
          const u = 38 + j * 3.4
          bar(c, '#4d6371', u, ledge, 2, top - 16)
          bar(c, '#adc4c3', u, ledge, 0.75, top - 16)
        }
      }
      bar(c, side === 1 ? '#00163026' : '#fff3c10c', start, -top, width, top - 4)
    }
    c.restore()
  }
  // A roof-mounted cooling plant. The duct, grille, pipes and motor housing
  // all rotate with the building. Clearance is kept around the beacon at tier 3.
  const roof = roofs[tier]
  if (tier === 1) {
    const q = project(0.117, 0.04, turn, roof + 0.047)
    const x = q.x,
      y = q.y
    const a = turn & 1 ? 15 : 37,
      b = turn & 1 ? 37 : 15
    prism(c, x + 3, y + 2, a + 1, b + 1, 1, '#12243564', '#17233255', '#17233255')
    prism(c, x, y, a, b, 8, '#9faeb4', '#607883', '#354b58')
    c.save()
    c.translate(x, y - 8)
    c.transform(1, 0.5, -1, 0.5, 0, 0)
    c.rotate((turn * Math.PI) / 2)
    bar(c, '#192c37', -17, -6.5, 34, 13)
    for (let i = -16; i <= 16; i += 3) bar(c, '#688799', i, -6, 1.4, 12)
    c.restore()
  }
  for (let j = 0; j < (tier === 1 ? 1 : 2); j++) {
    for (const x of [-0.004, 0.223]) {
      const q = project(x, j * 0.257 - 0.231, turn, roof + 0.184)
      oval(c, '#202e37', q.x, q.y + 1, 10.6, 5.6)
      oval(c, '#b2ccc9', q.x, q.y, 10.4, 5.3)
      oval(c, '#0e1d2b', q.x, q.y, 9.2, 4.7)
    }
  }
  // Inspection steps and stainless guard rail on the outboard edge.
  const a = project(-0.38, -0.36, turn, roof + 0.04)
  const b = project(-0.38, 0.17, turn, roof + 0.04)
  if (turn === 1 || turn === 2) {
    for (let j = 0; j <= 4; j++) {
      const x = a.x + ((b.x - a.x) * j) / 4
      const y = a.y + ((b.y - a.y) * j) / 4
      segment(c, '#344550', 1.3, x, y, x, y - 6)
    }
    segment(c, '#e3ad56', 1.5, a.x, a.y - 6, b.x, b.y - 6)
  }
}

function headquarters(c: Ctx, turn: number) {
  // Warm office interiors behind the curtain wall, with recessed lobby.
  for (const side of [-1, 1]) {
    c.save()
    c.transform(side, -0.5, 0, 1, 0, 30)
    for (let j = 0; j < 5; j++) {
      const y = -j * 13.33 - 18
      for (let i = 0; i < 6; i++) {
        if ((i * 5 + j * 3 + side + turn + 2) % 7 > 1 || j === 0) continue
        const u = i * 8.4 + 5
        bar(c, linear(c, u, y, 2, 7, '#fac780cb', '#f6a45968', '#80391521'), u, y, 6.5, 8.4)
        bar(c, '#fff1be', u, y, 6, 1.1)
      }
    }
    bar(c, '#d5843e', 1, -77, 62, 2.4)
    bar(c, '#f8c378', 1, -77, 62, 0.9)
    c.restore()
  }
  const q = project(0.118, 0.164, turn, 0.827)
  prism(c, q.x, q.y, 21, 21, 2.4, '#486763', '#98a5a0', '#344752')
  for (let j = 0; j < 6; j++) {
    const x = q.x - 7 + (j % 3) * 5 + Math.floor(j / 3) * 3
    const y = q.y - 4 + Math.floor(j / 3) * 3 + (j % 3 === 1 ? 0 : 1)
    const size = j % 3 === 1 ? 1.33 : 0.87
    oval(c, '#1a4640', x + 1.4, y - 0.8, 4 * size, 3.4 * size)
    oval(c, j % 2 ? '#557e48' : '#6b9955', x, y - 1.7, 3.7 * size, 3.1 * size)
    oval(c, j % 2 ? '#87ae57' : '#b5c85f', x - 1, y - 2.7, 2.3 * size, 1.5 * size)
  }
  const mast = project(-0.25, -0.25, turn, 0.819)
  prism(c, mast.x, mast.y, 7, 7, 3, '#dde4de', '#849da2', '#405860')
  segment(c, '#2e4659', 2.5, mast.x, mast.y - 2, mast.x, mast.y - 27)
  segment(c, '#dce1d9', 1, mast.x - 0.6, mast.y - 2, mast.x - 0.6, mast.y - 27)
  for (const dx of [-4, 4]) {
    bar(c, '#394958', mast.x + dx - 1.5, mast.y - 19, 3, 9)
    bar(c, '#ede9d5', mast.x + dx - 1, mast.y - 19, 1.8, 8)
    segment(c, '#3d4a50', 1.3, mast.x, mast.y - 15, mast.x + dx, mast.y - 15)
  }
  oval(c, '#f97a48', mast.x, mast.y - 27, 1.6, 1.5)
}

export function status(c: Ctx, cell: Cell, turn: number, time: number, low: boolean, dust: boolean) {
  const tier = cell.grade || 1
  const offline = cell.disabled || (cell.health ?? 100) < 30
  const hot = (cell.temperature ?? 0) >= 49
  const used = (cell.usage ?? 0) > 0
  const tint = offline ? '#f95353' : hot ? '#ffac46' : used ? '#50facc' : '#80aec5'
  const side = turn === 0 || turn === 2 ? 1 : -1
  const y = 35 - roofs[tier] * Z + 3.4
  if (!offline || Math.sin(time * 4) > 0) {
    segment(c, tint, 1.9, side * 8, y - 4, side * 64, y - 32)
    if (!low && used) {
      const dx = 10 + ((time * 16) % 46)
      glow(c, tint + '9e', dx * side, y - dx * 0.5, 10, 0.6)
      segment(c, '#effffc', 1.9, side * dx, y - dx / 2, side * (dx + 6), y - dx / 2 - 3)
    }
  }
  if (!low) {
    for (let j = 0; j < (tier === 1 ? 1 : 2); j++) {
      for (const x of [-0.004, 0.223]) {
        const q = project(x, j * 0.257 - 0.231, turn, roofs[tier] + 0.184)
        oval(c, '#8fabaf', q.x, q.y, 2, 1.2)
        if (dust && hot) {
          const f = (time * 0.8 + x + j * 0.23) % 1
          glow(c, '#e6edec5c', q.x + 11 * f, q.y - 19 * f, 7 + 8 * f)
        }
      }
    }
  }
}
