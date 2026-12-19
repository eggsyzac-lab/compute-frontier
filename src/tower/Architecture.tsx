import {useEffect,useRef,useMemo,useState, memo, type ReactNode} from 'react'
import type {GameState} from '../sim/types'
import {newBrand,type Brand} from '../brand'
import {Seal,ink} from '../brand/Mark'
import {readGraphics} from '../graphics'
import {type Tower,floors} from './index'
import {furnish,path,size,type Fixture} from './route'

const map=(n:number,fn:(i:number)=>ReactNode)=>Array.from({length:n},(_,i)=><g key={i}>{fn(i)}</g>)
const left='matrix(1 .47 0 1 ',right='matrix(1 -.47 0 1 '
const wall=(x:number,y:number,flip=false)=>(flip?right:left)+x+' '+y+')'
const xy=(x:number,y:number)=>[310+(x-y)*30,113+(x+y)*14.1]
const at=(x:number,y:number)=>'translate('+xy(x,y).join(' ')+')'
const move=(i:number)=>at(i%size+.5,Math.floor(i/size)+.5)

// Extrude a rhombus on the axonometric ground plane.
function block(w:number,d:number,h:number,roof:string,light:string,dark:string,z=0){
  const a=w*.47,b=d*.47
  return <g transform={'translate(0 '+(-z)+')'}>
    <path d={`M${-d} ${b}l${w} ${a}v${-h}l${-w} ${-a}Z`} fill={light}/>
    <path d={`M${w} ${a}l${-d} ${b}v${-h}l${d} ${-b}Z`} fill={dark}/>
    <path d={`M0 ${-h}l${w} ${a}-${d} ${b}-${w} ${-a}Z`} stroke="#ffffff26" strokeWidth=".65" fill={roof}/>
  </g>
}
const glass='#254859'
function badge(d:Brand,size:number){
  return d.logo?<image href={d.logo} width={size} height={size}/>:<Seal d={d} size={size}/>
}
function Sky({sunset}:{sunset:boolean}){
 return <>
  <defs>
    <linearGradient id="hqSky" x2="0" y2="1">
      <stop stopColor={sunset?'#132644':'#92c9db'}/><stop offset=".4" stopColor={sunset?'#c88063':'#f7e5c7'}/><stop offset="1" stopColor="#427b85"/>
    </linearGradient>
    <linearGradient id="hqGlass" x2=".75" y2="1">
      <stop stopColor="#3c738c"/><stop offset=".55" stopColor="#92c1c7"/><stop offset="1" stopColor="#25556d"/>
    </linearGradient>
    <pattern id="hqWindows" width="11" height="10" patternUnits="userSpaceOnUse">
      <rect width="6" height="6" fill={sunset?'#ffbf63':'#1e4a59'} opacity=".5"/>
    </pattern>
  </defs>
  <rect x="-420" y="-340" width="1440" height="1000" fill="url(#hqSky)"/>
  <circle cx="493" cy="78" r="36" fill="#fffae3" opacity=".78"/>
  <path d="M-200 183L-24 114L39 142L98 98L118 102L179 65L302 156L385 88L478 156L537 117L560 126L640 89L781 128V260H-200" fill="#486e86" opacity=".34"/>
  <path d="M-180 210L44 115L139 167L250 117L398 140L446 167L597 115L817 174V250H-180" fill="#285a6c" opacity=".39"/>
  {map(27,i=>{
    const x=i*34-138,h=43+i*37%111,w=26+i*47%23
    return <g transform={'translate('+x+' '+(240-h)+')'} fill={i%2?'#294e60':'#3b6a79'} opacity={.54+(i%5)*.08}>
      <path d={`M0 0h${w}v${h}H0ZM5 0v-7h12v7`}/>
      <rect x="3" y="4" width={w-4} height={h-4} fill="url(#hqWindows)"/>
      <rect width="5" height={h} fill="#09243d" opacity=".55"/>
      {i%3===0&&<path stroke="#344e59" d="M10 -5v-18"/>}
    </g>
  })}
  <rect x="-500" y="232" width="1600" height="510" fill="#31606c"/>
  {map(36,i=><path stroke="#bfe8d7" opacity=".3" d={`M${(i*157)%940-170} ${235+(i*47)%180}h${i%6*22+56}`}/>)}
  <path d="M-260 398L235 186L873 394V685H-260" fill="#263e47"/>
  <path d="M-230 391L235 193L880 411" fill="none" stroke="#c4bca6" strokeDasharray="19 19" strokeWidth="2"/>
 </>
}

