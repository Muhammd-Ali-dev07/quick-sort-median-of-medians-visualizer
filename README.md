# Quick Sort × Median of Medians — Visualizer

An interactive, step-by-step visualizer for the **Median of Medians** partition
strategy and its use as a **deterministic pivot in Quick Sort**, built with
**React + Vite** for **ITU Algorithms — Lecture 10 (Sorting)** (slides 14–24).

The screen is split into two synchronized windows for teaching and screen
recording: the **algorithm** on the left (animated bars / the groups-of-five
grid) and the **recursion tree** growing beside it on the right.

---

## 🚀 Quick start

You need **[Node.js](https://nodejs.org) 18 or newer** (includes `npm`).

```bash
# 1. install dependencies
npm install

# 2. start the dev server
npm run dev
```

Vite prints a local URL — open it in your browser:

```
➜  Local:   http://localhost:5173/
```

That's it. Press **Play** (or the **Space** bar) to watch it run.

> Production build (optional): `npm run build` then `npm run preview`.

---

## 🎮 How to use

- **Play / Pause** (`Space`), **Step** forward/back (`← / →`), **Jump** to start/end
  (`Home / End`), **Restart** (`R`), a draggable **timeline**, and a **speed** slider.
- **Algorithm switch** (bottom panel):
  - **Quick Sort × MoM** — animated bars; every pivot is the median of medians.
  - **Median of Medians** — the `select(A, k)` selection algorithm on its own.
- **Array size** slider (5–30, default 25) and a **Random** button to generate a
  fresh array, plus **Custom values**, **Shuffle / Reverse**, and **presets**
  (including the lecture's 25-value example).
- **k selector** (Median of Medians mode) to find any k-th smallest, or the median.
- A **side panel** shows the current **operation**, **pivot value**, **comparisons**,
  **swaps**, **recursion depth**, and a plain-language explanation of each step.

---

## 🧠 What it shows

### Quick Sort × Median of Medians
Quicksort where the pivot at **every** call is the median of medians of its
subarray. The bars show the Lomuto partition (comparisons, swaps, the `i/j`
pointers, partition boundary, and locked-in-place elements). An overlay grid
shows **how** the pivot was chosen: the subarray split into **groups of five**,
each group sorted, **group medians ringed**, and the **median of medians** in
gold. The recursion tree records each **Expand ▼** (node expansion) and
**Backtrack ▲** (return). Because the pivot is always good, every split is
balanced — a guaranteed **O(n log n)** sort.

### Median of Medians — `select(A, k)`
The deterministic linear-time selection that finds the **k-th smallest**:

1. Divide into **groups of five** (the grid columns).
2. Sort each group, take its **median**.
3. Recursively find the **median of those medians** — the pivot `b` (a dashed
   child in the recursion tree).
4. Shade the **guaranteed regions**: at least ~3n/10 values are `≤ b` and ~3n/10
   are `≥ b`, so each side is ≤ ~7n/10 — a provably good pivot.
   (`T(n) = T(n/5) + T(7n/10) + O(n) → O(n)`.)
5. **Partition** into `A_less / b / A_greater` and recurse into the side that
   holds the k-th smallest.

This reproduces the lecture's worked example exactly: 25 values whose group
medians are `[5, 25, 15, 30, 50]`, median of medians **25**, which is the median
(13th smallest) of the set.

---

## ✨ Features

- Faithful, **verified** algorithms — `select` returns the true k-th order
  statistic for every k; Quick Sort × MoM sorts correctly with stable element
  identity (300+ engine assertions, validated against reference implementations).
- Reliable playback via **precomputed animation frames** (exact step
  forward *and* backward).
- Highlighted **pseudocode** for both modes, kept in sync with the animation.
- Polished, responsive **dark theme**; smooth animations; clear color legend;
  keyboard support; reduced-motion respected.
- Handles duplicates, negatives, all-equal inputs, and small base cases (≤ 5).

---

## 📁 Project structure

```
src/
  engine/mom.js          select() + Quick-Sort×MoM trace engines + tree layout
  components/
    SelectStage.jsx      groups-of-5 grid, medians, guaranteed regions, buckets
    Stage.jsx            bars + Lomuto partition + MoM pivot overlay
    RecursionTree.jsx    select() / QUICKSORT recursion trees (expand + backtrack)
    Controls.jsx         transport, timeline, speed
    InputPanel.jsx       mode switch, size slider, random, custom input, k, presets
    Pseudocode.jsx       highlighted pseudocode for both modes
  App.jsx                layout + playback state
  index.css              design system
```

## 🛠 Tech

React 18, Vite 5. No UI framework — a hand-built design system in plain CSS.

## 📚 Reference

CLRS *Introduction to Algorithms* — Medians and Order Statistics
(median-of-medians selection) and Quicksort; ITU Algorithms 2026, Lecture 10 —
Sorting (slides 14–24, included as `Algo-ITU-2026 Lecture 10 - Sorting.pdf`).
