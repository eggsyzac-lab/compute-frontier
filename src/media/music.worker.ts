import { makeSample } from './music'

// Synthesize only on demand. The owning answer terminates this worker on
// completion, scrolling out of sight or leaving the Playground.
self.onmessage = (event: MessageEvent<{ prompt: string; seed: number }>) => {
  self.postMessage(makeSample(event.data.prompt, event.data.seed))
}
