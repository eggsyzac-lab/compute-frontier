import { Capacitor, registerPlugin } from '@capacitor/core'

const native = registerPlugin<{ speak(options: { text: string }): Promise<void>; stop(): Promise<void> }>('AriaVoice')
export const unavailable = 'No local English voice available. Install a device voice to hear this briefing.'
// Never fall through to a remote default. Cancel speech when the player changes pages.
export function readAloud(message: string, done: (error?: string) => void): () => void {
  const text = message.replace(/\bt\/s\b/g, 'tokens per second').replace(/\bCU\b/g, 'compute units')
    .replace(/→/g, 'then').replace(/MRR/g, 'monthly recurring revenue')
  let active = true
  let cancel = () => {}
  let timeout: ReturnType<typeof setTimeout>
  function end(error?: string) {
    if (!active) return
    active = false
    clearTimeout(timeout)
    cancel()
    done(error)
  }
  timeout = setTimeout(() => end('Speech timed out. Read the written advice below.'), 90000)
  try {
    if (Capacitor.getPlatform() === 'android' && Capacitor.isPluginAvailable('AriaVoice')) {
      cancel = () => { void native.stop().catch(() => {}) }
      native.speak({ text }).then(() => end(), () => end(unavailable))
    } else {
      const player = window.speechSynthesis
      const voices = player?.getVoices().filter(v => v.localService && /^en(?:[-_]|$)/i.test(v.lang))
      if (!voices?.length || !window.SpeechSynthesisUtterance) {
        end(unavailable)
      } else {
        const line = new SpeechSynthesisUtterance(text)
        line.voice = voices.find(v => v.default) ?? voices[0]
        line.lang = line.voice.lang
        line.onend = () => end()
        line.onerror = () => end(unavailable)
        cancel = () => {
          line.onerror = line.onend = null
          player.cancel()
        }
        player.speak(line)
      }
    }
  } catch {
    end(unavailable)
  }
  return () => {
    if (!active) return
    active = false
    clearTimeout(timeout)
    cancel()
  }
}
