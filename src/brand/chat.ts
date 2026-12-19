import type { GameState, Model } from '../sim/types'
import type { Design } from './index'
import { respond, type Attachment, type Format, type Output } from '../playground/offline'

export type BrandChat = { ask: string; answer: string }

// Only in-memory prompts already displayed by the same model may be recalled.
// Files and external providers have separate paths with no recall.
export function localAnswer(
  s: GameState,
  model: Model,
  prompt: string,
  format: Format,
  doc: Attachment | undefined,
  history: string[],
): Output {
  if (format !== 'Chat' || doc) return respond(s, model, prompt, format, doc)
  const profile = model.profile
  const previous = history.slice(-(profile?.memory === 'Archive' ? 6 : profile?.memory === 'Personal' ? 3 : 1))
  if (/\b(recall|remember|what did I ask|last prompt)\b/i.test(prompt)) {
    const text = previous.length ? 'You asked “' + previous.join('” · “') + '”.' : 'This is your first prompt here.'
    return { text, seed: 0, format }
  }
  const value = respond(s, model, prompt, format, doc, previous.at(-1))
  if (profile?.voice === 'Concise') value.text = firstSentence(value.text)
  if (profile?.voice === 'Socratic') value.text += ' Which assumption would you test first?'
  if (profile?.voice === 'Creative') value.text += ' Want a story about ' + s.founder.name + '?'
  return value
}

const firstSentence = (text: string) => text.match(/^.*?[.!?](?:\s+|$)/)?.[0].trim() ?? text

export function trial(s: GameState, d: Design, model: Model, prompt: string, turns: BrandChat[]) {
  if (/\b(who are you|your name|introduce yourself)\b/i.test(prompt)) {
    const intro = 'I’m ' + d.assistant + ' from ' + s.founder.name + '.'
    if (d.voice === 'Direct') return intro
    if (d.voice === 'Expert')
      return intro + ' I run on ' + model.name + ' · ' + model.size + ' ' + model.architecture + '.'
    return 'Hello! ' + intro + ' Try a quick calculation or ask me to write a launch post.'
  }
  const value = localAnswer(
    s,
    model,
    prompt,
    'Chat',
    undefined,
    turns.map((t) => t.ask),
  )
  const text = (d.voice === 'Direct' ? firstSentence(value.text) : value.text) + (value.code ? '\n' + value.code : '')
  if (d.voice === 'Expert') return model.name + ' · ' + model.size + ' ' + model.architecture + '\n' + text
  return d.voice === 'Friendly' ? 'Glad to help! ' + text : text
}
