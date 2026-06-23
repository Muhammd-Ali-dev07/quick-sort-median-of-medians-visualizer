/**
 * Median of Medians — trace engine
 * --------------------------------
 * Implements the deterministic linear-time selection algorithm from ITU
 * Algorithms Lecture 10 (slides 14-24), and its use as the pivot strategy in
 * Quick Sort.
 *
 *   select(A, j):
 *     Form lists L1, L2, ..., L⌈n/5⌉ where Li = {A[5i-4], ..., A[5i]}
 *     Find median b_i of each Li using brute-force
 *     B = [b1, b2, ..., b⌈n/5⌉]
 *     b = select(B, ⌈n/10⌉)                 // median of medians
 *     Partition A into A_less and A_greater using b as pivot
 *     if (|A_less|) = j      return b
 *     else if (|A_less|) > j return select(A_less, j)
 *     else                   return select(A_greater, j − |A_less|)
 *
 * We present k as the k-th smallest (1-indexed), which is the intuitive form;
 * the slide's j is the 0-indexed rank (|A_less| = j). Duplicates are handled
 * with an explicit "equal" bucket so the result is always exactly the k-th
 * order statistic.
 *
 * As with the Quick Sort engine, we run the algorithm once and record an
 * immutable list of frames (full snapshots), so stepping is exact in both
 * directions.
 */

// ---- shared tree layout (tidy: leaves left-to-right, parents centered) -----
export function layoutTree(nodes, rootId) {
  const layout = {}
  if (rootId === null || rootId === undefined || !nodes[rootId]) return { layout, cols: 0, rows: 0 }
  let nextX = 0
  let maxDepth = 0
  function assign(id) {
    const node = nodes[id]
    maxDepth = Math.max(maxDepth, node.depth)
    const kids = node.children
    if (kids.length === 0) {
      layout[id] = { x: nextX, y: node.depth }
      nextX += 1
    } else {
      kids.forEach(assign)
      const first = layout[kids[0]].x
      const last = layout[kids[kids.length - 1]].x
      layout[id] = { x: (first + last) / 2, y: node.depth }
    }
  }
  assign(rootId)
  return { layout, cols: nextX, rows: maxDepth + 1 }
}

export const SELECT_LINE = {
  HEAD: 's1',
  GROUPS: 's2',
  MEDIANS: 's3',
  B: 's4',
  MOM: 's5',
  PART: 's6',
  IFEQ: 's7',
  LESS: 's8',
  GREATER: 's9',
  BASE: 'sbase',
}

export const QS_LINE = {
  IF: 'q1',
  PIVOT: 'q2',
  PART: 'q3',
  LEFT: 'q4',
  RIGHT: 'q5',
}

const GROUP = 5

