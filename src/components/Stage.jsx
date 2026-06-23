import { useMemo } from 'react'

/**
 * The Stage renders the array as bars and overlays the live partition state:
 *  - a translucent "lens" over the active subarray [p..r]
 *  - the i boundary (dashed) and j scan line (solid)
 *  - role colouring: pivot, compare, swap, sorted, in-range, idle
 *
 * Bars are keyed by a stable element id and positioned by their current index,
 * so a swap animates as two columns gliding past each other.
 */
export default function Stage({ frame, n }) {
  const { minV, maxV } = useMemo(() => {
    if (!frame || frame.array.length === 0) return { minV: 0, maxV: 1 }
    let lo = Infinity
    let hi = -Infinity
    for (const v of frame.array) {
      if (v < lo) lo = v
      if (v > hi) hi = v
    }
    return { minV: lo, maxV: hi }
  }, [frame])

  if (!frame || n === 0) {
    return (
      <div className="stage">
        <div className="stage-empty">Enter values or pick a preset to begin.</div>
      </div>
    )
  }

  const span = maxV - minV || 1
  // Map a value to a bar height percentage with a visible floor.
  const heightPct = (v) => 14 + ((v - minV) / span) * 84

  const lockedSet = new Set(frame.locked)
  const compareSet = new Set(frame.compare)
  const swapSet = new Set(frame.swap)
  const inRange = frame.p !== null && frame.r !== null

  const roleOf = (col) => {
    if (col === frame.pivotIndex) return 'pivot'
    if (swapSet.has(col)) return 'swap'
    if (compareSet.has(col)) return 'compare'
    if (lockedSet.has(col)) return 'sorted'
    // Dim only the elements that sit outside the partition currently in focus.
    if (inRange) return col >= frame.p && col <= frame.r ? 'active' : 'idle'
    return 'active'
  }

  // index of each element id -> column
  const colOfId = new Map()
  frame.ids.forEach((id, col) => colOfId.set(id, col))
  const slotW = 100 / n
  const narrow = n > 14

  // Build a list keyed by id so React keeps DOM nodes stable across swaps.
  const elements = [...colOfId.entries()].map(([id, col]) => ({
    id,
    col,
    value: frame.array[col],
    role: roleOf(col),
  }))

  // Partition-lens geometry
  const bandLeft = inRange ? frame.p * slotW : 0
  const bandWidth = inRange ? (frame.r - frame.p + 1) * slotW : 0

  // i boundary sits at the right edge of column i (start of "> pivot" zone).
  const showI = frame.i !== null && inRange
  const iEdge = showI ? (frame.i + 1) * slotW : 0
  const showJ = frame.j !== null && frame.j !== undefined
  const jCenter = showJ ? (frame.j + 0.5) * slotW : 0

  // Map a 0..100 in the bars' inner width to a left value within the padded area.
  const innerLeft = (pct) => `calc(12px + (100% - 24px) * ${pct / 100})`

  return (
    <div className="stage">
      {inRange && (
        <div
          className="range-band"
          style={{ left: innerLeft(bandLeft), width: `calc((100% - 24px) * ${bandWidth / 100})` }}
        >
          <span className="range-tag">
            subarray [{frame.p}…{frame.r}]
          </span>
        </div>
      )}

      <div className="bars">
        {elements.map((el) => (
          <div
            key={el.id}
            className={`slot${narrow ? ' is-narrow' : ''}`}
            style={{ left: `${el.col * slotW}%`, width: `${slotW}%` }}
          >
            <div className={`bar role-${el.role}`} style={{ height: `${heightPct(el.value)}%` }}>
              <span className="val">{el.value}</span>
            </div>
          </div>
        ))}
      </div>

      {showI && (
        <div className="guide guide-i" style={{ left: innerLeft(iEdge) }}>
          <span className="guide-label">i={frame.i}</span>
        </div>
      )}
      {showJ && (
        <div className="guide guide-j" style={{ left: innerLeft(jCenter) }}>
          <span className="guide-label">j={frame.j}</span>
        </div>
      )}

      <div className="axis">
        {elements.map((el) => {
          const cls = el.col === frame.pivotIndex ? 'pivot' : lockedSet.has(el.col) ? 'sorted' : ''
          return (
            <span key={el.id} className={`tick ${cls}`} style={{ left: `${(el.col + 0.5) * slotW}%` }}>
              {el.col}
            </span>
          )
        })}
      </div>

      {frame.momGrid && (
        <div className="pivot-overlay">
          <div className="po-head">groups of 5 → median of medians = <b>{frame.pivotValue}</b></div>
          <div className="po-grid">
            {frame.momGrid.cols.map((col, ci) => (
              <div key={ci} className="po-col">
                {col.cells.map((cell, ri) => (
                  <span
                    key={ri}
                    className={`po-cell region-${cell.region}${cell.isMedian ? ' med' : ''}${cell.isMoM ? ' mom' : ''}`}
                  >
                    {cell.v}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <div className="po-foot"><span className="po-dot med" /> group median<span className="po-dot mom" /> median of medians</div>
        </div>
      )}
    </div>
  )
}
