import { zipBackup, encodeFile } from '../backup'
import { useEffect, useRef, useState } from 'react'
import { Check, ClipboardPaste, Copy, Download } from 'lucide-react'
import { exportSave, parseSave, type Save } from '../saves'
import { dateLabel, money } from './shared'
import './transfer.css'

type Props = { save: Save; restore: (value: Save) => void }
type Mode = 'idle' | 'copying' | 'copied' | 'manual' | 'import' | 'done'

export function SaveTransfer({ save, restore }: Props) {
  const [mode, setMode] = useState<Mode>('idle')
  const [code, setCode] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [preview, setPreview] = useState<Save | null>(null)
  const [fileNotice,setFileNotice]=useState('')
  async function fileBackup(compressed=false) {
    try {
      let file=new Blob([exportSave(save)],{type:'application/json'})
      if(compressed)file=await zipBackup(file)
      const name='Compute-Frontier-'+(save.state.founder.name.replace(/[^a-z0-9_-]/gi,'').slice(0,16)||'Company')+'-Day-'+save.state.day+'.json'+(compressed?'.gz':'')
      const {Capacitor}=await import('@capacitor/core')
      if(Capacitor.isNativePlatform()){
        const [{Filesystem,Directory,Encoding},{Share}]=await Promise.all([import('@capacitor/filesystem'),import('@capacitor/share')])
        const result=await Filesystem.writeFile({path:name,directory:Directory.Cache,
          ...(compressed ? {data:await encodeFile(file)} : {data:await file.text(),encoding:Encoding.UTF8})})
        await Share.share({title:name,files:[result.uri],dialogTitle:'Keep a private backup'})
      }else{
        const url=URL.createObjectURL(file)
        const anchor=document.createElement('a')
        anchor.href=url;anchor.download=name;anchor.click()
        window.setTimeout(()=>URL.revokeObjectURL(url),9000)
      }
      setFileNotice('Import a backup file from Load game on the title screen.')
    }catch{setFileNotice('Backup cancelled or unavailable. You can still copy the save code.')}
  }
  const field = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (mode === 'manual') {
      field.current?.focus()
      field.current?.select()
    }
  }, [mode])

  function reset(next: Mode) {
    setMode(next)
    setCode('')
    setInvalid(false)
    setPreview(null)
  }

  async function copy() {
    const snapshot = exportSave(save)
    setMode('copying')
    try {
      await navigator.clipboard.writeText(snapshot)
      setMode('copied')
    } catch {
      // Some Android WebViews expose no asynchronous clipboard API.
      setCode(snapshot)
      setMode('manual')
    }
  }

  function review() {
    const snapshot = parseSave(code)
    setInvalid(!snapshot)
    setPreview(snapshot)
  }

  function confirm(value: Save) {
    reset('done')
    restore(value)
  }

  return <div className="save-xfer">
    {preview ? <>
      <p>Replace your current lab with the save from <strong>{dateLabel(preview.state.day)}</strong> ({money(preview.state.cash)})? This will overwrite local progress.</p>
      <div>
        <button type="button" onClick={() => reset('idle')}>Cancel</button>
        <button type="button" className="confirm-save" onClick={() => confirm(preview)}>Replace save</button>
      </div>
    </> : mode === 'import' || mode === 'manual' ? <>
      <p>{mode === 'manual' ? 'Long-press the selected text and choose Copy.' : 'Paste the complete save text below to review it.'}</p>
      <textarea ref={field} rows={2} readOnly={mode === 'manual'} aria-label="Save text"
        aria-invalid={invalid} value={code} spellCheck={false} autoComplete="off" autoCorrect="off"
        onChange={event => { setCode(event.currentTarget.value); setInvalid(false) }}/>
      {invalid && <p role="alert">Incomplete or incompatible save. Copy the full text from this game version.</p>}
      <div>
        <button type="button" onClick={() => reset('idle')}>{mode === 'manual' ? 'Done' : 'Cancel'}</button>
        {mode === 'import'
          ? <button type="button" onClick={review} disabled={!code.trim()}>Review save</button>
          : <button type="button" onClick={() => { field.current?.focus(); field.current?.select() }}>Select all</button>}
      </div>
    </> : <>
      <div>
        <button type="button" onClick={copy} disabled={mode === 'copying'}>
          {mode === 'copied' ? <Check size={16}/> : <Copy size={16}/>}Copy save
        </button>
        <button type="button" onClick={() => reset('import')} disabled={mode === 'copying'}>
          <ClipboardPaste size={16}/>Import save
        </button>
      </div>
      <button type="button" onClick={()=>fileBackup()}><Download size={16}/>Export backup file</button>
      {typeof CompressionStream!=='undefined'&&typeof DecompressionStream!=='undefined'&&<button type="button" onClick={()=>fileBackup(true)}><Download size={16}/>Smaller backup · GZ</button>}
      {fileNotice&&<p>{fileNotice}</p>}
      <p role="status">{mode === 'copied' ? 'Copied. If your keyboard truncates long text, export a file instead.' :
        mode === 'done' ? 'Save imported.' : 'Keep the file privately. Import it from Load game on the title screen.'}</p>
    </>}
  </div>
}
