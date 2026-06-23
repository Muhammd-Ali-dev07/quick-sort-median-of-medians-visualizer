// Curated sample arrays. Each highlights a distinct Quick Sort behaviour so a
// student can jump straight to an interesting case.
export const PRESETS = [
  { name: 'Slide example', note: '25 values · medians → 25', values: [3, 2, 5, 26, 11, 12, 47, 25, 56, 7, 34, 22, 15, 9, 1, 98, 45, 30, 28, 19, 10, 33, 70, 50, 60] },
  { name: 'Two groups', note: '10 values · 2 columns', values: [38, 27, 43, 3, 9, 82, 10, 19, 71, 56] },
  { name: 'Classic', note: 'mixed, balanced', values: [38, 27, 43, 3, 9, 82, 10] },
  { name: 'Reverse', note: 'descending input', values: [15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] },
  { name: 'Sorted', note: 'already ordered', values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
  { name: 'Duplicates', note: 'many equal keys', values: [5, 2, 5, 1, 5, 2, 1, 5, 3, 5, 2] },
  { name: 'Negatives', note: 'mixed signs', values: [4, -2, 7, -5, 0, 3, -1, 6, -8, 2, 9, -4] },
  { name: 'Tiny', note: 'base case ≤ 5', values: [9, 2, 7, 4] },
]

/**
 * Parse a free-form string of numbers (comma / space / newline separated).
 * Returns { values } on success or { error } describing the problem.
 */
export function parseValues(raw, { max = 16 } = {}) {
  const trimmed = (raw || '').trim()
  if (!trimmed) return { error: 'Type a few numbers, e.g. 38, 27, 43, 3, 9' }

  const tokens = trimmed.split(/[\s,]+/).filter(Boolean)
  const values = []
  for (const tok of tokens) {
    const num = Number(tok)
    if (!Number.isFinite(num)) return { error: `“${tok}” is not a number.` }
    if (!Number.isInteger(num)) return { error: `Use whole numbers — “${tok}” has a decimal.` }
    if (Math.abs(num) > 999) return { error: 'Keep values between −999 and 999 so bars stay readable.' }
    values.push(num)
  }
  if (values.length < 1) return { error: 'Enter at least one number.' }
  if (values.length > max) return { error: `That is ${values.length} values — the visualizer caps at ${max} to stay clear.` }
  return { values }
}

export const SIZE_MIN = 5
export const SIZE_MAX = 30

// A fresh random array of the requested size (values 1..99, mostly distinct).
export function randomArray(size = 25) {
  const n = Math.max(SIZE_MIN, Math.min(SIZE_MAX, size))
  const out = []
  const seen = new Set()
  let guard = 0
  while (out.length < n && guard < 5000) {
    guard++
    const v = Math.floor(Math.random() * 99) + 1
    if (seen.has(v) && Math.random() > 0.3) continue
    seen.add(v)
    out.push(v)
  }
  return out
}