function Tree({x,y,r=1}:{x:number;y:number;r?:number}){
 return <g transform={`translate(${x} ${y}) scale(${r})`}>
  <ellipse rx="19" ry="7" fill="#183c44" opacity=".46"/>
  <path d="M0 0v-25" stroke="#594531" strokeWidth="4"/>
  <path d="M-12 -14L-18 -26L-9 -45L3 -51L15 -31L15 -21L2 -11Z" fill="#295e50"/>
  <path d="M-17 -26L-9 -45L3 -51L6 -30L-5 -17Z" fill="#659f69"/>
  <path d="M-6 -33L-9 -44L3 -51L8 -37Z" fill="#99c276"/>
 </g>
}
function Exterior({d,t,focus,onVisit}:{d:Brand;t:Tower;focus:number;onVisit:(floor:number)=>void}){
  const k=t.rooms.length, cap=222-k*21
  const stone=t.style===1
  const inset=(i:number)=>t.style===2?Math.floor(i/3)*10:0
  const frame=stone?'#fff0ca':t.style===2?'#f1d4af':'#9fc3c9'
  const pad=inset(k-1)
  return <>
    <path d="M-98 309L313 159L721 310L312 483Z" fill="#67816b" stroke="#e4dcc7" strokeWidth="8"/>
    <path d="M28 312L310 187L594 312L311 441Z" fill="#bcbbb1"/>
    <path d="M28 312L310 187L594 312L311 441Z" fill="none" stroke="#fff9e6" strokeWidth="3"/>
    {map(7,i=><Tree x={47+i*23} y={303-i*9} r={.7+i%3*.12}/>)}
    {map(5,i=><Tree x={568-i*28} y={298-i*10} r={.89}/>)}
    <g transform="translate(310 222)">{block(181,181,8,'#e7e0c9','#a99c8f','#887e72')}</g>
    {map(k,i=>{
      const offset=inset(i),w=152-offset,h=222-i*21+offset*.47
      const top=h+w*.47-21
      return <g onClick={()=>onVisit(i)} style={{cursor:'pointer'}} className="tw44-facade" role="button" aria-label={'Visit '+floors[i][0]}>
        {i%3===0&&<g transform={`translate(310 ${h})`}>{block(w+4,w+4,3,'#ddd8cc','#dce2d9','#505561')}</g>}
        {[false,true].map(r=><g key={String(r)} transform={wall(r?310:310-w,r?top+w*.47:top,r)}>
          <rect width={w} height="21" fill={r?'#254760':'url(#hqGlass)'}/>
          {map(10,n=><>
            <rect x={n*w/10} y="2" width={stone?4:1.4} height="18" fill={n===0?d.primary:frame}/>
            {(i*7+n*3+(r?2:0))%8<2&&<rect x={n*w/10+3} y="4" width={w/10-4} height="11" fill="#ffe4a7" opacity=".71"/>}
          </>)}
          <path d={`M0 4h${w}M0 16h${w}`} stroke="#093649" opacity=".55" strokeWidth="1.4"/>
          <rect width={w} height={stone?5:2.6} fill={i===focus?d.accent:frame}/>
          <rect width={w} height="21" className="tw44-pane" fill={d.primary} opacity={i===focus?.31:.05}/>
          <path d="M0 0h4v21H0" fill={d.primary}/>
          {!r&&i===0&&<><rect x="42" y="2" width="50" height="19" fill="#143347"/><path d="M46 3v18M59 3v18M74 3v18M89 3v18" stroke="#ebdbbd" strokeWidth="2"/></>}
          {r&&<text x={w-16} y="15" fontSize="10" fontWeight="800" fill="white">{i||'G'}</text>}
        </g>)}
      </g>
    })}
    <g transform={`translate(310 ${cap+pad*.47})`}>
      {block(155-pad,155-pad,5,'#d6e2da','#faf4df','#7d8c91')}
      <g transform="translate(-3 16)">{block(38,42,15,'#607484','#486779','#2a435c')}
        <path d="M0 -6v-19" stroke="#354858" strokeWidth="3"/><circle cy="-25" r="2.8" fill="#fa7154"/>
      </g>
      <g transform="translate(11 73) scale(.75 .35)"><ellipse rx="48" ry="48" fill="#324555" stroke="#ffe09d" strokeWidth="3"/>
        <path d="M-14 -20v40M14 -20v40M-14 0h28" stroke="#ffce70" strokeWidth="10"/></g>
      {map(4,j=><g transform={`translate(${52+j*13} ${36+j*6.11})`}>{block(12,18,10,'#8f9c9e','#404f57','#243945')}
        <ellipse cx="-3" cy="-3" rx="8" ry="3.5" fill="#243945" stroke="#e7eae6"/></g>)}
      <g transform={wall(-125+pad,32-pad*.47)}>
        <rect width="106" height="29" rx="1" fill={d.secondary} stroke="#404f58" strokeWidth="2"/>
        <g transform="translate(2 2)">{badge(d,25)}</g>
        <text x="32" y="21" fontSize="17" fontWeight="900" fill={ink(d.secondary)} letterSpacing="1">{d.symbol.slice(0,6)}</text>
      </g>
    </g>
    <g transform="translate(205 317)">{block(64,31,16,d.primary,'#587b81',d.secondary)}</g>
    {map(4,i=><Tree x={114+i*32} y={336+i*15} r={.8}/>)}
    {map(5,i=><Tree x={412+i*33} y={382-i*15} r={.65+i%2*.17}/>)}
    <g className="tw44-car" transform="translate(91 384)">
      {block(37,18,10,d.primary,'#293e4f','#122235')}
      <g transform="translate(6 -4)">{block(21,16,10,d.primary,glass,'#1b364b')}</g>
      <circle cx="-11" cy="11" r="5" fill="#112434"/><circle cx="11" cy="22" r="5" fill="#112434"/>
    </g>
  </>
}

