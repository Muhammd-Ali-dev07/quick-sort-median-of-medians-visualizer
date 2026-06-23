/**
 * SelectStage — the left window in Median-of-Medians (Select) mode.
 * Switches sub-views to mirror the lecture slides:
 *   collection / base / result → a row of value chips (k-th highlighted)
 *   grid                       → groups of five as columns (medians, MoM, regions)
 *   medians                    → grid + the B = [...] medians strip
 *   buckets                    → A_less / b / A_greater partition
 */
export default function SelectStage({ frame }) {
  if (!frame) return <div className="sel-stage"><div className="sel-empty">Enter values to begin.</div></div>

  const view = frame.view

  if (view === 'grid' || view === 'medians') {
    return (
      <div className="sel-stage">
        <Grid grid={frame.grid} pivot={frame.pivot} />
        {view === 'medians' && frame.medians && (
          <div className="medians-strip">
            <span className="ms-label">B = medians</span>
            <div className="ms-cells">
              {frame.medians.map((m, i) => <span key={i} className="ms-cell">{m}</span>)}
            </div>
          </div>
        )}
        {frame.grid?.regions && <RegionKey grid={frame.grid} pivot={frame.pivot} />}
      </div>
    )
  }

  if (view === 'buckets' && frame.buckets) {
    return (
      <div className="sel-stage">
        <div className="buckets">
          <Bucket title="A_less  ( < b )" tone="le" values={frame.buckets.less} active={frame.highlightBucket === 'less'} />
          <Bucket title={`b = ${frame.pivot}`} tone="mom" values={frame.buckets.equal} active={frame.highlightBucket === 'equal'} pivot />
          <Bucket title="A_greater  ( > b )" tone="ge" values={frame.buckets.greater} active={frame.highlightBucket === 'greater'} />
        </div>
      </div>
    )
  }

  // collection / base / result → row of chips
  const hi = new Set(frame.highlight || [])
  return (
    <div className="sel-stage">
      <div className="collection-wrap">
        {frame.view === 'base' && <div className="coll-note">sorted (brute force)</div>}
        <div className="collection">
          {frame.collection.map((v, i) => (
            <span
              key={i}
              className={`coll-cell${hi.has(i) ? ' kth' : ''}${frame.resultValue != null && v === frame.resultValue && (frame.view === 'result') ? ' result' : ''}`}
            >
              {v}
            </span>
          ))}
        </div>
        {frame.view === 'base' && frame.highlight?.length > 0 && (
          <div className="coll-caption">↑ the {ordinalWord(frame.highlight[0] + 1)} smallest = <b>{frame.resultValue}</b></div>
        )}
        {frame.view === 'result' && (
          <div className="coll-caption big">Answer: the {frame.k}-th smallest is <b>{frame.resultValue}</b></div>
        )}
      </div>
    </div>
  )
}

function Grid({ grid, pivot }) {
  if (!grid) return null
  return (
    <div className="mom-grid">
      {grid.cols.map((col, ci) => (
        <div key={ci} className="mom-col">
          {grid.regions && col.label && (
            <div className={`col-label ${col.label === 'M' ? 'm' : col.label === 'L' ? 'l' : 's'}`}>{col.label}</div>
          )}
          <div className="col-cells">
            {col.cells.map((cell, ri) => {
              const cls = [
                'grid-cell',
                grid.regions ? `region-${cell.region}` : '',
                grid.sorted && cell.isMedian && !grid.regions ? 'median' : '',
                cell.isMoM ? 'mom' : '',
              ].filter(Boolean).join(' ')
              return (
                <span key={ri} className={cls}>
                  {cell.v}
                  {cell.isMoM && <span className="mom-star">★</span>}
                </span>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

function RegionKey({ grid, pivot }) {
  return (
    <div className="region-key">
      <span className="rk"><span className="rk-sw le" /> ≤ {pivot} guaranteed · {grid.leCount}</span>
      <span className="rk"><span className="rk-sw mom" /> median of medians = {pivot}</span>
      <span className="rk"><span className="rk-sw ge" /> ≥ {pivot} guaranteed · {grid.geCount}</span>
      <span className="rk"><span className="rk-sw un" /> not guaranteed</span>
    </div>
  )
}

function Bucket({ title, values, tone, active, pivot }) {
  return (
    <div className={`bucket tone-${tone}${active ? ' active' : ''}`}>
      <div className="bucket-head">{title} <span className="bucket-count">{values.length}</span></div>
      <div className="bucket-cells">
        {values.length === 0 && <span className="bucket-empty">∅</span>}
        {values.map((v, i) => <span key={i} className={`bk-cell${pivot ? ' piv' : ''}`}>{v}</span>)}
      </div>
    </div>
  )
}

function ordinalWord(k) {
  const s = ['th', 'st', 'nd', 'rd']
  const v = k % 100
  return k + (s[(v - 20) % 10] || s[v] || s[0])
}
