// The roof and two faces form a CF monogram in the same projection as the district.
// Explicit face colours let us use the stamp against either light or dark surfaces.
export function Emblem({size = 36}: {size?: number | string}) {
  return <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <path fill="#ffae68" d="M2 16 32 1l30 15-10 5-20-10-20 10zM16 23l16-8 16 8-16 8z"/>
    <path fill="#ff8742" d="M2 20l28 14v9L11 33v10l19 10v10L2 49Z"/>
    <path fill="#ff6624" d="M34 34l28-14v9l-19 10v5l15-8v9l-15 8v6l-9 4Z"/>
  </svg>
}

// Compact, upright industrial lettering with cut corners and open counters.
// Both lines are laid out optically so the right edges of E and R line up.
const glyphs:Record<string,[number,string]>={
  C:[49,'M10 0H39Q49 0 49 10V23H35V13H14V51H35V41H49V54Q49 64 39 64H10Q0 64 0 54V10Q0 0 10 0Z'],
  O:[51,'M10 0H41Q51 0 51 10V54Q51 64 41 64H10Q0 64 0 54V10Q0 0 10 0ZM14 13V51H37V13Z'],
  M:[63,'M0 64V0H19L31.5 31L44 0H63V64H49V21L36.5 51H26.5L14 21V64Z'],
  P:[50,'M0 0H40Q50 0 50 10V32Q50 42 40 42H14V64H0ZM14 13V29H36V13Z'],
  U:[51,'M0 0H14V51H37V0H51V54Q51 64 41 64H10Q0 64 0 54Z'],
  T:[49,'M0 0H49V13H32V64H17V13H0Z'],
  E:[45,'M0 0H45V13H14V25H39V38H14V51H45V64H0Z'],
  F:[43,'M0 0H43V13H14V26H38V39H14V64H0Z'],
  R:[51,'M0 0H39Q49 0 49 10V31Q49 40 40 40L51 64H35L25 41H14V64H0ZM14 13V28H35V13Z'],
  N:[53,'M0 0H16L39 39V0H53V64H37L14 25V64H0Z'],
  I:[14,'M0 0H14V64H0Z'],
}
function Word({word,y}:{word:string;y:number}) {
  let x=0
  const paths=[...word].map((letter,i)=>{
    const tx=x
    const [width,path]=glyphs[letter]
    x+=width+7
    return <path key={i} d={path} transform={'translate('+tx+' 0)'} fillRule="evenodd"/>
  })
  return <g transform={'translate(0 '+y+') scale('+(425/(x-7))+' 1)'}>{paths}</g>
}
export function Title(){
  return <h1 className="cf-title" aria-label="Compute Frontier: AI Lab Tycoon · Advanced Edition">
    <span className="cf-signature">
      <Emblem size="100%"/>
      <svg viewBox="0 0 425 139" aria-hidden="true" fill="currentColor">
        <Word word="COMPUTE" y={0}/>
        <Word word="FRONTIER" y={75}/>
      </svg>
    </span>
    <span className="cf-edition" aria-hidden="true">Advanced Edition</span>
  </h1>
}