const floorColors=['#e4dbbf','#dec59d','#e3e5e8']
const woods=['#d4a063','#885440','#f8e5cc']
function Person({i,d,ceo=false}:{i:number;d:Brand;ceo?:boolean}){
  const tone=['#efb383','#98573f','#d6926b','#865544'][i%4],shirt=ceo?d.primary:i%3===1?d.secondary:'#295575'
  return <>
    <ellipse cy="0" rx="12" ry="4" fill="#19313c" opacity=".4"/>
    <path d="M-5 -14L-5 -2M4 -14L5 0" stroke="#28394c" strokeWidth="6" strokeLinecap="round"/>
    <path d="M-7 -17L-10 -12M8 -17L11 -10" stroke={tone} strokeWidth="5" strokeLinecap="round"/>
    <path d="M-7 -27Q0 -32 8 -25L10 -17L7 -18L7 -10L-7 -12L-7 -19L-10 -18Z" fill={shirt} stroke="#314352" strokeWidth=".85"/>
    <path d="M-5 -27L0 -15L4 -27" fill={d.uniform==='Polo'?'#ffffff73':'#eef4ec'}/>
    <path d={d.uniform==='Polo'?'M5 -19h2':'M-2 -24l2 8'} stroke={d.accent} strokeWidth="2"/>
    {d.uniform==='Suit'&&<path d="M-6 -26L0 -17L6 -26M0 -17v6" stroke="#182835" strokeWidth="1.6" fill="none"/>}
    <rect x="-7" y="-40" rx="5" width="15" height="16" fill={tone}/>
    <path d={i%2?'M-7 -24L-9 -38L-6 -43L2 -44L9 -40L9 -36L2 -37L-4 -33L-4 -24Z':'M-7 -31L-8 -39L-1 -43L7 -41L9 -36L3 -36L-4 -35Z'} fill={i%3===2?'#734530':'#31303a'}/>
    <circle cx="1" cy="-31" r="1.1"/><circle cx="6" cy="-32" r="1.1"/>
    {ceo&&<><rect x="-25" y="-69" width="50" height="20" rx="5" fill={d.primary} stroke={ink(d.primary)}/>
      <text x="0" y="-54" fontWeight="900" fill={ink(d.primary)} textAnchor="middle" fontSize="14">CEO</text></>}
  </>
}
function FixtureArt({item,d,finish,idx}:{item:Fixture;d:Brand;finish:number;idx:number}){
 const {x,y,width,depth,kind}=item,w=width*27,z=depth*24
 const color=woods[finish]
 return <g transform={at(x+.07,y+.09)}>
   <path d={`M0 0l${w+7} ${(w+7)*.47}-${z} ${z*.47}-${w+7} ${-(w+7)*.47}Z`} fill="#0c2e4c" opacity=".26"/>
   {kind==='plant'?<g transform="translate(0 11)">
     {block(12,12,15,'#4d6958',color,'#63462e')}
     {map(7,i=><path d={`M0 -8Q${(i-3)*9} -28 ${(i-3)*6} ${-32-i%3*8}Q${(i-3)*1.8} -32 0 -8`} fill={['#167658','#499548','#70ae55'][i%3]}/>)}
   </g>:kind==='lamp'?<g transform="translate(0 12)">
     <ellipse rx="8" ry="4" fill="#494151"/><path d="M0 0v-42" stroke="#6c4533" strokeWidth="4"/>
     <path d="M-11 -36h22l-5 -12h-12Z" fill="#fff7cb"/><ellipse cy="-36" rx="11" ry="3" fill="#ffe893"/>
   </g>:kind==='guard'?<g transform="translate(0 12)"><Person i={idx} d={d}/><path d="M-11 -39l9 -6l11 4v4h-20Z" fill="#193c53"/></g>:
   kind==='sofa'?<>
     {block(w,z,13,d.primary,glass,'#23364b')}
     {block(w,5,27,d.accent,d.secondary,glass)}
     {block(5,z,21,color,d.secondary,glass)}
     <g transform={`translate(${w-5} ${(w-5)*.47})`}>{block(5,z,21,color,d.secondary,glass)}</g>
   </>:kind==='server'||kind==='shelf'?<>
     {block(w,z,48,kind==='server'?glass:color,'#544a48','#322f37')}
     <g transform={wall(-z,z*.47-47)}>
       {map(6,j=><g transform={`translate(3 ${j*7+2})`}><rect width="21" height="6" fill="#112c3a"/>
         {kind==='server'?<>
           <path stroke="#56879d" d="M2 2h12m-12 2h11"/>
           <circle className="tw44-led" fill="#8cfed9" cx="18" cy="3" r="1.5"/>
         </>:map(6,v=><rect x={v*3.4} y={(v+j)%2} width="3" height="5" fill={['#6da39d','#f6e4b9','#953f26',d.primary][(j+v*3)%4]}/>)}
       </g>)}
     </g>
   </>:kind==='camera'?<g transform="translate(5 12)">
     <path d="M-12 6L-3 -33L13 2M6 6L-3 -33" stroke="#263849" strokeWidth="3" fill="none"/>
     <g transform="translate(0 -31)">{block(14,15,15,'#68849b',glass,'#122a41')}
       <circle cx="9" cy="0" r="6" fill="#0f2637" stroke="#b7ced6"/><circle cx="10" cy="-1" r="2" fill="#9ad4eb"/></g>
   </g>:kind==='pod'?<g transform="translate(-5 10)">
     {block(18,18,10,'#84a6b6','#225367','#1d424f')}
     <g transform="translate(0 -30)"><path d="M0 -18L17 0L0 19L-17 0Z" fill={d.primary} stroke="#fff"/><path d="M0 -18L0 19L-17 0Z" fill="#043142" opacity=".45"/></g>
   </g>:<>
     {block(w-2,z-2,17,'#364953','#394d54','#203444')}
     {block(w,z,4,color,'#705449','#573e32',16)}
     {kind==='desk'&&<g transform="translate(-22 19)">
       <path d="M0 0l9 4 9 -4M9 -1v-12" fill="none" stroke="#262f3a" strokeWidth="2.5"/>
       <g transform="translate(7 -11)">{block(13,13,3,glass,'#344655','#1b3244')}</g>
       <path d="M-8 -5v-15q0 -4 5 -2l12 5v16Z" fill="#314c58" stroke="#12343f"/>
       <path d="M-5 -15l10 4" stroke={d.primary} strokeWidth="2"/>
     </g>}
     {kind==='table'?<>
       {map(width,i=><g transform={`translate(${i*24+7} ${i*11.28})`}>{block(13,8,1,'#daedf5','#f7ede6','#34545d',16)}</g>)}
       <g transform={wall(-z,z*.47-16)}><rect x="4" width={w-9} height="4" fill={d.accent}/></g>
     </>:kind==='bench'?<>
       <g transform="translate(9 5)">{block(23,15,3,'#165645','#144048','#194297',22)}
       {block(12,11,4,'#dcbb70','#253c52','#112337',26)}</g>
       <path d="M20 -10L14 -30L23 -43L35 -29" stroke="#d98539" strokeWidth="6" fill="none"/>
       <circle cx="23" cy="-43" r="4" fill="#29435a"/>
     </>:<>
       <g transform={wall(0,-42)}><rect rx="2" width="33" height="20" fill="#183342" stroke="#34414a" strokeWidth="2"/>
         {map(4,j=><path d={`M4 ${j*4+4}h${j%2===1?17:24}`} stroke={j===0?d.primary:'#5f9cba'} strokeWidth="1.5"/>)}
         <rect x="15" y="19" width="4" height="6" fill="#213e50"/>
       </g>
       <g transform="translate(-9 -12)">{block(22,7,2,'#53657a',glass,'#1b2c40',11)}</g>
     </>}
   </>}
 </g>
}

