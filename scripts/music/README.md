# Glass Relay

The Advanced Edition soundtrack contains **13 original instrumental pieces**. The masters total **68,006,287 bytes** (64.86 MiB) and play for **43 minutes 56 seconds** before repeats. These are compressed source files. The release report measures the whole APK separately.

Turn on **Sound & music** under Settings. Choose **Adaptive score** to follow the company, or select one of four playlists and use the next-track button. Music, environment, effects and interface have independent volume controls. A music level of zero pauses playback. The mix is saved in `cf.advanced.mixer` on this device, independently of the company's balance sheet and save slots.

## Listening guide

- **Drift** (calm) pairs a felt keyboard with a high answering bell on *Daybreak on Pier Seven*. *Strata* stretches the melody over slow string voicings. At the faster end, *Cafeteria at 03:10* adds swung electric keys and a nylon-string pulse.
- **Construction** (build) brings in alternating bass, struck metal, short synthetic drum fills and brass. *Steel and Steam* uses a slower, heavier backbeat than *Switchyard*.
- **Discovery** (lab) moves the melodic fragments between bell, harp and airy chords. *Ion Garden* changes the pulse to three beats per bar.
- **Pressure** (risk) uses minor harmonies and a darker reed sound. *Negative Space* runs at 119 BPM. *Under Voltage* drops to a half-time feel, with muted keys and a suspended final cadence.

## Asset origin and reuse

The score, arrangements, synthesis patches, percussion and effects were created for DETECH's Compute Frontier. Each file listed below is a first-party game asset distributed under the project's terms. No third-party recording, MIDI file, sample library or licensed commercial track was used. Each master is generated from the corresponding cue in [score.py](score.py), processed in [render.py](render.py) and tagged with the album, track title and artist. Runtime sound effects use Web Audio code in [engine.ts](../../src/sound/engine.ts). No additional media license or external service is required for gameplay.

The renderer builds individual voices using additive synthesis, frequency modulation, filtered noise, envelope shaping and slight oscillator detuning. It varies inversions, register, instrumentation, timing, dynamics, panning and the return of motifs. A stereo convolution tail, low-cut filter, saturation and fades finish each master. The files in `public/sound` use Ogg Opus stereo at 48 kHz and constrained variable bitrate with a 208 kbit/s target.

## Master inventory and measured levels

File | Piece | Playlist key | BPM | Seconds | Bytes | LUFS integrated | True peak dBTP
---|---|---|---:|---:|---:|---:|---:
| daybreak.ogg | Daybreak on Pier Seven | calm | 83 | 213.20 | 5,495,283 | -12.6 | -1.5 |
| strata.ogg | Strata | calm | 72 | 218.34 | 5,621,200 | -12.7 | -1.5 |
| cafeteria.ogg | Cafeteria at 03:10 | calm | 92 | 213.70 | 5,516,074 | -12.5 | -1.4 |
| interchange.ogg | The Interchange | calm | 106 | 204.25 | 5,276,402 | -13.1 | -1.4 |
| cast.ogg | Die Cast | build | 112 | 193.58 | 4,998,891 | -12.8 | -1.5 |
| switchyard.ogg | Switchyard | build | 124 | 190.81 | 4,928,680 | -13.1 | -1.2 |
| press.ogg | Steel and Steam | build | 102 | 193.24 | 4,983,677 | -12.7 | -1.2 |
| tensor.ogg | Eigenspace | lab | 87 | 203.63 | 5,249,682 | -13.0 | -1.4 |
| ion.ogg | Ion Garden | lab | 79 | 187.28 | 4,834,013 | -12.6 | -1.2 |
| observatory.ogg | The Observatory | lab | 98 | 200.92 | 5,184,868 | -13.2 | -1.3 |
| faultline.ogg | Fault Line | risk | 93 | 211.46 | 5,455,960 | -13.2 | -1.2 |
| deficit.ogg | Negative Space | risk | 119 | 198.62 | 5,131,789 | -13.3 | -1.4 |
| outage.ogg | Under Voltage | risk | 76 | 207.11 | 5,329,768 | -12.6 | -1.4 |

## Runtime design

- [scene.ts](../../src/sound/scene.ts) reads game state without mutating it. A shortfall, severe throttling, an outage, a crisis or an unprofitable company with less than 55% of one month's losses in cash can trigger Pressure. A persistent crisis changes the playlist after 1.8 seconds. A brief visit to a panel keeps the current piece playing. Construction and breakthroughs get a 52-second preference when the company is safe.
- [player.ts](../../src/sound/player.ts) routes local HTML audio elements into Web Audio. It uses one active file in steady play and at most two during a fade. A hidden or muted game pauses media, clears one-shots, cancels pending changes and suspends the audio context. No soundtrack file is requested while the game starts muted. If a browser requires a gesture, the next tap can release playback.
- The environment mixes electrical mains, motor beating and filtered fan noise. Power and cooling demand alter pitch, bandwidth and level. Separate filters provide fog, rain and thunder. Footsteps, a tablet chirp, a passing vehicle and an air brake add movement. Equipment inspection places sound in stereo using the selected object's screen position.
- The effects bus handles construction, contract awards, research, warning patterns and milestone arpeggios. These notifications briefly lower the music level. The interface bus controls the short button tick. One 3-second mono noise table is shared across effects. At most 28 one-shot voices are active, including delayed notes, to bound bursts on lower-end hardware.
- The packaged game reads the files locally. A website visitor needs a browser capable of playing Opus in Ogg and access to the requested local site assets. A missing or unsupported track reports a playback problem in the mixer. The simulation and saves remain available.

## Optional rebuild and verification

The masters are already in the project. Building the game requires no Python or music production tools. To regenerate them, use Python 3.12, NumPy 2.3.5, SciPy 1.17.0, FFmpeg 7.1.5 with libopus, and ffprobe. Commands run from the repository root.

```sh
python3 -m pip install numpy==2.3.5 scipy==1.17.0
python3 scripts/music/render.py
python3 scripts/music/check.py
npm test -- src/sound
```

Pass one or more cue names without extensions to render a subset. For example, `python3 scripts/music/render.py daybreak ion --dest /tmp/relay` leaves the shipped files alone. Rendering uses a fixed seed for each cue and limits numerical library threads. Encoding bytes may vary across toolchain versions. Re-rendering Daybreak on the build host gave the same SHA-256 digest, `6c37c3286d4896ab7086bd724478fc482370ea72c2903d51509cb28377c021fc`.

The optional [browser test](browser.py) runs after `npm ci`. Install Python Playwright and Chromium, then run `python3 scripts/music/browser.py`. It builds a temporary mixer fixture with esbuild and intercepts local requests from Chromium in offline mode. This test uses the same React mixer, player and audio engine as the game.

**Measured results.** The FFmpeg check decoded all 13 files, checked metadata and duration, measured levels above and found 13 distinct SHA-256 digests. Five Vitest tests passed. The mixer test passed in headless Chromium 156.0.8078.79 with a 667 × 375 touch viewport and Playwright 1.62.0. It verified media output, environment and effects output, adaptive crisis changes, every title, one active source after fades, pause and resume, bounded voices and mixer settings after reload. Physical Android speaker quality, Bluetooth latency and power usage require device testing.
