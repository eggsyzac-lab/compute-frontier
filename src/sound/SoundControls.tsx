import { useSyncExternalStore } from 'react'
import { AudioLines, SkipForward } from 'lucide-react'
import { sound } from '../audio'
import { buses, defaults, moods, type Preset, type Bus } from './score'
import './sound.css'

export default function SoundControls() {
  const { enabled, mix, title, mood, issue } = useSyncExternalStore(
    sound.subscribe,
    sound.status,
    sound.status,
  )
  const streaming = enabled && mix.music > 0
  const label = !enabled ? 'Sound is off' : !mix.music ? 'Music muted' : issue || title || 'Starting music…'
  return (
    <article className="cf-mixer">
      <div className="cf-radiobar">
        <AudioLines size={21} aria-hidden />
        <div>
          <small>Glass Relay{streaming && title ? ' · ' + moods[mood] : ''}</small>
          <b aria-live="polite">{label}</b>
        </div>
        <button
          type="button"
          onClick={sound.next}
          disabled={!streaming}
          title="Next track"
          aria-label="Next track"
        >
          <SkipForward size={17} />
        </button>
      </div>
      <div className="cf-mix-levels">
        {(Object.keys(buses) as Bus[]).map((bus) => (
          <label key={bus}>
            {buses[bus]}
            <input
              aria-label={buses[bus] + ' volume'}
              type="range"
              min="0"
              max="100"
              value={mix[bus]}
              onChange={(e) => sound.configure({ [bus]: e.currentTarget.valueAsNumber })}
            />
            <span>{mix[bus]}%</span>
          </label>
        ))}
      </div>
      <div className="cf-mix-preset">
        <select
          aria-label="Music playlist"
          value={mix.preset}
          onChange={(e) => sound.configure({ preset: e.target.value as Preset })}
        >
          <option value="auto">Adaptive score</option>
          {Object.entries(moods).map(([key, title]) => (
            <option value={key} key={key}>
              {title}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => sound.configure(defaults)}>
          Reset mix
        </button>
      </div>
    </article>
  )
}
