// Draw into pre-scaled Phaser texture canvases. Coordinates are in world pixels.
type Context = CanvasRenderingContext2D
type Fill = string | CanvasGradient
type Role = 'research' | 'tech' | 'cuda' | 'sales' | 'safety' | 'marketing'
type Point = [number, number]

function gradient(c: Context, x: number, y: number, dx: number, dy: number, ...colors: string[]) {
  const fill = c.createLinearGradient(x, y, x + dx, y + dy)
  colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color))
  return fill
}

function path(c: Context, fill: Fill, points: Point[], edge?: string, width = .6) {
  c.beginPath()
  c.moveTo(...points[0])
  for (let i = 1; i < points.length; i++) c.lineTo(...points[i])
  c.closePath()
  c.fillStyle = fill
  c.fill()
  if (edge) {
    c.lineWidth = width
    c.strokeStyle = edge
    c.stroke()
  }
}

function oval(c: Context, fill: Fill, x: number, y: number, rx: number, ry = rx, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI)
  c.fillStyle = fill
  c.fill()
}

function stroke(c: Context, fill: Fill, w: number, ...points: Point[]) {
  c.beginPath()
  c.moveTo(...points[0])
  for (let i = 1; i < points.length; i++) c.lineTo(...points[i])
  c.strokeStyle = fill
  c.lineWidth = w
  c.stroke()
}

function glow(c: Context, color: string, x: number, y: number, rx: number, ry: number) {
  const falloff = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  falloff.addColorStop(0, color)
  falloff.addColorStop(1, color.slice(0, 7) + '00')
  c.save()
  c.translate(x, y)
  c.scale(rx, ry)
  oval(c, falloff, 0, 0, 1)
  c.restore()
}

// Local isometric axes measured in projected pixels, with z in vertical pixels.
function iso(x: number, y: number, z: number): Point {
  return [x - y, (x + y) / 2 - z]
}
function block(c: Context, x: number, y: number, z: number, w: number, d: number, h: number,
               top: Fill, front: Fill, side: Fill, rim?: string) {
  const a = iso(x, y + d, z + h), b = iso(x + w, y + d, z + h), p = iso(x + w, y, z + h)
  const lower = iso(x + w, y + d, z)
  path(c, front, [a, b, lower, iso(x, y + d, z)])
  path(c, side, [b, p, iso(x + w, y, z), lower])
  path(c, top, [iso(x, y, z + h), p, b, a])
  if (rim) stroke(c, rim, .7, a, b, p)
}

// Maintenance trolley. The grip traverses the near and far hands at the same height.
function trolley(c: Context) {
  glow(c, '#000918b5', 24, 12, 22, 13)
  for (const [x, y] of [[16, -4], [30, -4], [16, 4], [30, 4]]) {
    const [u, v] = iso(x, y, 2.7)
    oval(c, '#071125', u, v, 2.3, 2.8, -.36)
    oval(c, '#54677c', u - .6, v, 1.5, 2, -.36)
    oval(c, '#172737', u - .55, v, .75, 1)
  }

  block(c, 13, -6, 3, 20, 12, 2, '#506377', '#13263f', '#0b1c34', '#a3becd')
  block(c, 14, -5.5, 5, 18, 11, 11, '#54677c',
    gradient(c, 9, -2, 17, 7, '#d27318', '#ffb830', '#e4841b'), '#a65116')
  for (let i = 0; i < 2; i++) {
    const z = 6 + i * 4.7
    stroke(c, '#713315', .8, iso(15, 5.5, z), iso(31, 5.5, z))
    stroke(c, '#232b39', 1.6, iso(19, 5.5, z + 2.4), iso(27, 5.5, z + 2.4))
    stroke(c, '#78828a', .6, iso(19, 5.5, z + 3), iso(27, 5.5, z + 3))
  }
  for (let i = 0; i < 3; i++) {
    stroke(c, '#522f22', .8, iso(32, -2, 9 + i * 1.7), iso(32, 2, 9 + i * 1.7))
  }
  block(c, 13, -6, 15, 20, 12, 2.7, '#65798e', '#27394f', '#13283f', '#c9dfea')
  block(c, 14, -5, 17.6, 18, 10, .15, '#17263a', '#162032', '#162032')
  // Diagnostic terminal, tool roll and insulated screwdriver.
  block(c, 16, -4, 17.7, 8, 6, 1.4, '#5beaff', '#8196a5', '#496c87', '#afedff')
  stroke(c, '#0178ba', 1, iso(17, 0, 19.2), iso(21, 0, 19.2))
  stroke(c, '#b4d5ea', 1.3, iso(25, -4, 18.3), iso(25, 4, 18.3))
  stroke(c, '#f96344', 2.5, iso(25, 0, 18.7), iso(25, 4, 18.7))
  stroke(c, '#f9b13b', 2.5, iso(29, -3, 18.8), iso(29, 3, 18.8))
  for (const d of [-5, 5]) {
    stroke(c, '#283846', 2.2, iso(14, d, 6), iso(14, d, 19), iso(11, d, 22))
    stroke(c, '#acbdc6', 1.1, iso(14, d, 6), iso(14, d, 19), iso(11, d, 22))
  }
  stroke(c, '#121f32', 2.5, iso(11, -5, 22), iso(11, 5, 22))
  stroke(c, '#718198', .8, iso(11, -4, 22.6), iso(11, 4, 22.6))
}

