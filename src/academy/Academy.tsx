import { useEffect, useRef } from 'react'

/** The embedded handbook shares the shipped website content without passing any company data. */
export default function Academy({topic='guide',close}:{topic?:string;close:()=>void}){
  const anchors:Record<string,string>={brand44:'37',social44:'44',personal44:'44',conference44:'48',science44:'50',factory44:'59',tower44:'62',racks44:'68',council44:'73',projects44:'75',history44:'78'}
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    // ARIA can open a guide from its own native dialog. Keep the guide on top.
    const current = dialog.current
    current?.showModal()
    return () => current?.close()
  }, [])
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    const listener = (event: MessageEvent) => {
      if (event.source === frame.current?.contentWindow && event.origin === window.location.origin &&
          event.data === 'cf.closeAcademy') close()
    }
    window.addEventListener('message', listener)
    return () => window.removeEventListener('message', listener)
  }, [close])
  return <dialog ref={dialog} onCancel={event=>{event.preventDefault();close()}} aria-label="Frontier Academy"
    style={{position:'fixed',inset:0,zIndex:5000,background:'#101c23',display:'grid',gridTemplateRows:'minmax(0,1fr)',
      width:'100%',height:'100%',maxWidth:'100%',maxHeight:'100%',boxSizing:'border-box',border:0,margin:0,
      padding:'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'}}>
    <iframe ref={frame} title="Frontier Academy" style={{width:'100%',height:'100%',border:'none',minHeight:0}}
      src={'./academy/index.html?embed=1#'+encodeURIComponent(anchors[topic]??topic)} />
  </dialog>
}
