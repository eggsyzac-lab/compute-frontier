// Custom beveled lettering. The same vectors render from phone to tablet.
const glyphs:Record<string,string>={
  C:'M10 0H46L55 9V23H36V16H19V48H36V41H55V55L46 64H10L0 54V10Z',
  O:'M10 0H46L56 10V54L46 64H10L0 54V10ZM19 16V48H37V16Z',
  M:'M0 64V0H23L34 26L45 0H68V64H50V26L40 50H28L18 26V64Z',
  P:'M0 0H46L55 9V37L45 47H19V64H0ZM19 15V31H36V15Z',
  U:'M0 0H19V48H37V0H56V54L46 64H10L0 54Z',
  T:'M0 0H56V16H37V64H18V16H0Z',
  E:'M0 0H51V15H19V24H46V39H19V49H51V64H0Z',
  F:'M0 0H50V16H19V26H45V42H19V64H0Z',
  R:'M0 0H47L56 9V34L48 42L59 64H38L28 44H19V64H0ZM19 15V29H37V15Z',
  N:'M0 0H20L39 32V0H57V64H37L18 32V64H0Z',
  I:'M0 0H20V64H0Z',
}
function Word({word,y,fill,base}:{word:string;y:number;fill:string;base:string}) {
  let x=0
  const paths=[...word].map((letter,i)=>{
    const tx=x
    x+=({M:68,E:51,F:50,R:59,N:57,I:20} as Record<string,number>)[letter]??56
    x+=5
    return <path key={i} d={glyphs[letter]} transform={'translate('+tx+' 0)'} fillRule="evenodd"/>
  })
  return <g transform={'translate(0 '+y+') scale('+(435/(x-5))+' 1)'}>
    <g stroke="#070e28" strokeWidth="9" strokeLinejoin="round" transform="translate(0 6)">{paths}</g>
    <g stroke="#080f23" strokeWidth="9" strokeLinejoin="round">{paths}</g>
    <g fill={base} transform="translate(0 6)">{paths}</g>
    <g fill={'url(#'+fill+')'} stroke={fill==='ice'?'#faffff':'#a2ffed'} strokeWidth="1.3">{paths}</g>
  </g>
}
export function Title(){
  return <h1 className="cf-title" aria-label="Compute Frontier: AI Lab Tycoon · Advanced Edition">
    <svg viewBox="0 0 477 195" aria-hidden="true">
      <defs>
        <linearGradient id="ice" x2="0" y2="1">
          <stop stopColor="#ffffff"/><stop offset=".5" stopColor="#f1f5ff"/><stop offset=".52" stopColor="#d6e2ff"/><stop offset="1" stopColor="#c0d3fb"/>
        </linearGradient>
        <linearGradient id="jade" x2="0" y2="1">
          <stop stopColor="#abffed"/><stop offset=".5" stopColor="#56f7d9"/><stop offset=".52" stopColor="#32edce"/><stop offset="1" stopColor="#1ed7c5"/>
        </linearGradient>
      </defs>
      <g transform="translate(35 7) skewX(-11)">
        <Word word="COMPUTE" y={0} fill="ice" base="#667cb0"/>
        <Word word="FRONTIER" y={75} fill="jade" base="#087886"/>
      </g>
      <g transform="translate(225 185) skewX(-10)" fill="#ffd694">
        <path d="M-214 -12h68v3h-68zM-185 -6h39v3h-39zM146 -12h68v3h-68zM146 -6h39v3h-39z"/>
        <text textAnchor="middle" x="4" style={{fontFamily:'Space, sans-serif',fontSize:'21px',letterSpacing:'3.9px',fontWeight:700}}>ADVANCED EDITION</text>
      </g>
    </svg>
  </h1>
}