const clothes: Record<Role, string[]> = {
  research: ['#627da0', '#b8d3eb', '#f3fbff', '#ffffff', '#5047a5'],
  tech: ['#123564', '#096eaa', '#1eb5df', '#86eaff', '#ffbc26'],
  cuda: ['#392972', '#6a53bc', '#b494ff', '#e5cfff', '#53ffe8'],
  safety: ['#115572', '#1198ac', '#4cd8d3', '#c6fff4', '#ffffff'],
  marketing: ['#774076', '#cd507c', '#ff8975', '#ffdcac', '#5aeade'],
  sales: ['#273054', '#395287', '#6987b9', '#abcdfe', '#fa846f']
}
const portraits = [
  ['#ab5f3e', '#edaa71', '#ffd6a6', '#422638', '#99563c'],
  ['#7c452f', '#c07c51', '#efb578', '#171831', '#3b2f43'],
  ['#ab624b', '#f2b58a', '#ffddaa', '#693419', '#d97637'],
  ['#633326', '#985839', '#d79566', '#161327', '#493248'],
  ['#ad6240', '#e4a26b', '#ffe2bb', '#222138', '#564053'],
  ['#ab5b44', '#eb9d6b', '#ffc892', '#793c20', '#f3ba62'],
]

function helmet(c: Context) {
  // Broad dark lip, lit crown, raised ribs and a white work light.
  oval(c, '#6f3810', .9, 1.2, 11.9, 6.5, .12)
  oval(c, '#ffaf14', .9, .2, 11.9, 6.5, .12)
  oval(c, helmetLight(c), -.6, -2.5, 10.2, 8.7)
  stroke(c, '#fff39a', 1, [-9, -1], [-7.6, -5.4], [-5.1, -8.1], [-2.5, -9.5])
  stroke(c, '#d37e08', 1.4, [-4, -10], [0, -8.8], [3, -5], [4, -.8])
  stroke(c, '#fff9a5', 1.1, [-5, -10.5], [-1, -9.1], [2, -5.3], [3, -.9])
  stroke(c, '#f18a06', 1.2, [-10, .5], [-4, 3.6], [3, 4.7], [9.7, 3.8])
  stroke(c, '#ffe885', 1.1, [-9, -.5], [-4, 2.6], [3, 3.7], [9.7, 2.8])
  path(c, '#35415c', [[3.1, .3], [8.2, .3], [8.5, 4.8], [3.3, 5.1]], '#553727')
  stroke(c, '#fff6c7', 2.1, [4.6, 2.6], [7, 2.5])
}
function helmetLight(c: Context) {
  const g = c.createRadialGradient(-3, -7, .4, -2, -5, 12)
  g.addColorStop(0, '#fffba4')
  g.addColorStop(.5, '#ffcf23')
  g.addColorStop(.86, '#ff9f0c')
  g.addColorStop(1, '#db6903')
  return g
}

