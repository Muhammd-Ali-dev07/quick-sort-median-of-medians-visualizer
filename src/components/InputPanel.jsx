import { useState } from 'react'
import { PRESETS, parseValues, randomArray, SIZE_MIN, SIZE_MAX } from './presets.js'
import { IconShuffle, IconDice } from './icons.jsx'

export default function InputPanel({ currentValues, mode, onMode, kValue, onK, onApply }) {
  const [raw, setRaw] = useState(currentValues.join(', '))
  const [error, setError] = useState('')

  const apply = (text) => {
    const res = parseValues(text, { max: 25 })
    if (res.error) { setError(res.error); return false }
    setError('')
    onApply(res.values)
    return true
  }
  const handleApply = () => apply(raw)
  const handleKey = (e) => { if (e.key === 'Enter') apply(raw) }

  const applyValues = (arr) => { setRaw(arr.join(', ')); setError(''); onApply(arr) }
  const loadPreset = (p) => applyValues(p.values)
  const generate = (size) => applyValues(randomArray(size))
  const shuffle = () => applyValues(shuffleArray(currentValues))
  const reverse = () => applyValues([...currentValues].reverse())

  const n = currentValues.length
  const sizeFill = ((Math.max(SIZE_MIN, Math.min(SIZE_MAX, n)) - SIZE_MIN) / (SIZE_MAX - SIZE_MIN)) * 100

  return (
    <div className="card io">
      <div className="card-head">
        <h2>Input & mode</h2>
        <span className="head-note">max 25 values</span>
      </div>
      <div className="card-body">
        <div className="field">
          <label>Algorithm</label>
          <div className="seg" role="group" aria-label="Algorithm mode">
            <button className={mode === 'select' ? 'on' : ''} onClick={() => onMode('select')}>
              Median of Medians
            </button>
            <button className={mode === 'qs' ? 'on' : ''} onClick={() => onMode('qs')}>
              Quick Sort × MoM
            </button>
          </div>
          <p className="hint" style={{ marginTop: 7 }}>
            {mode === 'select'
              ? 'select(A, k): find the k-th smallest using the median of medians as a guaranteed-good pivot.'
              : 'Quicksort where every pivot is the median of medians — a deterministic O(n log n) sort.'}
          </p>
        </div>

        <div className="field">
          <label htmlFor="size">Array size · {n}</label>
          <div className="k-row">
            <input
              id="size"
              type="range"
              min={SIZE_MIN}
              max={SIZE_MAX}
              value={Math.max(SIZE_MIN, Math.min(SIZE_MAX, n))}
              onChange={(e) => generate(Number(e.target.value))}
              style={{ '--fill': `${sizeFill}%` }}
            />
            <button className="btn k-median" onClick={() => generate(n || 25)} title="Generate a new random array">
              <IconDice /> Random
            </button>
          </div>
          <p className="hint" style={{ marginTop: 6 }}>
            Drag to resize ({SIZE_MIN}–{SIZE_MAX}); a new random array is generated. Default is 25.
          </p>
        </div>

        <div className="field">
          <label htmlFor="vals">Custom values</label>
          <div className="input-row">
            <input
              id="vals"
              type="text"
              className={error ? 'invalid' : ''}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              onKeyDown={handleKey}
              placeholder="e.g. 3, 2, 5, 26, 11, 12, 47, 25, 56"
              spellCheck="false"
              autoComplete="off"
            />
            <button className="btn primary" onClick={handleApply} style={{ minWidth: 84 }}>Load</button>
          </div>
          <p className={`hint${error ? ' error' : ''}`} role={error ? 'alert' : undefined}>
            {error || 'Commas or spaces. Whole numbers −999…999. Up to 25 values.'}
          </p>
        </div>

        {mode === 'select' && (
          <div className="field">
            <label htmlFor="kpick">Find the k-th smallest · k = {kValue}</label>
            <div className="k-row">
              <input
                id="kpick"
                type="range"
                min={1}
                max={Math.max(1, n)}
                value={Math.min(kValue, Math.max(1, n))}
                onChange={(e) => onK(Number(e.target.value))}
                style={{ '--fill': `${n > 1 ? ((Math.min(kValue, n) - 1) / (n - 1)) * 100 : 0}%` }}
              />
              <button className="btn k-median" onClick={() => onK(Math.ceil(n / 2))} title="Jump to the median">median</button>
            </div>
            <p className="hint" style={{ marginTop: 6 }}>
              k = 1 is the minimum, k = {n} the maximum, k = ⌈n/2⌉ = {Math.ceil(n / 2)} the median.
            </p>
          </div>
        )}

        <div className="io-actions">
          <button className="btn" onClick={shuffle}><IconDice /> Shuffle</button>
          <button className="btn" onClick={reverse}><IconShuffle /> Reverse</button>
        </div>

        <div className="field">
          <label>Presets</label>
          <div className="presets">
            {PRESETS.map((p) => (
              <button key={p.name} className="preset" onClick={() => loadPreset(p)} title={p.values.join(', ')}>
                <span className="pname">{p.name}</span>
                <span className="pseq">{p.note}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// Fisher-Yates shuffle of the current values (keeps the same multiset).
function shuffleArray(arr) {
  const out = [...arr]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
