import {
  IconPlay, IconPause, IconStepF, IconStepB, IconStart, IconEnd, IconRestart,
} from './icons.jsx'

const SPEEDS = [
  { label: '0.5×', ms: 1500 },
  { label: '1×', ms: 850 },
  { label: '1.5×', ms: 520 },
  { label: '2×', ms: 300 },
  { label: '4×', ms: 130 },
]

export default function Controls({
  stepIndex, total, isPlaying, speedMs,
  onPlayPause, onStepF, onStepB, onStart, onEnd, onRestart, onScrub, onSpeed,
}) {
  const atStart = stepIndex <= 0
  const atEnd = stepIndex >= total - 1
  const scrubFill = total > 1 ? (stepIndex / (total - 1)) * 100 : 0
  const speedIdx = SPEEDS.findIndex((s) => s.ms === speedMs)
  const speedFill = (Math.max(0, speedIdx) / (SPEEDS.length - 1)) * 100

  return (
    <div className="card controls">
      <div className="card-head">
        <h2>Playback</h2>
        <span className="head-note">
          Step <b style={{ color: 'var(--ink)' }}>{Math.min(stepIndex + 1, total)}</b> / {total}
        </span>
      </div>
      <div className="card-body">
        <div className="transport">
          <button className="btn icon" onClick={onStart} disabled={atStart} title="Jump to start" aria-label="Jump to start"><IconStart /></button>
          <button className="btn icon" onClick={onStepB} disabled={atStart} title="Step back (←)" aria-label="Step back"><IconStepB /></button>
          <button className="btn primary" onClick={onPlayPause} title="Play / Pause (Space)" aria-label={isPlaying ? 'Pause' : 'Play'}>
            {isPlaying ? <IconPause /> : <IconPlay />}
            {isPlaying ? 'Pause' : atEnd ? 'Replay' : 'Play'}
          </button>
          <button className="btn icon" onClick={onStepF} disabled={atEnd} title="Step forward (→)" aria-label="Step forward"><IconStepF /></button>
          <button className="btn icon" onClick={onEnd} disabled={atEnd} title="Jump to end" aria-label="Jump to end"><IconEnd /></button>
          <div className="spacer" />
          <button className="btn" onClick={onRestart} title="Restart from the beginning"><IconRestart /> Restart</button>
        </div>

        <div className="tuners">
          <div className="tuner">
            <label htmlFor="scrub">Timeline</label>
            <input
              id="scrub"
              type="range"
              min={0}
              max={Math.max(0, total - 1)}
              value={stepIndex}
              onChange={(e) => onScrub(Number(e.target.value))}
              style={{ '--fill': `${scrubFill}%` }}
            />
            <span className="tuner-val">{Math.min(stepIndex + 1, total)} / {total}</span>
          </div>
          <div className="tuner">
            <label htmlFor="speed">Speed</label>
            <input
              id="speed"
              type="range"
              min={0}
              max={SPEEDS.length - 1}
              step={1}
              value={Math.max(0, speedIdx)}
              onChange={(e) => onSpeed(SPEEDS[Number(e.target.value)].ms)}
              style={{ '--fill': `${speedFill}%` }}
            />
            <span className="tuner-val">{SPEEDS[Math.max(0, speedIdx)].label}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
