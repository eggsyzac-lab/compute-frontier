import type { HardwareKind } from '../sim/types'

type Mode = 'idle' | 'train' | 'serve' | 'fault'
type Paint = string | CanvasGradient
type Point = [number, number]

const signals = {
  idle: ['#11ed87', '#bcffce'],
  serve: ['#00ddff', '#cbffff'],
  train: ['#ff7115', '#fff396'],
  fault: ['#ff133e', '#ffd3dc'],
}
const steel = { top: '#8299b9', face: '#31445c', side: '#1d3048' }
const dark = { top: '#485e78', face: '#182434', side: '#0d1928' }
const ice = { top: '#eef9ff', face: '#94b0c9', side: '#536b86' }
const yellow = { top: '#ffce55', face: '#db8515', side: '#a65516' }
const ink = '#050d18'

/** Paint a machine once into a cached CanvasTexture. Model coordinates use the
 * horizontal pixel displacement on the isometric grid (56 units per tile). */
export function drawEquipment(c: CanvasRenderingContext2D, kind: HardwareKind, mode: Mode): void {
  const [light, core] = signals[mode]
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'

  function gradient(x: number, y: number, endX: number, endY: number, ...colors: string[]) {
    const g = c.createLinearGradient(x, y, endX, endY)
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
    return g
  }
  function rect(x: number, y: number, w: number, h: number, paint: Paint) {
    c.fillStyle = paint
    c.fillRect(x, y, w, h)
  }
  function line(paint: Paint, width: number, ...pts: Point[]) {
    c.beginPath()
    pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y))
    c.strokeStyle = paint
    c.lineWidth = width
    c.stroke()
  }
  function poly(paint: Paint, ...pts: Point[]) {
    c.beginPath()
    pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y))
    c.closePath()
    c.fillStyle = paint
    c.fill()
  }
  function disk(x: number, y: number, r: number, color: Paint, ratio = 1) {
    c.beginPath()
    c.ellipse(x, y, r, r * ratio, 0, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  function glow(x: number, y: number, w: number, h: number, color: string) {
    c.save()
    c.translate(x, y)
    c.scale(w, h)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    rect(-1, -1, 2, 2, g)
    c.restore()
  }

  // Each plane maps its local rectangle to a different face of the same solid.
  function front(w: number, d: number, z: number, draw: () => void) {
    c.save()
    c.transform(1, .5, 0, 1, -(w + d) / 2, (d - w) / 4 - z)
    draw()
    c.restore()
  }
  function side(w: number, d: number, z: number, draw: () => void) {
    c.save()
    c.transform(1, -.5, 0, 1, (w - d) / 2, (w + d) / 4 - z)
    draw()
    c.restore()
  }
  function roof(w: number, d: number, z: number, draw: () => void) {
    c.save()
    c.transform(1, .5, -1, .5, (d - w) / 2, -(w + d) / 4 - z)
    draw()
    c.restore()
  }
  function box(w: number, d: number, base: number, h: number, paint: typeof steel) {
    const z = base + h
    front(w, d, z, () => {
      rect(0, 0, w, h, gradient(0, 0, w, h * .45, paint.face, paint.face, ink))
      rect(0, h - 1, w, 1, '#000817bb')
      rect(0, 0, 1, h, '#adcded80')
      rect(w - 1.5, 0, 1.5, h, '#becfe288')
    })
    side(w, d, z, () => {
      rect(-.3, 0, d + .3, h, gradient(d * .65, h, d * .4, 0, ink, paint.side, paint.side))
      rect(0, 0, 1, h, '#051524c0')
      rect(d - 1, 0, 1, h, '#98daff70')
      rect(0, h - 1, d, 1, '#020919cc')
    })
    roof(w, d, z, () => {
      rect(0, 0, w, d, gradient(0, d, w, 0, paint.face, paint.top, paint.top))
      line('#e4f7ff88', 1, [.4, .6], [w - .5, .6], [w - .5, d - .5], [.4, d - .5], [.4, .6])
    })
  }
  function vent(x: number, y: number, w: number, h: number, count: number, tint = '#3b5168') {
    rect(x, y, w, h + 1, '#b5d7f67a')
    rect(x, y, w, h, ink)
    const dy = (h - 2) / count
    for (let i = 0; i < count; i++) {
      rect(x + 1.2, y + 1.6 + i * dy, w - 2.4, dy * .45, tint)
    }
  }
  function fan(x: number, y: number, r: number, edge: string) {
    disk(x, y, r + 1.5, '#d3efff9e')
    disk(x, y - 1, r + 1.5, '#34465c')
    disk(x, y, r + .5, edge)
    disk(x, y, r - 1, ink)
    c.save()
    c.translate(x, y)
    c.scale(r / 16, r / 16)
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4)
      c.beginPath()
      c.moveTo(0, 1)
      c.quadraticCurveTo(-4, -14, 2, -14)
      c.lineTo(8, -11)
      c.quadraticCurveTo(3, -10, 1, 1)
      c.fillStyle = gradient(3, -2, 5, -13, '#1f3451', '#67829c')
      c.fill()
    }
    for (const size of [8, 11]) {
      c.beginPath()
      c.arc(0, 0, size, 0, Math.PI * 2)
      c.lineWidth = .85
      c.strokeStyle = '#08101d'
      c.stroke()
    }
    line('#08101d', 1.6, [-11, -11], [11, 11])
    line('#08101d', 1.6, [11, -11], [-11, 11])
    disk(0, 0, 4.5, '#17273e')
    disk(0, 0, 2.7, '#849fba')
    disk(0, 0, 1.2, edge)
    c.restore()
  }
  function screws(w: number, h: number, gap: number) {
    for (const x of [gap, w - gap]) for (const y of [gap, h - gap]) {
      disk(x, y + .5, 1, '#bce6ff')
      disk(x, y, 1, '#253950')
    }
  }
  function pipe(color: string, width: number, ...pts: Point[]) {
    line('#020816b0', width + 2, ...pts.map(([x, y]): Point => [x + .6, y + 1.2]))
    line(color, width, ...pts)
    line('#ffffff87', width / 4, ...pts.map(([x, y]): Point => [x - .5, y - .65]))
  }
  function status(y: number, tint = light) {
    rect(30, y - 3, 15, 7, '#112134')
    rect(31, y - 2, 13, 5, '#03111d')
    glow(38, y, 14, 9, tint + 'ba')
    rect(33, y - 1, 9, 2, tint)
    rect(33, y - 1, 6, 1, '#efffff')
  }
  function hazard(x: number, y: number, w: number) {
    rect(x, y, w, 4, ink)
    for (let n = 0; n + 6 <= w; n += 6)
      poly('#ffc847', [x+n,y+4],[x+n+3,y],[x+n+6,y],[x+n+3,y+4])
  }
  function rack(tier: number) {
    const trim = tier === 2 ? '#ffb147' : '#69b8ff'
    const metal = tier === 2 ? ice : tier ? steel : dark
    // Reflections fall away from each glass-fronted cabinet and stop inside
    // the shared atlas frame. No per-rack reflection surface is needed.
    glow(-31, 19, 43, 20, light + '69')
    front(51, 59, 0, () => {
      for (const x of [6.5, 44.5]) {
        const fade = gradient(x, 0, x, 21, light + '9e', light + '00')
        poly(fade, [x-2,0],[x+2,0],[x+4,21],[x-4,21])
      }
      for (let i = 0; i < 4; i++)
        rect(11, 4+i*4, 28, 2, light + ['62','43','27','14'][i])
    })
    box(47, 55, 0, 5, dark)
    box(51, 59, 4, 88, metal)
    side(51, 59, 92, () => {
      rect(3, 2, 52, 82, gradient(0, 0, 32, 77, '#273b52', '#132538', '#081424'))
      rect(5, 3, 49, 79, '#091325')
      rect(6, 4, 47, 77, gradient(0, 0, 36, 70, '#2e4156', '#152334', '#0a1325'))
      for (const y of [7, 66]) vent(10, y, 39, 12, 4)
      for (const x of [8, 50]) rect(x, 21, 1, 42, '#00071488')
      rect(11, 23, 17, 5, '#43556c')
      rect(12, 24, 10, 1.2, '#8da9be')
      rect(12, 26, 6, .75, '#6a8297')
      if (tier) {
        rect(9, 20, 41, 44, gradient(10, 14, 50, 71, '#345676', '#08172a', '#0b2038'))
        for (let n = 0; n < 7; n++) {
          const base = 23 + n * 6
          rect(10, base, 37, 3, ink)
          rect(11, base + .3, 16, 1.4, trim + 'ca')
          rect(39, base + .3, 5, 1.6, n % 3 ? '#5591ab' : light)
        }
        const tube = tier > 1 ? '#ee8f2c' : '#24a6dc'
        for (const x of tier === 2 ? [11, 36] : [20, 34]) {
          pipe(tube, tier === 2 ? 6 : 5, [x, 5], [x + 5, 12], [x + 5, 76], [x, 83])
          for (const y of [16, 41, 68]) {
            rect(x + 1, y, 8, 6, '#081225')
            rect(x + 1, y + .5, 8, 3.5, gradient(x + 1, y, x + 9, y, '#7f94a9', '#d4e2e3', '#55667b'))
          }
        }
      }
      if (tier === 2) {
        for (const x of [3, 51]) {
          rect(x, 2, 5.5, 83, gradient(x, 2, x+5, 2, '#496788','#d9edf8','#839cb5'))
          rect(x+.7, 8, 3.7, 29, '#202d42')
          rect(x+1.6, 12, 1.8, 21, light)
          rect(x+1.2, 42, 2.6, 34, '#67839a')
        }
        rect(21, 28, 16, 26, '#0e1a2d')
        for (let n = 0; n < 3; n++)
          line(trim, 2.3, [23, 33+n*6], [29, 36+n*6], [35, 33+n*6])
      }
      rect(2, 2, 2, 80, '#63829944')
      rect(54, 4, 2, 75, '#798b9f4d')
      rect(1, 0, 20, 85, gradient(1, 0, 21, 0, light + '23', light + '00'))
    })
    front(51, 59, 92, () => {
      const frame=gradient(0, 0, 3, 82, '#9baac1','#e6f3fc','#a4c3d5','#4d6781')
      rect(2, 1, 47, 84, tier === 2 ? frame : '#3e546a')
      rect(3, 2, 45, 82, '#020816')
      rect(7, 5, 37, 7, '#1b2a3b')
      rect(13, 6, 25, 5, ink)
      glow(25, 7, 24, 10, light + 'ce')
      rect(15, 6, 21, 3.3, light)
      rect(16, 6.4, 19, 1.4, core)
      for (let n = 0; n < 8; n++) {
        const y = 14 + n * 8
        rect(9, y, 33, 7, gradient(17, y, 17, y + 7, '#43546b', '#192d44', '#081320'))
        rect(11, y + 1, 29, 5, ink)
        for (const x of [12, 15, 18, 21, 24])
          rect(x, y + 2, 1.3, 3, '#354760')
        rect(29, y + 2, 4, 2.5, n % 3 === 0 ? '#aeccde' : '#518aa4')
        rect(35, y + 2, 4, 2.5, n === 5 ? '#617884' : core)
        glow(37, y + 3, 9, 4.5, light + 'aa')
        if (tier === 1) rect(12, y + 2, 14, 1.6, light)
        if (tier === 2) {
          for (let i = 0; i < 3; i++) {
            rect(12+i*5.5, y + 1.8, 4.4, 3.4, light + '95')
            rect(12+i*5.5, y + 2.3, 4.4, 1.6, core)
          }
          rect(29, y + 2, 4, 2.5, trim)
        }
      }
      // Reflected ceiling lights in the glazed door.
      poly('#92d3ff20', [8, 13], [34, 13], [8, 54])
      poly('#bbe7ff16', [42, 33], [42, 48], [23, 77], [13, 77])
      for (const x of [6.5, 44.5]) {
        rect(x - 2.2, 6, 4.4, 75, '#000713')
        rect(x - 5.5, 7, 11, 73, gradient(x - 5.5, 5, x + 5.5, 5, light + '00', light + 'af', light + '00'))
        rect(x - 1.35, 9, 2.7, 68, light)
        rect(x - .75, 10, 1.5, 66, core)
        for (const y of [10, 76]) glow(x, y, 8, 9, light + '97')
      }
      for (const x of [1, 48]) {
        rect(x, 3, 1.3, 80, '#89a7bc79')
        if (tier === 2) {
          rect(x-1, 0, 3.5, 85, frame)
          for (const y of [9, 68]) rect(x-1, y, 3.5, 8, trim)
        }
      }
      if (tier) {
        for (const y of [12, 77]) rect(10, y, 31, 1, trim)
        rect(42, 34, 3.2, 17, '#071023')
        rect(42.5, 35, 1.5, 14, '#cfe9f8')
      }
      rect(12, 79, 27, 2, '#344458')
      rect(18, 79, 15, 1.5, light + '9a')
    })
    box(51, 59, 92, 3, metal)
    roof(51, 59, 95, () => {
      rect(2, 2, 47, 55, gradient(5, 56, 48, 2, '#24364b', '#4e667f', '#687e97'))
      rect(4, 5, 43, 47, '#17273a')
      rect(5, 6, 41, 45, gradient(4, 5, 35, 50, '#2b435c', '#4b6077'))
      if (tier === 0) {
        fan(25.5,25,14.5,'#94b4c4')
        for(const x of [8,39]) for(let j=0;j<3;j++)
          rect(x,14+j*9,3,5,trim)
        rect(6,42,39,10,'#0c1a28')
        c.fillStyle='#eaf3fb'
        c.font='900 9px sans-serif'
        c.fillText('GPU',9,50)
        for (const x of [36,40]) rect(x,44,2.5,6,'#ffac54')
      } else {
        rect(1, 1, 49, 56, tier === 2
          ? gradient(4, 56, 44, 0, '#7992ab','#d1e7ee','#fbfcf9','#a3bbd1')
          : gradient(4, 56, 44, 0, '#123459','#335574','#678baf'))
        if (tier === 2) {
          // Twin overhead heat exchangers flank the copper busbar.
          rect(4, 4, 43, 37, '#4c6278')
          for (const x of [5, 28]) {
            vent(x, 5, 18, 35, 9, '#8da3b9')
            for(const u of [x+2, x+14]) rect(u, 6, 1, 33, '#5f7f9c')
          }
          pipe('#e79844', 3.4, [26, 40], [26, 7])
          for (const y of [10, 34]) disk(26, y, 3.5, '#ffca64')
        } else {
          for (const x of [14, 37]) fan(x, 23, 10, '#82dcff')
          for (const y of [6, 38]) pipe('#439ada', 3.1, [7, y], [44, y])
        }
        rect(5, 42, 41, 11, '#0d2038')
        c.fillStyle = '#f2faff'
        c.font = '900 9.8px sans-serif'
        c.fillText(tier === 2 ? 'B200' : 'H100', 8, 51, 28)
        for (const x of [37, 41]) rect(x, 44, 2.3, 7, trim)
      }
      rect(7, 53, 37, 4, gradient(7, 53, 7, 57, light + '00', light + '72'))
      rect(15, 55, 21, 1.5, light)
      screws(51, 59, 3)
    })
  }

  function cooler(liquid: boolean) {
    const h = liquid ? 76 : 67
    const blue = mode === 'fault' ? light : '#27dffe'
    box(48, 49, 0, 6, dark)
    box(52, 53, 4, h - 8, ice)
    side(52, 53, h - 4, () => {
      rect(4, 2, 45, h - 14, gradient(0, 2, 0, h, '#6484a1', '#30485f'))
      vent(7, 5, 39, h - 21, 11, '#58708c')
      rect(24, 5, 3, h - 21, '#7e9eb6')
      if (liquid) {
        for (const x of [14, 33]) {
          pipe(x === 14 ? '#0276c3' : '#c85941', 6, [x, 0], [x, 43], [x + 8, 51], [x + 8, 66])
          for (const y of [4, 36]) rect(x - 4, y, 8, 4, '#afc3d8')
        }
      }
    })
    front(52, 53, h - 4, () => {
      rect(3, 3, 46, h - 14, '#b3cce0')
      rect(5, 5, 42, 8, '#324c66')
      rect(7, 7, 14, 3, blue)
      rect(8, 7, 9, 1.4, '#edffff')
      for (const x of [37, 40, 43]) rect(x, 8, 1.6, 2, '#d3fffc')
      const hh = h - 32
      vent(6, 16, 40, hh, 7, '#516984')
      for (let i = 0; i < 7; i++) {
        const y = 17 + i * (hh - 2) / 7
        rect(8, y, 36, 1.5, '#adc6d7')
        rect(8, y + 1.6, 36, 1.5, blue)
      }
      glow(26, 17 + hh / 2, 30, hh * .85, blue + '60')
      rect(24, 16, 3, hh, '#8da6c6')
      rect(24, 16, 1.2, hh, '#d4ecf9')
    })
    box(54, 55, h - 4, 4, ice)
    roof(54, 55, h, () => {
      screws(54, 55, 3)
      if (liquid) {
        fan(16, 16, 13, blue)
        fan(38, 39, 13, blue)
        vent(32, 8, 16, 11, 3)
        vent(6, 36, 16, 11, 3)
      } else {
        fan(27, 27.5, 22, blue)
      }
    })
  }

  function network() {
    box(49, 47, 0, 5, dark)
    box(53, 51, 4, 73, steel)
    side(53, 51, 77, () => {
      rect(4, 4, 43, 65, '#10192c')
      for (const y of [7, 27, 47]) vent(7, y, 37, 17, 5)
      for (const x of [12, 22]) {
        pipe(x === 12 ? '#774bce' : '#3265e1', 3.5, [x, 12], [x+9, 22], [x+9, 54], [x, 65])
      }
    })
    front(53, 51, 77, () => {
      rect(3, 3, 47, 67, '#02081a')
      for (let n = 0; n < 5; n++) {
        const y = 5 + n * 13
        rect(5, y, 43, 10, gradient(5, y, 47, y, '#465b78', '#202f47'))
        rect(7, y + 2, 39, 6, ink)
        for (let i = 0; i < 8; i++) {
          const x = 8 + i * 4.8
          rect(x, y + 2, 3.8, 4.5, '#425572')
          rect(x, y + 3, 3, 2, ink)
          rect(x, y + 7, 2.5, 1.4, i % 3 ? '#5affcc' : '#3eb5ff')
        }
      }
      for (const [x, y, tint] of [[10, 9, '#9764e4'], [14, 9, '#f1ad4f'], [11, 35, '#26b2ee'], [30, 22, '#5eb9f3'], [32, 48, '#ff9743']] as const) {
        c.beginPath()
        c.moveTo(x, y)
        c.bezierCurveTo(x - 4, y + 18, x + 11, y + 23, x + 9, y + 13)
        c.strokeStyle = ink
        c.lineWidth = 3.6
        c.stroke()
        c.strokeStyle = tint
        c.lineWidth = 2
        c.stroke()
      }
      status(34, mode === 'fault' ? light : '#19efbc')
    })
    box(53, 51, 77, 3, steel)
    roof(53, 51, 80, () => {
      vent(7, 7, 39, 21, 6, '#576e88')
      rect(7, 33, 34, 10, '#465a72')
      for (const x of [10, 15, 20, 25, 30, 35]) rect(x, 35, 2, 6, '#899ab7')
      screws(53, 51, 3)
    })
  }

  function power(backup: boolean) {
    const h = backup ? 50 : 60
    const paint = backup ? yellow : steel
    box(54, 55, 0, 6, dark)
    box(51, 52, 6, h - 10, paint)
    side(51, 52, h - 4, () => {
      rect(4, 3, 44, h - 15, '#020817')
      for (let x = 6; x < 46; x += 5) {
        rect(x, 4, 3.5, h - 18, '#294158')
        rect(x + 1, 4, 1, h - 18, '#637c94')
      }
      rect(5, 9, 41, 2, '#718599')
      rect(5, h - 22, 41, 2, '#526a85')
    })
    front(51, 52, h - 4, () => {
      rect(3, 2, 45, h - 15, ink)
      rect(4, 3, 43, h - 17, gradient(3, 2, 44, h - 16, paint.top, paint.face, paint.side))
      rect(26, 2, 1, h - 16, ink)
      poly('#231608', [15, 6], [5, 24], [25, 24])
      poly('#ffe050', [15, 9], [7.5, 22.5], [22.5, 22.5])
      poly('#151828', [15, 12], [12, 17.5], [15, 17.5], [14, 21], [18, 15.5], [15, 15.5], [17, 12])
      if (!backup) vent(7, 28, 16, 10, 3, '#57718a')
      status(10, mode === 'fault' ? light : '#41ff9b')
      vent(30, h - 31, 14, 12, 4, '#4e6079')
    })
    box(53, 54, h - 4, 4, paint)
    front(54, 55, 6, () => hazard(3, 1, 48))
    roof(53, 54, h, () => {
      if (backup) {
        vent(6, 6, 28, 42, 10, '#485363')
        rect(37, 6, 10, 42, '#5a3c1e')
      } else {
        rect(4, 4, 45, 46, '#41536b')
        for (let i = 0; i < 5; i++) rect(8, 7 + i * 9, 37, 4, '#708299')
      }
      screws(53, 54, 2)
    })
    if (backup) {
      pipe('#556571', 9, [27, -45], [27, -64], [34, -69])
      disk(34, -69, 4.5, '#a2aec1', .7)
      disk(34, -69, 3.4, '#030918', .7)
    } else {
      for (const x of [-18, 0, 18]) {
        const y = x / 2 - h
        rect(x - 4, y - 28, 8, 28, gradient(x - 4, y, x + 4, y, '#162337', '#728293', '#101928'))
        for (let i = 0; i < 5; i++) {
          disk(x, y - 2 - i*5, 8, ink, .45)
          disk(x, y - 4 - i*5, 8, gradient(x - 6, y, x + 7, y, '#657789', '#1e2e46', '#0a1528'), .45)
        }
        disk(x, y - 27, 4.5, '#6e350f', .65)
        disk(x, y - 29, 4.5, '#ffbd60', .65)
      }
    }
  }

  function solar() {
    box(46, 46, 0, 7, dark)
    box(28, 22, 7, 21, steel)
    box(36, 30, 28, 8, steel)
    // Tilt toward the front edge of the tile.
    c.save()
    c.transform(1, .5, -1, .87, 0, -77)
    rect(1.2, 1.2, 56, 56, ink)
    rect(0, 0, 56, 56, '#c8e0f4')
    rect(1, 1, 54, 54, '#466d9e')
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = 2 + i * 13.3
      const y = 2 + j * 13.3
      rect(x, y, 12, 12, gradient(x, y, x + 12, y + 12, '#2357bc', '#142458', '#0d2452'))
      for (const u of [3, 6, 9]) rect(x + u, y, .5, 12, '#4085de')
    }
    poly('#cee9ff2b', [2, 30], [26, 2], [52, 2], [5, 54], [2, 54])
    rect(0, 27, 56, 1.4, '#a1bad5')
    rect(27, 0, 1.4, 56, '#a1bad5')
    c.restore()
  }

  glow(0, 0, 74, 42, '#01030bfe')
  roof(54, 59, 0, () => {
    rect(-2, -1, 59, 65, '#0307123b')
    rect(-1, 0, 57, 61, '#03071270')
  })
  switch (kind) {
    case 'rig': rack(0); break
    case 'h100': rack(1); break
    case 'b200': rack(2); break
    case 'crac': cooler(false); break
    case 'chiller': cooler(true); break
    case 'switch': network(); break
    case 'transformer': power(false); break
    case 'backup': power(true); break
    case 'solar': solar(); break
  }
  c.restore()
}
