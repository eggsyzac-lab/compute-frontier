import { useId } from 'react'

export function money(n:number) {
  const value=Math.abs(n)
  const [divisor,suffix]=value>=1e12?[1e12,'T']:value>=1e9?[1e9,'B']:value>=1e6?[1e6,'M']:value>=1e3?[1e3,'K']:[1,'']
  return (n<0?'−':'')+'$'+Number((value/divisor).toFixed(divisor===1?0:2))+suffix
}

const dayFormat=new Intl.DateTimeFormat('en-US',{year:'numeric',month:'short',day:'numeric',timeZone:'UTC'})
export function dateLabel(day:number){ return dayFormat.format(Date.UTC(2026,0,day)) }

export function LossChart({data}:{data:number[]}) {
  const id=useId()
  if(!data.length)return null
  const low=Math.min(...data), high=Math.max(...data)
  const span=Math.max(.5,high-low)
  const min=low-span*.1,max=high+span*.07
  const y=(v:number)=>5+70*(max-v)/(max-min)
  const points=data.map((v,i)=>[27+i*201/Math.max(1,data.length-1),y(v)])
  const path='M'+points.join(' L')
  const [xEnd,yEnd]=points[points.length-1]
  return <svg preserveAspectRatio="none" className="loss-chart" viewBox="0 0 235 83" role="img" aria-label={'Training loss '+data[data.length-1].toFixed(3)}>
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="#2deac5" stopOpacity=".29"/><stop offset="1" stopColor="#17ddcf" stopOpacity=".015"/></linearGradient></defs>
    {[0,1,2,3].map(n=><g key={n}>
      <text x="0" y={9+n*23.3} fontSize="10" fill="#91a1bc">{(max-n*(max-min)/3).toFixed(1)}</text>
      <path d={'M27 '+(5+n*23.3)+' h201'} stroke="#344059" strokeDasharray="2 3" strokeWidth=".9"/>
    </g>)}
    {[0,1,2,3,4].map(n=><path key={n} d={'M'+(27+n*50.25)+' 5v70'} stroke="#334058" strokeWidth=".6"/>)}
    <path d={path+' V75 H27 Z'} fill={'url(#'+id+')'}/>
    <path d={path} stroke="#38edc3" strokeLinejoin="round" strokeLinecap="round" strokeWidth="2.2" fill="none"/>
    <circle cx={xEnd} cy={yEnd} r="6" fill="#45ffce" opacity=".2"/>
    <circle cx={xEnd} cy={yEnd} r="3" fill="#70ffdc"/>
  </svg>
}