function chunk(arr, size) {
  const out = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

// Lower-median index of a sorted group of length s (slide uses the middle).
function medianRowOf(s) {
  return Math.floor((s - 1) / 2)
}

/**
 * Build the grouped grid used by the slides: each column is a group of (up to)
 * five values sorted ascending; columns are ordered left→right by their median.
 * Each cell is tagged with the region it is guaranteed to fall in relative to
 * the median-of-medians pivot:
 *   'le' — guaranteed ≤ pivot   (top-left block)
 *   'ge' — guaranteed ≥ pivot   (bottom-right block)
 *   'un' — not guaranteed        (the other two blocks)
 */
function buildGrid(groupsAsc, pivot, momRankIndex) {
  const cols = groupsAsc.map((g, gi) => {
    const mRow = medianRowOf(g.length)
    return { values: g, median: g[mRow], medianRow: mRow, origin: gi }
  })
  cols.sort((a, b) => a.median - b.median || a.origin - b.origin)

  let leCount = 0
  let geCount = 0
  cols.forEach((col, ci) => {
    col.label = col.median < pivot ? 'S' : col.median > pivot ? 'L' : 'M'
    col.cells = col.values.map((v, row) => {
      let region = 'un'
      if (col.median <= pivot && row <= col.medianRow) { region = 'le'; leCount++ }
      else if (col.median >= pivot && row >= col.medianRow) { region = 'ge'; geCount++ }
      const isMedian = row === col.medianRow
      const isMoM = isMedian && ci === momRankIndex
      return { v, region, isMedian, isMoM }
    })
  })
  return { cols, leCount, geCount }
}

/**
 * Median-of-medians selection trace.
 * @param {number[]} values
 * @param {number} kInput  1-indexed order statistic to find.
 */
export function buildSelectTrace(values, kInput) {
  const n0 = values.length
  const k0 = Math.max(1, Math.min(kInput || 1, Math.max(1, n0)))

  const steps = []
  const nodes = {}
  let nodeAuto = 0
  let groupSorts = 0
  let partitions = 0
  let recursions = 0

  function makeNode(collection, k, depth, parentId, kind) {
    const id = nodeAuto++
    const node = {
      id, depth, parentId, kind, // kind: 'root' | 'medians' | 'recurse'
      k, size: collection.length,
      collection: collection.slice(),
      pivot: null, result: null,
      status: 'active', // active | medians-done | found | done | base
      children: [],
    }
    nodes[id] = node
    if (parentId !== null && nodes[parentId]) nodes[parentId].children.push(id)
    return node
  }

  function treeSnapshot() {
    const t = {}
    for (const nd of Object.values(nodes)) {
      t[nd.id] = { status: nd.status, pivot: nd.pivot, result: nd.result, k: nd.k, kind: nd.kind, size: nd.size }
    }
    return t
  }

  function push(node, extra) {
    steps.push({
      mode: 'select',
      view: 'collection',
      collection: node.collection.slice(),
      activeNode: node.id,
      k: node.k,
      pivot: null,
      grid: null,
      buckets: null,
      highlight: [], // indices within collection to highlight
      resultValue: null,
      phase: '',
      line: null,
      explanation: '',
      counters: { groupSorts, partitions, recursions, step: steps.length },
      treeStatus: treeSnapshot(),
      ...extra,
    })
  }

  function select(collection, k, depth, parentId, kind) {
    const node = makeNode(collection, k, depth, parentId, kind)
    recursions++

    push(node, {
      view: 'collection',
      phase: 'Call',
      line: SELECT_LINE.HEAD,
      explanation:
        `select(A, ${k}) on ${collection.length} value${collection.length === 1 ? '' : 's'}` +
        `${kind === 'medians' ? ' (these are the group medians)' : kind === 'recurse' ? ' (a partition slice)' : ''}` +
        ` — find the ${ordinal(k)} smallest.`,
    })

    // Base case: brute force on a small list.
    if (collection.length <= GROUP) {
      const sorted = [...collection].sort((a, b) => a - b)
      const result = sorted[k - 1]
      node.result = result
      node.status = 'base'
      push(node, {
        view: 'base',
        collection: sorted,
        highlight: [k - 1],
        resultValue: result,
        phase: 'Base case',
        line: SELECT_LINE.BASE,
        explanation:
          `Only ${collection.length} value${collection.length === 1 ? '' : 's'} (≤ 5): sort by brute force ` +
          `and read off the ${ordinal(k)} smallest = ${result}.`,
      })
      return result
    }

    // 1) Form groups of five.
    const groups = chunk(collection, GROUP)
    push(node, {
      view: 'grid',
      grid: { cols: groups.map((g, gi) => ({ values: g, median: null, medianRow: medianRowOf(g.length), origin: gi, label: null, cells: g.map((v) => ({ v, region: 'un', isMedian: false, isMoM: false })) })), leCount: 0, geCount: 0, sorted: false },
      phase: 'Group',
      line: SELECT_LINE.GROUPS,
      explanation: `Divide the ${collection.length} values into ⌈${collection.length}/5⌉ = ${groups.length} groups of five (the columns).`,
    })

    // 2) Sort each group, take its median.
    const groupsAsc = groups.map((g) => [...g].sort((a, b) => a - b))
    groupSorts += groups.length
    const medians = groupsAsc.map((g) => g[medianRowOf(g.length)])
    push(node, {
      view: 'grid',
      grid: gridSortedNoRegions(groupsAsc),
      phase: 'Medians',
      line: SELECT_LINE.MEDIANS,
      explanation: `Sort each group and take its middle value — the group medians are [${medians.join(', ')}].`,
    })

    // 3) median of medians via recursion.
    const momRank = Math.ceil(medians.length / 2)
    push(node, {
      view: 'medians',
      grid: gridSortedNoRegions(groupsAsc),
      medians: medians.slice(),
      phase: 'Median of medians',
      line: SELECT_LINE.MOM,
      explanation: `Recurse on the ${medians.length} medians to find THEIR median: select(B, ⌈${collection.length}/10⌉ = ${momRank}).`,
    })
    const pivot = select(medians, momRank, depth + 1, node.id, 'medians')
    node.pivot = pivot
    node.status = 'medians-done'

    // 4) Region guarantee shown on the grid.
    const momRankIndex = momRank - 1
    const grid = buildGrid(groupsAsc, pivot, momRankIndex)
    push(node, {
      view: 'grid',
      pivot,
      grid: { ...grid, sorted: true, regions: true },
      phase: 'Pivot chosen',
      line: SELECT_LINE.MOM,
      explanation:
        `Median of medians b = ${pivot}. Guaranteed: ≥ ${grid.leCount} values are ≤ b (green ≤) and ` +
        `≥ ${grid.geCount} are ≥ b (green ≥). So each side is at most ~7n/10 — a provably good pivot.`,
    })

    // 5) Partition A around b.
    const less = collection.filter((x) => x < pivot)
    const equal = collection.filter((x) => x === pivot)
    const greater = collection.filter((x) => x > pivot)
    partitions++
    const L = less.length
    const E = equal.length
    const G = greater.length
    push(node, {
      view: 'buckets',
      pivot,
      buckets: { less: less.slice(), equal: equal.slice(), greater: greater.slice() },
      phase: 'Partition',
      line: SELECT_LINE.PART,
      explanation: `Partition around b = ${pivot}: |A_less| = ${L} (< b), ${E} equal to b, |A_greater| = ${G} (> b).`,
    })

    // 6) Decide where the k-th smallest lives.
    if (k <= L) {
      push(node, {
        view: 'buckets',
        pivot,
        buckets: { less: less.slice(), equal: equal.slice(), greater: greater.slice() },
        highlightBucket: 'less',
        phase: 'Recurse · less',
        line: SELECT_LINE.LESS,
        explanation: `k = ${k} ≤ |A_less| = ${L}: the ${ordinal(k)} smallest is inside A_less. Recurse there.`,
      })
      const r = select(less, k, depth + 1, node.id, 'recurse')
      node.result = r
      node.status = 'done'
      push(node, { view: 'collection', pivot, resultValue: r, phase: 'Return', line: SELECT_LINE.LESS, explanation: `select returns ${r}.` })
      return r
    }
    if (k <= L + E) {
      node.result = pivot
      node.status = 'found'
      push(node, {
        view: 'buckets',
        pivot,
        buckets: { less: less.slice(), equal: equal.slice(), greater: greater.slice() },
        highlightBucket: 'equal',
        resultValue: pivot,
        phase: 'Found',
        line: SELECT_LINE.IFEQ,
        explanation: `|A_less| = ${L} < k ≤ ${L + E}: the pivot b = ${pivot} is exactly the ${ordinal(k)} smallest. Done.`,
      })
      return pivot
    }
    push(node, {
      view: 'buckets',
      pivot,
      buckets: { less: less.slice(), equal: equal.slice(), greater: greater.slice() },
      highlightBucket: 'greater',
      phase: 'Recurse · greater',
      line: SELECT_LINE.GREATER,
      explanation: `k = ${k} > ${L + E}: skip the ${L + E} values ≤ b and recurse into A_greater for the ${ordinal(k - L - E)} smallest.`,
    })
    const r = select(greater, k - L - E, depth + 1, node.id, 'recurse')
    node.result = r
    node.status = 'done'
    push(node, { view: 'collection', pivot, resultValue: r, phase: 'Return', line: SELECT_LINE.GREATER, explanation: `select returns ${r}.` })
    return r
  }

  function gridSortedNoRegions(groupsAsc) {
    const cols = groupsAsc.map((g, gi) => {
      const mRow = medianRowOf(g.length)
      return {
        values: g, median: g[mRow], medianRow: mRow, origin: gi, label: null,
        cells: g.map((v, row) => ({ v, region: 'un', isMedian: row === mRow, isMoM: false })),
      }
    })
    return { cols, leCount: 0, geCount: 0, sorted: true }
  }

  // Opening frame.
  steps.push({
    mode: 'select', view: 'collection', collection: values.slice(), activeNode: null, k: k0,
    pivot: null, grid: null, buckets: null, highlight: [], resultValue: null,
    phase: 'Start', line: null,
    explanation:
      n0 === 0 ? 'No values to select from.'
        : `Find the ${ordinal(k0)} smallest of ${n0} values using Median of Medians — a deterministic, linear-time pivot.`,
    counters: { groupSorts: 0, partitions: 0, recursions: 0, step: 0 },
    treeStatus: {},
  })

  const result = n0 > 0 ? select(values, k0, 0, null, 'root') : null

  steps.push({
    mode: 'select', view: 'result', collection: values.slice(), activeNode: 0, k: k0,
    pivot: null, grid: null, buckets: null, highlight: [], resultValue: result,
    phase: 'Result', line: null,
    explanation:
      n0 === 0 ? 'Nothing to return.'
        : `The ${ordinal(k0)} smallest value is ${result}. Median of Medians found it in linear time ` +
          `using ${recursions} select call${recursions === 1 ? '' : 's'}.`,
    counters: { groupSorts, partitions, recursions, step: steps.length },
    treeStatus: treeSnapshot(),
  })

  return { steps, nodes, rootId: n0 > 0 ? 0 : null, result, k: k0, stats: { recursions, partitions, groupSorts, totalSteps: steps.length } }
}

// Pure median-of-medians value (no tracing) — used as the pivot inside QS mode.
function medianOfMediansValue(arr) {
  if (arr.length <= GROUP) {
    const s = [...arr].sort((a, b) => a - b)
    return s[medianRowOf(s.length)]
  }
  const groups = chunk(arr, GROUP)
  const medians = groups.map((g) => {
    const s = [...g].sort((a, b) => a - b)
    return s[medianRowOf(s.length)]
  })
  return medianOfMediansValue(medians)
}

// First-level grid for the pivot panel shown during QS pivot selection.
function pivotGrid(sub) {
  const groupsAsc = chunk(sub, GROUP).map((g) => [...g].sort((a, b) => a - b))
  const medians = groupsAsc.map((g) => g[medianRowOf(g.length)])
  const pivot = medianOfMediansValue(sub)
  const momRank = Math.ceil(medians.length / 2)
  return { grid: buildGrid(groupsAsc, pivot, momRank - 1), pivot, medians }
}

/**
 * Quick Sort whose pivot at every call is the median-of-medians of the current
 * subarray — a deterministic O(n log n) Quicksort (the slides' motivation).
 * Frames keep the bar-friendly shape (array/ids/locked/p/r/pivotIndex/i/j/...).
 */
export function buildQuickSortMoMTrace(values) {
  const a = values.slice()
  const n = a.length
  const ids = a.map((_, i) => i)
  const steps = []
  const nodes = {}
  const locked = new Set()
  let nodeAuto = 0
  let comparisons = 0
  let swaps = 0
  let maxDepth = 0

  function makeNode(p, r, depth, parentId, side) {
    const id = nodeAuto++
    const node = {
      id, p, r, depth, parentId, side, size: r - p + 1,
      pivotIndex: null, pivotValue: null, isBase: p === r, status: 'active', children: [],
    }
    nodes[id] = node
    if (parentId !== null && nodes[parentId]) nodes[parentId].children.push(id)
    if (depth > maxDepth) maxDepth = depth
    return node
  }

  function treeSnapshot() {
    const t = {}
    for (const nd of Object.values(nodes)) {
      t[nd.id] = { status: nd.status, pivotIndex: nd.pivotIndex, pivotValue: nd.pivotValue }
    }
    return t
  }

  function push(extra) {
    steps.push({
      mode: 'qs',
      array: a.slice(), ids: ids.slice(), locked: [...locked],
      p: null, r: null, pivotIndex: null, i: null, j: null,
      compare: [], swap: [], placed: null,
      momGrid: null, pivotValue: null,
      activeNode: null, phase: '', line: null, explanation: '',
      counters: { comparisons, swaps, step: steps.length },
      treeStatus: treeSnapshot(),
      ...extra,
    })
  }

  function swap(x, y) {
    const tv = a[x]; a[x] = a[y]; a[y] = tv
    const ti = ids[x]; ids[x] = ids[y]; ids[y] = ti
  }

  push({
    phase: 'Start', line: null,
    explanation: n === 0 ? 'The array is empty.' :
      `Sort ${n} values with Quick Sort. Each call picks its pivot as the median of medians of its subarray — a guaranteed-good pivot.`,
  })

  function partition(p, r, node) {
    // choose pivot = median of medians of A[p..r]
    const sub = a.slice(p, r + 1)
    const { grid, pivot, medians } = pivotGrid(sub)
    push({
      p, r, activeNode: node.id, momGrid: grid, pivotValue: pivot,
      phase: 'Pivot · MoM', line: QS_LINE.PIVOT,
      explanation: `Choose the pivot for [${p}…${r}] as the median of medians = ${pivot} (group medians [${medians.join(', ')}]).`,
    })
    // move pivot value to A[r] (first occurrence within range)
    let pivIdx = -1
    for (let t = p; t <= r; t++) if (a[t] === pivot) { pivIdx = t; break }
    if (pivIdx !== r) {
      swap(pivIdx, r)
      if (pivIdx !== r) swaps++
    }
    push({
      p, r, pivotIndex: r, activeNode: node.id, swap: pivIdx !== r ? [pivIdx, r] : [],
      phase: 'Pivot · place', line: QS_LINE.PIVOT,
      explanation: `Move the pivot ${pivot} to the end of the subarray, then partition (Lomuto).`,
    })

    const x = a[r]
    let i = p - 1
    push({ p, r, pivotIndex: r, i, activeNode: node.id, phase: 'Init', line: QS_LINE.PART, explanation: `i = p − 1 = ${i}. Scan with j and grow the “≤ pivot” region.` })

    for (let j = p; j <= r - 1; j++) {
      comparisons++
      push({ p, r, pivotIndex: r, i, j, compare: [j], activeNode: node.id, phase: 'Compare', line: QS_LINE.PART, explanation: `Compare A[${j}] = ${a[j]} with pivot ${x}.` })
      if (a[j] <= x) {
        i++
        const self = i === j
        swap(i, j)
        if (!self) swaps++
        push({
          p, r, pivotIndex: r, i, j, swap: self ? [] : [i, j], activeNode: node.id,
          phase: 'Swap', line: QS_LINE.PART,
          explanation: self ? `A[${j}] = ${a[i]} ≤ ${x}: it stays; i = ${i}.` : `A[${j}] ≤ ${x}: i = ${i}, swap A[${i}] ↔ A[${j}].`,
        })
      } else {
        push({ p, r, pivotIndex: r, i, j, activeNode: node.id, phase: 'Skip', line: QS_LINE.PART, explanation: `A[${j}] = ${a[j]} > ${x}: leave it on the right.` })
      }
    }
    const q = i + 1
    const self = q === r
    swap(q, r)
    if (!self) swaps++
    locked.add(q)
    node.pivotIndex = q
    node.pivotValue = a[q]
    push({ p, r, pivotIndex: q, placed: q, activeNode: node.id, phase: 'Place pivot', line: QS_LINE.PART, explanation: `Pivot ${a[q]} lands at its final index ${q}. Left ≤ pivot, right > pivot.` })
    return q
  }

  function quicksort(p, r, depth, parentId, side) {
    if (p > r) {
      if (parentId !== null) {
        push({ activeNode: parentId, phase: 'Empty', line: side === 'L' ? QS_LINE.LEFT : QS_LINE.RIGHT, explanation: `The ${side === 'L' ? 'left' : 'right'} subarray is empty — already sorted.` })
      }
      return
    }
    const node = makeNode(p, r, depth, parentId, side)
    if (p === r) {
      node.status = 'base'; node.isBase = true; locked.add(p)
      push({ p, r, activeNode: node.id, placed: p, phase: 'Base case', line: QS_LINE.IF, explanation: `Single element A[${p}] = ${a[p]} is already sorted.` })
      return
    }
    push({ p, r, activeNode: node.id, phase: 'Expand ▼', line: QS_LINE.IF, explanation: `Expand node [${p}…${r}]: since p < r, choose a pivot (median of medians) and partition.` })
    const q = partition(p, r, node)
    node.status = 'split'
    push({ p, r, pivotIndex: q, activeNode: node.id, phase: 'Recurse left', line: QS_LINE.LEFT, explanation: `Go deeper into the left child QUICKSORT(${p}, ${q - 1}) — the values ≤ pivot.` })
    quicksort(p, q - 1, depth + 1, node.id, 'L')
    push({ p, r, pivotIndex: q, activeNode: node.id, phase: 'Recurse right', line: QS_LINE.RIGHT, explanation: `Go deeper into the right child QUICKSORT(${q + 1}, ${r}) — the values > pivot.` })
    quicksort(q + 1, r, depth + 1, node.id, 'R')
    node.status = 'done'
    push({ p, r, pivotIndex: q, activeNode: node.id, phase: 'Backtrack ▲', line: QS_LINE.RIGHT, explanation: `Backtrack ▲ — subarray [${p}…${r}] is fully sorted; return to the caller.` })
  }

  if (n > 0) quicksort(0, n - 1, 0, null, 'root')
  for (let k = 0; k < n; k++) locked.add(k)
  push({
    phase: 'Sorted', line: null,
    explanation: n === 0 ? 'Done.' :
      `Sorted all ${n} values. With median-of-medians pivots every split is balanced, so this Quicksort is a guaranteed O(n log n).`,
  })

  return { steps, nodes, rootId: n > 0 ? 0 : null, sorted: a.slice(), stats: { comparisons, swaps, maxDepth, totalSteps: steps.length } }
}

function ordinal(k) {
  const s = ['th', 'st', 'nd', 'rd']
  const v = k % 100
  return k + (s[(v - 20) % 10] || s[v] || s[0])
}
