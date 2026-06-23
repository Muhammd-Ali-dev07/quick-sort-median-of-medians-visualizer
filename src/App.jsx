import { useState, useMemo, useEffect, useCallback } from 'react'
import { buildSelectTrace, buildQuickSortMoMTrace } from './engine/mom.js'
import Stage from './components/Stage.jsx'
import SelectStage from './components/SelectStage.jsx'
import Controls from './components/Controls.jsx'
import InputPanel from './components/InputPanel.jsx'
import Pseudocode from './components/Pseudocode.jsx'
import RecursionTree from './components/RecursionTree.jsx'

const DEFAULT_VALUES = [3, 2, 5, 26, 11, 12, 47, 25, 56, 7, 34, 22, 15, 9, 1, 98, 45, 30, 28, 19, 10, 33, 70, 50, 60]

export default function App() {
  const [values, setValues] = useState(DEFAULT_VALUES)
  const [mode, setMode] = useState('qs') // 'qs' (bar graph) | 'select'
  const [kValue, setKValue] = useState(Math.ceil(DEFAULT_VALUES.length / 2))
  const [stepIndex, setStepIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [speedMs, setSpeedMs] = useState(850)

  const trace = useMemo(() => {
    return mode === 'select'
      ? buildSelectTrace(values, kValue)
      : buildQuickSortMoMTrace(values)
  }, [values, mode, kValue])

  const total = trace.steps.length
  const frame = trace.steps[Math.min(stepIndex, total - 1)] || trace.steps[0]
  const n = values.length

  useEffect(() => { setStepIndex(0); setIsPlaying(false) }, [trace])

  useEffect(() => {
    if (!isPlaying) return undefined
    if (stepIndex >= total - 1) { setIsPlaying(false); return undefined }
    const id = setTimeout(() => setStepIndex((s) => Math.min(s + 1, total - 1)), speedMs)
    return () => clearTimeout(id)
  }, [isPlaying, stepIndex, total, speedMs])

  const applyValues = useCallback((arr) => {
    setValues(arr)
    setKValue((k) => Math.max(1, Math.min(k, arr.length)))
  }, [])
  const changeMode = useCallback((m) => setMode(m), [])
  const changeK = useCallback((k) => setKValue(k), [])

  const stepF = useCallback(() => { setIsPlaying(false); setStepIndex((s) => Math.min(s + 1, total - 1)) }, [total])
  const stepB = useCallback(() => { setIsPlaying(false); setStepIndex((s) => Math.max(s - 1, 0)) }, [])
  const toStart = useCallback(() => { setIsPlaying(false); setStepIndex(0) }, [])
  const toEnd = useCallback(() => { setIsPlaying(false); setStepIndex(total - 1) }, [total])
  const restart = useCallback(() => { setStepIndex(0); setIsPlaying(false) }, [])
  const scrub = useCallback((i) => { setIsPlaying(false); setStepIndex(i) }, [])
  const playPause = useCallback(() => {
    setIsPlaying((p) => {
      if (!p && stepIndex >= total - 1) { setStepIndex(0); return true }
      return !p
    })
  }, [stepIndex, total])

  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key === ' ') { e.preventDefault(); playPause() }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepF() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stepB() }
      else if (e.key === 'Home') { e.preventDefault(); toStart() }
      else if (e.key === 'End') { e.preventDefault(); toEnd() }
      else if (e.key === 'r' || e.key === 'R') { restart() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [playPause, stepF, stepB, toStart, toEnd, restart])

  const counters = frame.counters || {}
  const activeNode = frame.activeNode != null ? trace.nodes[frame.activeNode] : null
  const depth = activeNode ? activeNode.depth : 0

  const isSelect = mode === 'select'
  const pivotValue = isSelect
    ? (frame.pivot ?? null)
    : (frame.pivotValue ?? (frame.pivotIndex != null ? frame.array[frame.pivotIndex] : null))

  return (
    <div className="app">
      <header className="masthead">
        <div className="brand">
          <div className="brand-mark"><i /><i /><i /><i /></div>
          <div className="brand-text">
            <p className="eyebrow">ITU · Algorithms · Lecture 10</p>
            <h1>Quick Sort × <b>Median of Medians</b></h1>
          </div>
        </div>
        <div className="ref">
          The deterministic linear-time pivot: groups of five, a <code>median of medians</code>,
          and its use as a guaranteed-good pivot inside <code>Quick&nbsp;Sort</code>.
        </div>
      </header>

      <div className="layout">
        {/* HERO — array / selection on the left, recursion tree on the right */}
        <div className="hero">
          <div className="card stage-card">
            <div className="card-head">
              <h2>{isSelect ? 'Median of medians · partition strategy' : 'Quick Sort · MoM pivot'}</h2>
              <span className="head-note">{n} value{n === 1 ? '' : 's'}</span>
            </div>
            <div className="card-body">
              {isSelect ? <SelectStage frame={frame} /> : <Stage frame={frame} n={n} />}
              <div className="phase-strip">
                <span className="chip accent">phase · <b>{frame.phase || '—'}</b></span>
                {isSelect && frame.pivot != null && <span className="chip">b = <b>{frame.pivot}</b></span>}
                {isSelect && frame.k != null && <span className="chip scan">find k = <b>{frame.k}</b></span>}
                {!isSelect && frame.pivotValue != null && <span className="chip">pivot · <b>{frame.pivotValue}</b></span>}
                {!isSelect && frame.i != null && <span className="chip">i = <b>{frame.i}</b></span>}
                {!isSelect && frame.j != null && <span className="chip scan">j = <b>{frame.j}</b></span>}
                {!isSelect && <span className="chip">locked · <b>{frame.locked.length}</b>/{n}</span>}
              </div>
            </div>
          </div>

          <div className="card tree-card">
            <div className="card-head">
              <h2>{isSelect ? 'Recursion tree · select() calls' : 'Recursion tree · QUICKSORT calls'}</h2>
              <span className="head-note">depth {trace.stats.maxDepth ?? trace.stats.recursions ?? 0}</span>
            </div>
            <div className="card-body">
              <RecursionTree trace={trace} frame={frame} mode={mode} />
            </div>
          </div>
        </div>

        <Controls
          stepIndex={stepIndex}
          total={total}
          isPlaying={isPlaying}
          speedMs={speedMs}
          onPlayPause={playPause}
          onStepF={stepF}
          onStepB={stepB}
          onStart={toStart}
          onEnd={toEnd}
          onRestart={restart}
          onScrub={scrub}
          onSpeed={setSpeedMs}
        />

        <div className="card explain wide">
          <div className="card-head">
            <h2>What's happening</h2>
            <span className="head-note">{frame.line ? frame.line.toUpperCase() : '—'}</span>
          </div>
          <div className="card-body">
            <div className="explain-grid">
              <div className="explain-main">
                <div className="explain-phase"><span className="dot" /> {frame.phase || 'Idle'}</div>
                <p className="explain-text">{frame.explanation}</p>
              </div>
              <div className="readouts">
                <div className="ro"><span>Operation</span><b className="op">{frame.phase || '—'}</b></div>
                <div className="ro"><span>Pivot value</span><b className="piv">{pivotValue ?? '—'}</b></div>
                {isSelect ? (
                  <>
                    <div className="ro"><span>select calls</span><b>{counters.recursions ?? 0}</b></div>
                    <div className="ro"><span>partitions</span><b>{counters.partitions ?? 0}</b></div>
                    <div className="ro"><span>recursion depth</span><b>{depth}</b></div>
                  </>
                ) : (
                  <>
                    <div className="ro"><span>comparisons</span><b className="scan">{counters.comparisons ?? 0}</b></div>
                    <div className="ro"><span>swaps</span><b className="swap">{counters.swaps ?? 0}</b></div>
                    <div className="ro"><span>recursion depth</span><b className="depth">{depth}</b></div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="lower">
          <Pseudocode activeLine={frame.line} mode={mode} />
          <InputPanel
            currentValues={values}
            mode={mode}
            onMode={changeMode}
            kValue={kValue}
            onK={changeK}
            onApply={applyValues}
          />
        </div>

        <div className="card">
          <div className="card-head"><h2>Legend</h2></div>
          <div className="card-body">
            <div className="legend">
              {isSelect ? (
                <>
                  <span className="lg"><span className="sw le" /> Guaranteed ≤ b</span>
                  <span className="lg"><span className="sw pivot" /> Median of medians (b)</span>
                  <span className="lg"><span className="sw ge" /> Guaranteed ≥ b</span>
                  <span className="lg"><span className="sw un" /> Not guaranteed</span>
                  <span className="lg"><span className="sw kth" /> k-th smallest</span>
                </>
              ) : (
                <>
                  <span className="lg"><span className="sw bar" /> Unsorted</span>
                  <span className="lg"><span className="sw pivot" /> Pivot (MoM)</span>
                  <span className="lg"><span className="sw compare" /> Comparing (j)</span>
                  <span className="lg"><span className="sw swap" /> Swapping</span>
                  <span className="lg"><span className="sw sorted" /> Locked in place</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <footer className="foot">
        <span>
          Built from <code>Algo-ITU-2026 Lecture 10 — Sorting</code>. Median of medians:
          <code> T(n)=T(n/5)+T(7n/10)+O(n) → O(n)</code>; as a Quicksort pivot → <code>O(n log n)</code>.
        </span>
        <span>
          <span className="kbd">Space</span> play ·
          <span className="kbd">←</span><span className="kbd">→</span> step ·
          <span className="kbd">R</span> restart
        </span>
      </footer>
    </div>
  )
}