function head(c: Context, role: Role, index: number) {
  const [deep, skin, light, dark, hair] = portraits[index]
  const hairFill = gradient(c, -3, -9, 2, 13, hair, dark)
  const skinFill = gradient(c, -6, 5, 14, -4, deep, skin, light)
  const tied = [1, 2, 5].includes(index) && role !== 'tech'
  if (tied) {
    oval(c, hairFill, -8.1, -4.1, 5, 5.9)
    stroke(c, '#8a6bf6', 1.3, [-7.4, -6.5], [-8.4, -2.5], [-7.9, .6])
  }
  oval(c, hairFill, -.8, .2, 9.4, 9.6)
  oval(c, skinFill, 2, 3.2, 7.35, 8.3, -.24)
  // Profile eyes, a slight smile and lit nose.
  oval(c, '#522c34', 5.5, 6.7, .84, .66)
  oval(c, light, 5.7, 6.1, 1.05, .83)
  stroke(c, deep, .65, [3, 8.4], [4.6, 8.8], [6, 8.5])
  for (const x of [1.4, 7.2]) {
    stroke(c, dark, .85, [x - 1.1, 3], [x + .8, 3.2])
    oval(c, '#241a29', x, 5.2, .88, 1.3)
    oval(c, '#fff8e8', x + .2, 4.8, .34)
  }
  if (role === 'research' || role === 'safety' || (role === 'marketing' && index === 3)) {
    stroke(c, '#1c2d50', 1, [-5, 3.3], [-.5, 4.5], [8.9, 4.4])
    for (const x of [1.15, 7.2]) {
      oval(c, '#6fd1ea55', x, 5.3, 2.5, 2.1)
      c.lineWidth = .85
      c.strokeStyle = '#182c46'
      c.stroke()
      stroke(c, '#b7f9ff', .6, [x - 1, 4.7], [x + .2, 4.2])
    }
  }
  if (role === 'tech') {
    c.save()
    c.translate(0, -3.6)
    helmet(c)
    c.restore()
  } else {
    const swept = index % 2 === 0
    // Shaped hairline leaves enough contrast to read the head at low zoom.
    path(c, hairFill, [[-8.8, 3], [-9.2, -3], [-3.5, -8], [5, -6], [8.5, -1],
      [9, 1.8], [swept ? 4 : -1, -.8], [-3, 2.2], [-4.2, 6.5], [-8, 5]])
    oval(c, hairFill, 1.4, -4.3, 7.8, 4.7, .33)
    if (index === 3) {
      for (let i = 0; i < 7; i++) {
        const a = i * .45
        oval(c, hairFill, -Math.cos(a) * 8, -Math.sin(a) * 7.8, 3)
      }
    } else {
      stroke(c, hair, 1.35, [-7, -4.6], [-4.7, -6.3], [-1.2, -6.8], [1.2, -6.2])
    }
  }
  oval(c, skin, -4.7, 5.2, 2.1, 2.5, -.42)
  oval(c, deep, -4.8, 5.3, 1, 1.3, -.42)
  if (role === 'marketing' && (index === 0 || index === 2)) {
    stroke(c, '#181b35', 2, [-5.6, 3], [-6.1, -2.9], [-4.3, -7], [-1.1, -9.2], [1.8, -9.6])
    oval(c, '#1e223b', -5.8, 5.7, 3.4, 4.1, -.18)
    oval(c, '#ffe8ac', -5.9, 5.4, 2.5, 3, -.2)
    stroke(c, '#201e46', 1.1, [-6, 7.9], [-4.7, 9.6], [.3, 10.2])
    oval(c, '#1f2245', .45, 10.25, 1.8, .95)
  } else if (role === 'cuda' || role === 'tech') {
    if (role === 'cuda') stroke(c, '#181b35', 2, [-5.6, 3], [-6.1, -2.9], [-4.3, -7], [-1.1, -9.2], [1.8, -9.6])
    oval(c, '#1d273e', -5.7, 5.7, 3.3, 3.9, -.18)
    oval(c, '#536886', -6, 5.5, 2.4, 3, -.2)
    oval(c, role === 'tech' ? '#ffc626' : '#b2fff6', -6.2, 5.3, 1.4, 1.9, -.2)
  }
}

