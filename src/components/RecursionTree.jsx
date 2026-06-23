import { useMemo, useRef, useEffect } from 'react'
import { layoutTree } from '../engine/mom.js'

const COL_W = 150
const ROW_H = 108
const NODE_W = 128

/**
 * Renders the recursion tree for either engine:
 *  - mode 'select': select() calls. Children are typed — the "medians" call
 *    that finds the median-of-medians (T(n/5)) and the "recurse" call into
 *    A_less / A_greater (T(7n/10)). Mirrors the slide's recurrence tree.
 *  - mode 'qs': QUICKSORT(p, r) calls, each labelled with its subarray + pivot.
 */
export default function RecursionTree({ trace, frame, mode }) {
  const { nodes, rootId } = trace
  const { layout, cols, rows } = useMemo(() => layoutTree(nodes, rootId), [nodes, rootId])

  const scrollRef = useRef(null)
  const activeRef = useRef(null)
  const activeId = frame.activeNode

  useEffect(() => {
    const wrap = scrollRef.current
    const node = activeRef.current
    if (!wrap || !node) return
    const wr = wrap.getBoundingClientRect()
    const nr = node.getBoundingClientRect()
    const margin = 28
    if (nr.top < wr.top + margin) wrap.scrollTop -= wr.top + margin - nr.top
    else if (nr.bottom > wr.bottom - margin) wrap.scrollTop += nr.bottom - (wr.bottom - margin)
    if (nr.left < wr.left + margin) wrap.scrollLeft -= wr.left + margin - nr.left
    else if (nr.right > wr.right - margin) wrap.scrollLeft += nr.right - (wr.right - margin)
  }, [activeId, frame])

  if (rootId === null || rootId === undefined) {
    return <div className="tree-empty">The recursion tree appears once there is something to process.</div>
  }

  const width = Math.max(cols * COL_W, NODE_W + 40)
  const height = rows * ROW_H

  const px = (gx) => gx * COL_W + COL_W / 2
  const py = (gy) => gy * ROW_H + 26

  const treeStatus = frame.treeStatus || {}
  const revealed = (id) => Object.prototype.hasOwnProperty.call(treeStatus, id)

  // Highlight the path from root to the active node.
  const pathSet = new Set()
  if (activeId !== null && activeId !== undefined && nodes[activeId]) {
    let cur = activeId
    while (cur !== null && cur !== undefined) { pathSet.add(cur); cur = nodes[cur].parentId }
  }

  const edges = []
  for (const node of Object.values(nodes)) {
    if (node.parentId === null || node.parentId === undefined) continue
    if (!revealed(node.id) || !revealed(node.parentId)) continue
    const a = layout[node.parentId]; const b = layout[node.id]
    if (!a || !b) continue
    const x1 = px(a.x); const y1 = py(a.y) + 34
    const x2 = px(b.x); const y2 = py(b.y) - 8
    const my = (y1 + y2) / 2
    const onPath = pathSet.has(node.id) && pathSet.has(node.parentId)
    const dashed = mode === 'select' && node.kind === 'medians'
    edges.push(
      <path
        key={`e-${node.id}`}
        className={onPath ? 'on-path' : ''}
        strokeDasharray={dashed ? '5 4' : undefined}
        d={`M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`}
      />
    )
  }

  return (
    <div className="tree-scroll" ref={scrollRef}>
      <div className="tree-canvas" style={{ width, height }}>
        <svg className="tree-edges" width={width} height={height}>{edges}</svg>

        {Object.values(nodes).map((node) => {
          if (!revealed(node.id)) return null
          const pos = layout[node.id]
          if (!pos) return null
          const st = treeStatus[node.id]
          const isActive = node.id === activeId
          return mode === 'select'
            ? <SelectNode key={node.id} node={node} st={st} isActive={isActive} pos={{ left: px(pos.x), top: py(pos.y) }} ref={isActive ? activeRef : null} />
            : <QsNode key={node.id} node={node} st={st} isActive={isActive} frame={frame} pos={{ left: px(pos.x), top: py(pos.y) }} ref={isActive ? activeRef : null} />
        })}
      </div>
    </div>
  )
}

import { forwardRef } from 'react'

const KIND_LABEL = { root: 'select', medians: 'median of medians', recurse: 'recurse' }
const SELECT_BADGE = { active: 'active', 'medians-done': 'partition', found: 'found', done: 'done', base: 'base' }

const SelectNode = forwardRef(function SelectNode({ node, st, isActive, pos }, ref) {
  const status = st.status
  const kind = st.kind
  const preview = node.collection.slice(0, 7)
  const more = node.collection.length - preview.length
  return (
    <div
      ref={ref}
      className={`tnode select-node kind-${kind} status-${status}${isActive ? ' is-active' : ''}`}
      style={pos}
    >
      <div className="tnode-head">
        <span className="tnode-range">{KIND_LABEL[kind]}</span>
        <span className="tnode-badge">{SELECT_BADGE[status] || status}</span>
      </div>
      <div className="tnode-sub">n={node.size} · find k={st.k}</div>
      <div className="mini">
        {preview.map((v, i) => (
          <span key={i} className={`mini-cell${st.pivot != null && v === st.pivot ? ' pivot' : ''}`}>{v}</span>
        ))}
        {more > 0 && <span className="mini-cell more">+{more}</span>}
      </div>
      {st.result != null && <div className="tnode-result">→ {st.result}</div>}
    </div>
  )
})

const QS_BADGE = { active: 'pivot', split: 'split', done: 'sorted', base: 'leaf' }

const QsNode = forwardRef(function QsNode({ node, st, isActive, frame, pos }, ref) {
  const status = st.status
  const pivotIndex = st.pivotIndex
  const cells = []
  for (let idx = node.p; idx <= node.r; idx++) {
    const v = frame.array[idx]
    let cls = 'mini-cell'
    if (idx === pivotIndex) cls += ' pivot'
    else if (frame.locked.includes(idx)) cls += ' sorted'
    cells.push(<span key={idx} className={cls}>{v}</span>)
  }
  return (
    <div ref={ref} className={`tnode status-${status}${isActive ? ' is-active' : ''}`} style={pos}>
      <div className="tnode-head">
        <span className="tnode-range">[{node.p}…{node.r}]</span>
        <span className="tnode-badge">{QS_BADGE[status] || status}</span>
      </div>
      <div className="mini">{cells}</div>
    </div>
  )
})
