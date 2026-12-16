import { tick } from './index'
import type { GameState } from './types'

self.onmessage = (event:MessageEvent<GameState>) => {
  self.postMessage(tick(event.data))
}