// A rear-facing trolley has its own three-quarter projection. Its wheels
// remain on the floor while the operator moves and faces away from camera.
function rearTrolley(c: Context) {
  glow(c, '#00091899', 23, -11, 21, 10)
  for (const x of [-4, 4]) for (const y of [-16, -30]) {
    const [u, v] = iso(x, y, 2.7)
    oval(c, '#071125', u, v, 2.5, 2.9, .36)
    oval(c, '#8293a2', u + .6, v, 1.3, 1.9, .36)
  }
  block(c, -6, -33, 3, 12, 20, 2, '#879bab', '#13263f', '#0b1c34')
  block(c, -5.5, -32, 5, 11, 18, 11, '#54677c', '#ad5021', '#ed921e')
  for (const z of [8, 13]) {
    stroke(c, '#713315', .8, iso(5.5, -31, z - 2), iso(5.5, -15, z - 2))
    stroke(c, '#243350', 1.8, iso(5.5, -27, z), iso(5.5, -19, z))
  }
  block(c, -6, -33, 15, 12, 20, 2.7, '#65798e', '#27394f', '#13283f', '#c9dfea')
  block(c, -5, -32, 17.6, 10, 18, .15, '#17263a', '#162032', '#162032')
  block(c, -3, -24, 17.8, 6, 8, 1.4, '#5beaff', '#8196a5', '#496c87')
  stroke(c, '#ff9f13', 2.5, iso(0, -29, 18.7), iso(4, -29, 18.7))
  for (const x of [-5, 5]) {
    stroke(c, '#283846', 2.2, iso(x, -14, 6), iso(x, -14, 19), iso(x, -11, 22))
    stroke(c, '#acbdc6', 1.1, iso(x, -14, 6), iso(x, -14, 19), iso(x, -11, 22))
  }
  stroke(c, '#121f32', 2.5, iso(-5, -11, 22), iso(5, -11, 22))
}

function workTool(c: Context, action: 'repair' | 'survey', oscillation: number) {
  c.save()
  if (action === 'survey') {
    c.rotate(.24)
    path(c, '#101f31', [[-6, -8], [6, -8], [6, 3], [-6, 3]], '#a7bbca')
    c.fillStyle = '#1d84a1'
    c.fillRect(-5, -7, 10, 8)
    stroke(c, '#b4f2ff', .9, [-3.5,-5], [3,-5])
    stroke(c, '#94fff1', .9, [-3.5,-3], [oscillation + 1,-3])
    stroke(c, '#fff', .9, [-3.5,-1], [2,-1])
  } else {
    c.rotate(oscillation * .34)
    stroke(c, '#263747', 4, [-2, 2], [5, -8])
    stroke(c, '#cfdee6', 2.5, [-2, 2], [5, -8])
    stroke(c, '#f57b38', 3.1, [-2, 2], [1, -2])
    stroke(c, '#ecf7fc', 2, [4, -11], [3, -8], [6, -6], [9, -8])
  }
  c.restore()
}

/**
 * Facing +x (down-right). Position the sprite by its feet and flip on the
 * x axis when it turns. A phase of zero also serves as a standing pose.
 */
