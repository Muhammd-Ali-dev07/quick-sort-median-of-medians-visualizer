import { SELECT_LINE, QS_LINE } from '../engine/mom.js'

// select(A, j) — Median of Medians (slide 16/23), shown as the k-th smallest.
const SELECT = [
  { id: SELECT_LINE.HEAD, n: 1, parts: [['fn', 'select'], ['t', '(A, k):']] },
  { id: SELECT_LINE.GROUPS, n: 2, parts: [['t', '  form groups L₁…L⌈n/5⌉ of 5']] },
  { id: SELECT_LINE.MEDIANS, n: 3, parts: [['t', '  bᵢ = median(Lᵢ)  '], ['kw', 'brute force']] },
  { id: SELECT_LINE.B, n: 4, parts: [['t', '  B = [b₁, …, b⌈n/5⌉]']] },
  { id: SELECT_LINE.MOM, n: 5, parts: [['t', '  b = '], ['fn', 'select'], ['t', '(B, ⌈n/10⌉)']] },
  { id: SELECT_LINE.PART, n: 6, parts: [['t', '  partition A by b → A_less, A_greater']] },
  { id: SELECT_LINE.IFEQ, n: 7, parts: [['kw', '  if'], ['t', ' |A_less| = k:  '], ['kw', 'return'], ['t', ' b']] },
  { id: SELECT_LINE.LESS, n: 8, parts: [['kw', '  elif'], ['t', ' k ≤ |A_less|:  '], ['fn', 'select'], ['t', '(A_less, k)']] },
  { id: SELECT_LINE.GREATER, n: 9, parts: [['kw', '  else'], ['t', ': '], ['fn', 'select'], ['t', '(A_greater, k − |A_less|)']] },
]

// Quicksort whose pivot is the median of medians.
const QS = [
  { id: QS_LINE.IF, n: 1, parts: [['kw', 'if'], ['t', ' p < r']] },
  { id: QS_LINE.PIVOT, n: 2, parts: [['t', '  b = '], ['fn', 'median-of-medians'], ['t', '(A, p, r)']] },
  { id: QS_LINE.PART, n: 3, parts: [['t', '  q = '], ['fn', 'partition'], ['t', '(A, p, r, b)']] },
  { id: QS_LINE.LEFT, n: 4, parts: [['t', '  '], ['fn', 'quicksort'], ['t', '(A, p, q − 1)']] },
  { id: QS_LINE.RIGHT, n: 5, parts: [['t', '  '], ['fn', 'quicksort'], ['t', '(A, q + 1, r)']] },
]

function Line({ row, active }) {
  return (
    <div className={`code-line${active ? ' active' : ''}`}>
      <span className="ln">{row.n}</span>
      <span>
        {row.parts.map(([cls, txt], k) => (cls === 't' ? <span key={k}>{txt}</span> : <span key={k} className={cls}>{txt}</span>))}
      </span>
    </div>
  )
}

export default function Pseudocode({ activeLine, mode }) {
  const rows = mode === 'qs' ? QS : SELECT
  const title = mode === 'qs' ? 'quicksort(A, p, r)  ·  MoM pivot' : 'select(A, k)  ·  median of medians'
  const note = mode === 'qs' ? 'O(n log n)' : 'O(n)'
  return (
    <div className="card pseudo">
      <div className="card-head">
        <h2>Pseudocode</h2>
        <span className="head-note">{note}</span>
      </div>
      <div className="card-body">
        <div className="pseudo-group">
          <div className="pseudo-title">{title}</div>
          {rows.map((row) => <Line key={row.id} row={row} active={row.id === activeLine} />)}
        </div>
        {mode === 'qs' && (
          <p className="pseudo-foot">
            partition is Lomuto with the chosen pivot moved to A[r]. Because b is the median of medians,
            every split is at worst 7n/10 — so this Quicksort is a guaranteed <b>O(n log n)</b>.
          </p>
        )}
        {mode !== 'qs' && (
          <p className="pseudo-foot">
            T(n) = T(n/5) + T(7n/10) + O(n) → <b>O(n)</b>. The median of medians is a provably good pivot.
          </p>
        )}
      </div>
    </div>
  )
}