function Walker({start,d,blocked,target,avatar,low}:{start:number;d:Brand;blocked:Set<number>;target?:number;avatar:number;low:boolean}){
 const pos=useRef(start),[cell,setCell]=useState(start)
 useEffect(()=>{
   if(low&&target===undefined)return
   let timer=0,dest=0
   let route:number[]=[]
   function step(){
     if(!route.length){
       if(target!==undefined)return
       route=path(pos.current,[65,15,55,10,43,64][dest++%6],blocked)
       timer=window.setTimeout(step,1700)
       return
     }
     setCell(pos.current=route.shift()!)
     timer=window.setTimeout(step,target!==undefined?180:460)
   }
   if(target!==undefined)route=path(pos.current,target,blocked)
   step()
   return ()=>clearTimeout(timer)
 },[target,low,blocked])
 const [x,y]=xy(cell%size+.5,Math.floor(cell/size)+.5)
 return <g style={{transform:'translate('+x+'px,'+y+'px)',transition:low?'none':target===undefined?'transform 460ms linear':'transform 180ms linear'}}>
    <Person i={avatar} d={d} ceo={target!==undefined}/>
 </g>
}

function Room({d,t,focus,s,low}:{d:Brand;t:Tower;focus:number;s:GameState;low:boolean}){
 const room=t.rooms[focus],{list,blocked}=useMemo(()=>furnish(focus,room.layout),[focus,room.layout])
 const [target,walk]=useState(76)
 const occupants=Array.from({length:Math.min(4,s.staff.length)},(_,i)=>[16,64,40,70][i]).filter(i=>!blocked.has(i))
 return <>
   <rect width="1640" height="1280" x="-500" y="-400" fill="#041a29" opacity=".44"/>
   <g transform={at(0,0)}>
    {block(270,270,14,'#6c777c','#546270','#293548',-14)}
   </g>
   {map(81,i=><g transform={at(i%9,Math.floor(i/9))}>
      {block(29.5,29.5,0,floorColors[room.finish],'','')}
      {i%9===0||i<9?<path d="M0 0l30 14-30 14-30-14Z" fill="#09223533"/>:null}
   </g>)}
   <g transform={at(1.6,1.6)}>{block(174,174,1,d.secondary,'#223444','#154357')}
     <path d="M0 4L164 81L0 158L-164 81Z" stroke={d.accent} strokeWidth="2" fill="none"/>
   </g>
   {[true,false].map(reverse=><g key={Number(reverse)} transform={reverse?wall(40,158,true):wall(310,31)}>
     <rect width="270" height="82" fill="#173950"/>
     {map(9,i=><g transform={'translate('+i*30+' 0)'}>
       <rect x="1" y="3" width="28" height="71" fill="url(#hqGlass)"/>
       <path d="M1 4h8L1 45M10 49L18 17L14 44Z" fill="#eaffff66"/>
       <rect x="1" y="52" width="28" height="22" fill="url(#hqWindows)"/>
       <path d="M0 0v82M0 48h30" stroke="#cbdbdf" strokeWidth="1.4"/>
     </g>)}
     <path d="M0 0h270" stroke="#f6ebd0" strokeWidth="4"/>
     <path d="M0 79h270" stroke={d.accent} strokeWidth="2"/>
     {reverse?<g transform="translate(56 13)">
       <rect width="175" height="49" rx="2" fill={d.secondary}/>
       <g transform="translate(5 4)">{badge(d,41)}</g>
       <text x="53" y="23" fontWeight="900" fill={ink(d.secondary)} fontSize="15">{s.founder.name.slice(0,12)}</text>
       <text x="53" y="38" fill={ink(d.secondary)} fontSize="10">{d.slogan.slice(0,21)}</text>
     </g>:<>
       <rect x="12" y="11" width="170" height="35" fill={d.primary}/>
       <text x="20" y="34" fontSize="14" fontWeight="700" fill={ink(d.primary)}>{focus||'G'} · {floors[focus][0]}</text>
       <rect x="193" y="8" width="54" height="74" fill="#273841"/>
       <path d="M207 81V16M233 81V16" stroke="#95a9b3" strokeWidth="24"/>
       <path d="M196 12h48" stroke={d.accent} strokeWidth="3"/>
       <path d="M252 49h5" stroke="#ffdf68" strokeWidth="7"/>
     </>}
   </g>)}
   <g transform={move(target)}><ellipse rx="23" ry="10" fill={d.accent} stroke="#fff" strokeWidth="2"/></g>
   <g transform={at(7,1)} opacity=".9">
     {block(56,28,1,d.primary,d.secondary,glass)}
     <g transform={wall(-14,9)}>
       <path d="M4 5h43" stroke={ink(d.primary)} strokeWidth="2.5" strokeDasharray="3 4"/>
     </g>
   </g>
   {list.map((item,i)=><FixtureArt key={i} item={item} d={d} finish={room.finish} idx={i}/>)}
   {occupants.map((cell,i)=>i===0?<Walker key={cell} d={d} start={cell} avatar={i} blocked={blocked} low={low}/>:
      <g key={cell} transform={move(cell)}><Person i={i} d={d}/></g>)}
   <Walker d={d} avatar={s.founder.avatar} start={76} target={target} low={low} blocked={blocked}/>
   {map(81,i=><path d="M0 0l30 14.1-30 14.1-30-14.1Z" fill="transparent" transform={at(i%9,Math.floor(i/9))}
     className="tw44-tile" onClick={()=>{const steps=path(target,i,blocked);walk(steps.at(-1)??target)}}/>)}
 </>
}
const Backdrop=memo(Sky)
export default function Architecture({s,t,focus,onVisit,inside,sunset}:{s:GameState;t:Tower;focus:number;onVisit:(level:number)=>void;inside:boolean;sunset:boolean}){
 const d=s.brand??newBrand(s),low=useMemo(()=>{const g=readGraphics();return g.battery||g.quality==='low'},[])
 return <svg viewBox="0 0 620 410" className={'tw44-view '+(low?'tw44-low':'')} aria-label={s.founder.name+' · '+(inside?floors[focus][0]:'HQ exterior')}>
   <Backdrop sunset={sunset}/>
   {inside?<Room key={focus+'-'+t.rooms[focus].layout} d={d} t={t} s={s} focus={focus} low={low}/>:<Exterior d={d} t={t} focus={focus} onVisit={onVisit}/>}
 </svg>
}