export function drawPerson(c: Context, role: Role, variant: number, phase: number, cart: boolean,
  founderColor?: string, pose: 'survey' | 'repair' | 'walk' = 'walk', rear = false) {
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  const index = Math.abs(Math.floor(variant)) % portraits.length
  const [deep, skin, light] = portraits[index]
  const [shade, middle, bright, glint, accent] = founderColor
    ? ['#0a1329','#14294b','#3e5676','#99b5d6',founderColor]
    : role === 'marketing' && index === 5 ? ['#392968','#69327c','#985ca1','#ffd0bc','#ffd175'] : clothes[role]
  const t = phase * 2 * Math.PI, oscillation = Math.sin(t)
  const gait = pose === 'walk' ? oscillation : 0
  const bob = pose === 'walk' ? -Math.abs(gait) * 1.05 : oscillation * .55
  const tech = role === 'tech', coat = role === 'research'
  glow(c, '#030914b3', -1, 1, 18, 8)
  if (cart && rear) rearTrolley(c)
  const leg = (side: number) => {
    const swing = side * gait, lift = Math.max(0, -side * Math.cos(t)) * Math.abs(gait) * 5
    const x = 3.6 * side + swing * 5, y = -1 - side * 1.7 + swing * (rear ? -2.6 : 2.6) - lift
    const hip: Point = [side * 3.3, -18.5 - 1.5 * side + bob]
    const knee: Point = [side * 3.5 + 1.3 + swing * 2.6 + lift, y / 2 - 10 - lift * .3]
    glow(c, '#071329aa', x + 1, y + 1.2 + lift, 7, 3.8)
    stroke(c, '#0a152b', 6.7, hip, knee, [x, y - 2])
    stroke(c, tech ? '#175284' : '#29334f', 5.2, hip, knee, [x, y - 2])
    stroke(c, tech ? '#297fb2' : '#435172', 1.5, [knee[0] + 1.2, knee[1] - 1], [x + 1, y - 3])
    oval(c, '#081221', x + 1, y - .55, 4.6, 2.65, rear ? -.37 : .37)
    oval(c, '#1d2840', x + 1, y - 1.9, 4.3, 2.3, .37)
    oval(c, '#526782', x + 2.7, y - 2.2, 1.9, .7, .3)
  }
  leg(1)
  leg(-1)
  if (cart && !rear) trolley(c)
  const arm = (side: number) => {
    const swing = -side * gait
    const shoulder: Point = [5.4 * side, -31.5 - 2 * side + bob]
    const elbow: Point = [7.5 * side + (cart ? 1.6 : 2.6 * swing), -23.6 - 3.4 * side + bob]
    const active = side === 1 && pose !== 'walk'
    const hand: Point = active
      ? [pose === 'repair' ? 16 + oscillation * 1.3 : 12, (rear ? -32 : -25) + oscillation * (pose === 'repair' ? 3 : 1.3)]
      : cart ? (rear ? iso(-4.5 * side, -11, 22) : iso(11, -4.5 * side, 22))
      : [7.8 * side + 5.7 * swing + 1.7, -16.2 - side * 3 + 2.7 * swing + bob]
    if (active) {
      elbow[0] = 11.4
      elbow[1] = (rear ? -27 : -23) + oscillation
    }
    const sleeve: Point = [.25 * elbow[0] + .75 * hand[0], .25 * elbow[1] + .75 * hand[1]]
    stroke(c, shade, 6.3, shoulder, elbow, sleeve)
    stroke(c, side === 1 ? middle : gradient(c, ...shoulder, 1, 14, bright, middle), 4.9, shoulder, elbow, sleeve)
    stroke(c, side === 1 ? bright : glint, 1, [shoulder[0] + .5, shoulder[1] - 1], [elbow[0] + .6, elbow[1]])
    if (tech) stroke(c, '#fff194', 1.5, [elbow[0] - 2, elbow[1] - 2], [elbow[0] + 1.8, elbow[1] - 1.3])
    if (active) {
      c.save()
      c.translate(...hand)
      workTool(c, pose, oscillation)
      c.restore()
    }
    oval(c, tech ? '#101b30' : deep, ...hand, 2.5, 2.65)
    oval(c, tech ? '#40556c' : skin, hand[0] + .45, hand[1] - .5, 2.2, 1.95)
    oval(c, tech ? '#8196ac' : light, hand[0] + .45, hand[1] - 1.3, 1.25, .65)
  }
  arm(1)
  c.translate(0, bob)
  const torso = gradient(c, -8, -29, 16, -3, shade, middle, bright)
  oval(c, shade, 0, -18, 8.15, 4.3)
  path(c, torso, [[-8, -32], [-3, -36], [4, -36.2], [7.6, -33],
    [7.5, -25], [8.5, coat ? -16 : -19], [2, coat ? -11 : -14],
    [-8.4, coat ? -14 : -17]], shade)
  if (rear) {
    // Reflective yoke and crossed webbing, visible even at small campus scales.
    const stripe = tech ? '#fbe16e' : accent
    stroke(c, stripe, 2, [-7, -31], [2, -27], [7, -31])
    stroke(c, stripe, 1.8, [-8, -22], [2,-19], [7,-21])
    stroke(c, shade, 2.7, [-7, -19], [1,-16], [7,-18])
    if (tech) {
      path(c, '#314256', [[-6,-28], [0,-26], [0,-20], [-6,-22]], '#5b7e8c')
      stroke(c, '#233448', 1.5, [-5,-28], [-5,-32])
      oval(c, '#82fcec', -4, -25.8, .8)
    }
  } else if (tech) {
    stroke(c, '#8ceaff', 1.15, [2.6, -31], [3, -17])
    stroke(c, '#132640', 2.5, [-6, -20], [2.3, -17], [7, -19])
    path(c, '#425367', [[-3, -22], [1, -20], [1, -15], [-3, -17]])
    stroke(c, '#ffb223', 1.6, [-2.8, -21], [0, -19.8])
  } else {
    path(c, coat ? accent : '#eaffff', [[-2, -32], [6.5, -32], [3.6, -23]])
    path(c, glint, [[-2, -33], [-3, -29], [3.6, -23], [1.4, -32]])
    stroke(c, shade, .7, [3.6, -23], [3.6, coat ? -13 : -16])
    if (role === 'sales' || (role === 'marketing' && index === 5)) stroke(c, accent, 1.9, [3.4, -31], [3.6, -24])
    else {
      stroke(c, '#2a617e', .8, [-3, -32], [-.3, -24], [3.2, -31])
      path(c, '#fff', [[-2, -24], [1.8, -23], [1.8, -19], [-2, -20]], shade)
      stroke(c, '#32b7cf', 1.3, [-1.5, -23.2], [1.3, -22.5])
    }
  }
  if (founderColor) {
    // Handkerchief and lapel pin carry the founder's brand onto the floor.
    path(c, accent, [[-4,-26],[-1.7,-27.3],[-.5,-25.3],[-4,-25]])
    oval(c, '#ffee94', -3.2, -28.6, .82)
  }
  oval(c, deep, 1, -34.8, 3.2, 3.05)
  c.translate(0, -bob)
  arm(-1)
  if (role === 'marketing' && index !== 5) {
    // The phone follows the hand through the walk cycle.
    c.save()
    c.translate(-6.1 + 5.7 * gait, -13.2 + 2.7 * gait + bob)
    c.rotate(.23)
    path(c, '#151b36', [[-2.8, -5], [2.6, -6], [2.6, 2], [-2.8, 3]], '#efdeaf')
    path(c, '#65e9ff', [[-2.1, -4], [2, -5], [2, .6], [-2.1, 1.4]])
    stroke(c, '#fff', .85, [-1.5, -2], [1.3, -2.6])
    oval(c, skin, -2.35, .9, 1, 1.4)
    c.restore()
  }
  c.translate(cart ? 1.5 : .5, -46.5 + bob)
  if (rear) {
    const hair = gradient(c, -5, -7, 8, 13, portraits[index][4], portraits[index][3])
    oval(c, skin, -8.6, 6, 2, 2.5)
    oval(c, hair, -.4, 1, 9.8, 10.8)
    if (tech) {
      c.translate(0, -3.6)
      helmet(c)
      stroke(c, '#ffce50', 4, [2, 3], [9, 2])
      stroke(c, '#fff7b8', 1.3, [-8,2.5], [0,4], [7,3])
      oval(c, '#132337', -7, 7, 3.6, 4)
      oval(c, '#ffb836', -7, 7, 2.6, 2.7)
    } else {
      stroke(c, '#8c7061', .85, [-7, -4], [-5, -6], [0, -7])
    }
  } else head(c, role, index)
  c.restore()
}

