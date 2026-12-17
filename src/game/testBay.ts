import type { Plan } from './plans'
import { iso, tools } from './site'

type Pen = CanvasRenderingContext2D

/** Static details are drawn once into the room texture, including on Canvas. */
export function testBays(c: Pen, p: Plan) {
  const {area, grad, line, rect, oval, box} = tools(c)
  const small = p.level === 0
  const width = small ? .48 : .56
  // Never bridge the aisle separating banks or reorder the playable slots.
  const rows: {a:number,b:number,y:number}[]=[]
  for (const [x,y] of [...p.slots].sort(([u,v],[i,j])=>v-j||u-i)) {
    const row=rows.at(-1)
    if(row && row.y===y && x-row.b<.68)row.b=x+.51
    else rows.push({a:x-.51,b:x+.51,y})
  }
  for(const {a,b,y} of rows) {
    // Perforated access floor with a recessed cable trough along each bank.
    area('#121c2db0',iso(a-.08,y-width),iso(b+.09,y-width),iso(b+.09,y+width+.1),iso(a-.08,y+width+.1))
    box(a,y-width,-3,b-a,width*2,4,'#536575','#1c2e42','#192339')
    if(!small) {
      const at=(n:number,d:number)=>iso(n,y+width+d)
      area('#162d3e',at(a,0),at(b,0),at(b,.17),at(a,.17))
      for(let n=a+.04;n<b;n+=.067)
        line('#7792a4',1.4,at(n,.025),at(n,.13))
      line('#bdd4da',1.4,at(a,.16),at(b,.16))
      for(const side of [-1,1]) {
        const dye=side<0?'#da9240':'#56d9e6'
        line('#112439',5,iso(a,y+side*.52),iso(b,y+side*.52))
        line(dye,2,iso(a,y+side*.52),iso(b,y+side*.52))
      }
    }
  }
  for(const [i,[x,y]] of p.slots.entries()) {
    c.save()
    c.transform(1,.5,-1,.5,...iso(x,y,1))
    rect(-27,-27,54,54,'#18232f')
    rect(-26,-26,52,52,grad(-19,-26,12,26,'#8697a1','#657782','#455869'))
    rect(-23,-23,46,46,grad(-18,16,16,-20,'#344c61','#364655','#243644'))
    for(const d of [-1,1]) {
      for(let j=-17;j<=17;j+=4)
        rect(d<0?-20:13,j,7,1.7,'#172a36')
      for(const k of [-1,1]) {
        line('#e1edf0',1.8,[d*12,k*24],[d*24,k*24],[d*24,k*12])
        oval(d*21,k*21,1,1,'#96bbc9')
      }
    }
    rect(-10,-11,20,21,'#1f2d3a')
    c.fillStyle='#ccdee6'
    c.font='bold 14px monospace'
    c.fillText(String(i+1).padStart(2,'0'),-8.5,4)
    for(let n=0;n<3;n++)rect(-8+n*6,16,4,2,n?'#445c6b':'#6cc8dc')
    c.restore()
  }
}

/** Front edge of the foundation, readable even with all the slots occupied. */
export function labPlate(c:Pen, p:Plan) {
  const {rect,grad,oval}=tools(c)
  const span = p.w*56, w=Math.min(210,span*.65)
  c.save()
  c.transform(1,.5,0,1,...iso((span-w)/112,p.h+.18,0))
  rect(-1,-1,w+2,36,'#0b1723')
  rect(0,0,w,32,grad(0,0,0,32,'#74868e','#405565','#132835'))
  rect(2,2,w-4,28,'#162937')
  rect(3,2,w-6,2,'#c5d6dc')
  for(const [x,y] of [[7,7],[7,26],[w-7,7],[w-7,26]])oval(x,y,1.6,1.6,'#97a4ae')
  for(const y of [7,14,21]){
    rect(17,y,20,5,'#ff9e57')
    rect(20,y+1,4,3,'#2b2f3c')
  }
  c.fillStyle='#f5f7f6'
  c.font='900 23px sans-serif'
  c.fillText('GPU LAB',46,25,w-85)
  for(let i=0;i<3;i++)rect(w-37+i*7,8,4,17,'#d07c3b')
  c.restore()
}

/** Rotor for a projected roof or a fan seen on a skew wall. */
export function extractor(c:Pen, angle:number) {
  const {oval,grad,line}=tools(c)
  oval(0,0,20,20,'#101e28')
  c.save()
  c.rotate(angle)
  for(let i=0;i<6;i++) {
    c.rotate(Math.PI/3)
    c.beginPath()
    c.moveTo(-2,-2)
    c.quadraticCurveTo(-9,-13,-3,-18)
    c.quadraticCurveTo(3,-20,9,-15)
    c.quadraticCurveTo(3,-15,2,-2)
    c.fillStyle=grad(-4,-11,8,-14,'#354b5a','#98b1be','#d9e3e8')
    c.fill()
  }
  c.restore()
  for(const r of [9,14,19]) {
    c.beginPath()
    c.arc(0,0,r,0,Math.PI*2)
    c.strokeStyle='#111e2b9e'
    c.lineWidth=1.1
    c.stroke()
  }
  for(const dir of [-1,1]) line('#203446',1.7,[-14,dir*14],[14,-dir*14])
  oval(0,0,5,5,'#243645')
  oval(0,0,3.4,3.4,'#d5e0df')
  oval(0,0,2.2,2.2,'#435669')
}