function display(c: Context, x: number, y: number, variant: number) {
  const w = 35, h = 23
  block(c, x - 7, y - 3, 30, 14, 7, 1, '#8299b7', '#526783', '#334766', '#b3d6ed')
  block(c, x - 2.4, y - 2, 31, 4.8, 3, 13, '#a4bfda', '#6483a6', '#334766')
  block(c, x - w/2, y - 1, 36, w, 2, h, '#d9f4ff', '#0d1f37', '#345574', '#7d9dbc')
  c.save()
  c.translate(...iso(x - w/2, y + 1, 36 + h))
  c.transform(1, .5, 0, 1, 0, 0)
  c.fillStyle = gradient(c, 0, 0, w, h, '#1661ba', '#102e68', '#165192')
  c.fillRect(1.1, 1.2, w-2.2, h-3.3)
  c.fillStyle = '#225eaa'
  c.fillRect(1.3, 1.3, w - 2.6, 3)
  c.fillStyle = '#95f6ff'
  c.fillRect(2.5, 2.3, 7, 1)
  for (let i = 0; i < 3; i++) oval(c, '#71f1ff', 28 + i * 2, 2.8, .57)
  for (let i = 0; i < 5; i++) {
    c.fillStyle = i === 2 ? '#5be6ff' : '#3b88d2'
    c.fillRect(2.6, 5.7 + i * 3, 4, 1.35)
  }
  if (variant % 2 === 0) {
    for (let i = 0; i < 3; i++) stroke(c, '#7fd4ff61', .6, [8, 7 + i*4], [32, 7 + i*4])
    path(c, gradient(c, 0, 6, 0, 13, '#19fff891', '#2789fd00'),
      [[8, 16], [11, 14], [16, 15], [20, 10], [23, 11], [26, 8], [29, 9], [32, 6], [32, 20], [8, 20]])
    stroke(c, '#53fff0', 1.2, [8, 16], [11, 14], [16, 15], [20, 10], [23, 11], [26, 8], [29, 9], [32, 6])
    stroke(c, '#b99eff', .9, [8, 18], [13, 16], [17, 17], [21, 14], [24, 15], [27, 12], [31, 13])
  } else {
    for (let i = 0; i < 6; i++) {
      c.fillStyle = ['#69eaff', '#8bafff', '#74f9cb'][i % 3]
      c.fillRect(8 + (i % 3), 5.9 + i * 2.3, 6 + i % 4, 1.15)
      c.fillStyle = '#c3e8ff'
      c.fillRect(20.5, 5.9 + i * 2.3, 4 + (i * 3) % 8, 1.15)
    }
  }
  path(c, '#c2f7ff15', [[1, 1], [22, 1], [11, 20.9], [1, 20.9]])
  oval(c, '#8efffb', 32, h - .9, .55)
  c.restore()
  glow(c, '#00baff38', ...iso(x, y + 4, 45), 30, 28)
}

/** Research workstation. The long edge runs along +x, with screens facing +y. */
export function drawDesk(c: Context, variant: number) {
  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  glow(c, '#061126a8', 0, 3, 84, 43)
  for (const x of [-40, 35]) {
    glow(c, '#030f21bd', x, x / 2, 37, 17)
    block(c, x - 2, -17, 0, 5, 34, 2, '#567693', '#324865', '#213a56', '#8499b6')
    block(c, x - 1, -12, 2, 4, 24, 25, '#b0cbe0', '#91abc5',
      gradient(c, x - 12, 0, 22, -11, '#5a7293', '#344767'), '#d6e9f5')
    stroke(c, '#4f6076', .9, iso(x + 3, 8, 12), iso(x + 3, -8, 12))
  }
  // Modesty rail and cooling cables.
  block(c, -37, -16, 12, 75, 3, 15, '#445574', '#293e5d', '#1c314d')
  c.beginPath()
  c.moveTo(...iso(-30, -10, 25))
  c.bezierCurveTo(-14, -9, 9, 5, ...iso(26, -6, 23))
  c.strokeStyle = '#14283e'
  c.lineWidth = 1.7
  c.stroke()
  // Under-desk compute tower and its lit intake.
  block(c, 15, -11, 1, 16, 28, 23, '#4f6586', '#17293e', '#102339', '#7e9fbf')
  stroke(c, '#44d9ff', 1.2, iso(16.8, 17, 3), iso(16.8, 17, 22))
  for (let i = 0; i < 5; i++) stroke(c, '#3e576c', 1, iso(20, 17, 3 + i*1.8), iso(29, 17, 3 + i*1.8))
  oval(c, '#48ffe4', ...iso(28, 17, 16), 1)
  // Two-tier slab with light reflected from monitors.
  block(c, -45, -21, 24, 90, 42, 3, '#546785', '#344663', '#223352', '#83b3dc')
  block(c, -46, -22, 26.5, 92, 44, 3.5,
    gradient(c, 5, -55, -12, 55, '#99c8e9', '#c5e7f7', '#ebf3ff'),
    '#97b7d1', '#6788a6', '#f6fdff')
  for (const x of [-20, 20]) {
    glow(c, '#46d8ff78', ...iso(x, -2, 30), 32, 16)
    display(c, x, -12, variant + Number(x > 0))
  }
  // Input devices on the projected surface.
  block(c, -17, 6, 30, 34, 12, .6, '#55718c', '#a6b2c6', '#9daaba')
  block(c, -16, 7, 30.5, 24, 10, .7, '#1a324d', '#334457', '#20344d')
  for (let row = 0; row < 4; row++) {
    const y = 8.5 + row * 2.25
    for (let i = 0; i < 8; i++) {
      const x = -14.5 + i * 2.8
      stroke(c, i === 7 ? '#47d4fb' : '#95b7d3', 1.1, iso(x, y, 31.4), iso(x + 1.3, y, 31.4))
    }
  }
  oval(c, '#213750', ...iso(13, 11, 31), 3.8, 2.1, -.45)
  oval(c, '#d9ecf4', ...iso(13, 11, 32.3), 3.4, 1.9, -.45)
  stroke(c, '#829ab0', .75, iso(13, 8, 32.5), iso(13, 10, 32.5))
  // Notebook, pen and coffee make each lab station feel occupied.
  block(c, -38, 3, 30, 13, 15, 1, '#ffffff', '#b0c4d5', '#5b82a7')
  for (let i = 0; i < 4; i++) {
    stroke(c, '#8ca6be', .65, iso(-36, 6 + i*2.5, 31.2), iso(-28, 6 + i*2.5, 31.2))
  }
  stroke(c, '#343f6b', 1.8, iso(-24, 4, 31), iso(-23, 15, 31))
  const [mx, my] = iso(33, 10, 30)
  oval(c, '#6999ad', mx, my, 5.5, 2.6)
  const color = variant % 2 === 0 ? '#31bfcb' : '#ffa34e'
  oval(c, color, mx - 4, my - 4, 2.7, 2.8)
  oval(c, '#cde6f3', mx - 4, my - 4, 1.55, 1.7)
  stroke(c, gradient(c, mx - 3.2, my, 6.4, 0, '#335979', color, '#f1ffff'), 6.6, [mx, my - 2.4], [mx, my - 7])
  oval(c, '#e5f5fa', mx, my - 7.8, 3.3, 1.7)
  oval(c, '#593321', mx, my - 7.6, 2.65, 1.15)
  c.restore()
}