export function ventPanel(c:Pen) {
  const {rect, grad, line, light, oval}=tools(c)
  rect(100,-111,57,83,'#192938')
  rect(102,-109,53,78,grad(102,-109,154,-47,'#ccd4d6','#7d93a1','#95adb7'))
  rect(104,-107,49,50,'#34485a')
  for(const x of [107,150])for(const y of [-104,-60])oval(x,y,1.3,1.3,'#d2e4ed')
  c.save()
  c.translate(128,-82)
  extractor(c,0)
  c.restore()
  rect(105,-54,47,20,'#1d3043')
  for(let n=0;n<6;n++)line('#728f9f',1.3,[108,-51+n*2.7],[134,-51+n*2.7])
  light(141,-51,8,2.6,'#54eaca')
  light(141,-45,8,2.6,'#e39a40')
}

export function diagnostics(c:Pen) {
  const {box, line, area, oval, grad, rect, halo}=tools(c)
  const steel=['#a3b6bb','#506776','#304055'] as const
  const slate=['#4a687d','#28394d','#1b2739'] as const
  // Match the original 2.32 × .8 prop footprint, leaving all aisles unchanged.
  for(const x of [-1.09,.53]) {
    box(x,-.31,0,.53,.67,29,...steel)
    for(let i=0;i<3;i++) {
      box(x+.02,.36,3+i*8,.49,.02,7,...slate)
      line('#adc9cb',1.7,iso(x+.17,.39,8+i*8),iso(x+.36,.39,8+i*8))
    }
  }
  box(-1.16,-.4,28,2.32,.8,4,...slate)
  line('#ffae60',2,iso(-1.15,.4,30),iso(1.15,.4,30))
  box(-1.1,-.36,32,2.2,.04,38,...steel)
  c.save()
  c.transform(1,.5,0,1,...iso(-1.1,-.31,70))
  rect(1,1,121,36,grad(4,2,116,29,'#162838','#2a4352','#19354b'))
  for(let i=0;i<3;i++) {
    const x=5+i*39
    rect(x,4,35,27,'#081921')
    rect(x+2,6,16,1.8,'#5cc9ef')
    for(let j=0;j<4;j++)rect(x+1,10+j*5,33,.9,'#396271')
    for(let j=0;j<13;j++){
      const v=3+Math.sin(j*.69+i)*3+(j*17%7)
      rect(x+2+j*2.4,27-v,1.65,v,i===0?'#6febe4':i===1?'#ffad66':'#9ebcde')
    }
  }
  c.restore()
  // Diagnostics board, test leads, driver kit.
  box(-.91,-.08,32,1.06,.38,2,'#3e9689','#21434e','#213f4a')
  for(let i=0;i<4;i++)box(-.84+.19*i,-.02,34,.14,.22,4,...slate)
  for(const u of [-.9,-.85,-.8,-.75,-.7,-.65])line('#f0c790',1.8,iso(u,.27,34),iso(u,.32,34))
  box(.47,-.06,32,.48,.34,12,...steel)
  area('#0d293d',iso(.5,.29,42),iso(.9,.29,42),iso(.9,.29,36),iso(.5,.29,36))
  line('#5ad9ec',1.4,iso(.55,.29,38),iso(.68,.29,41),iso(.83,.29,39))
  for(const [i,hue] of ['#d98b41','#549ec3'].entries()){
    const lead=(x:number,z:number)=>iso(x,.27-i*.07,z)
    line(hue,2,lead(.49,36),lead(.39,34),lead(.29,34),lead(.16,36),lead(.08,36))
  }
  halo(...iso(-.35,0,49),42,'#55dffc42')
}

// Fan centres are the equipment.ts roof points projected onto the isometric
// plane. A single strip of eight frames covers one blade pitch.
export const rotors = {
  rig: [[4.5,-97.25,13.5]],
  h100: [[-5,-104,9],[18,-92.5,9]],
  crac: [[0,-67,21]],
  chiller: [[.5,-87.25,12],[-.5,-64.75,12]],
} as const

export const rotorFrames=8
export const rotorSize=48
export type Face = 'roof'|'wall'|'pedestal'

export function drawRotors(c:Pen,face:Face) {
  for(let n=0;n<rotorFrames;n++) {
    c.save()
    c.translate((n+.5)*rotorSize,rotorSize*.5)
    if(face==='wall')c.transform(1,-.5,0,1,0,0)
    if(face==='pedestal')c.transform(1,.5,0,1,0,0)
    extractor(c,n*(Math.PI/3)/rotorFrames)
    c.restore()
  }
}