/** Draw a transparent 96 × 96 CEO bust, using the same palette and head as the in-game sprite. */
export function drawPortrait(c: Context, avatar: number, brand: string) {
  c.save()
  c.beginPath()
  c.rect(0, 0, 96, 96)
  c.clip()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.translate(48, 39)
  c.scale(3.25, 3.25)
  const index = Math.abs(Math.trunc(avatar)) % portraits.length
  const [deep, skin] = portraits[index]
  const lapel = gradient(c, -12, 9, 25, 3, '#172a4a', '#304e7c', '#14213b')
  path(c, lapel, [[-12,22],[-11,16],[-9,13],[-3,10],[4,10],[9,13],[10,16],[11,22]], '#0c1328')
  path(c, '#c5ddeb', [[-2,11],[6,11],[4,20]])
  path(c, brand, [[2,12],[5,12],[4,13],[5,20],[2,20],[3,13]])
  path(c, '#436284', [[-4,11],[-7,14],[-4,14],[-5,15],[3,20]])
  path(c, '#223353', [[6,11],[8,14],[7,14],[7.5,15],[4,20]])
  path(c, '#effbff', [[-2,10],[3,12],[2,14]])
  path(c, '#fcffff', [[6,10],[4,12],[5,14]])
  oval(c, skin, 1.6, 9.3, 3, 2.5)
  oval(c, deep, 1.6, 8.7, 3, 2.7)
  oval(c, '#fae293', -3, 13.3, .6)
  path(c, brand, [[-8,16],[-6.5,14.8],[-5,16]])
  c.translate(0, -1)
  head(c, 'sales', index)
  c.restore()
}
