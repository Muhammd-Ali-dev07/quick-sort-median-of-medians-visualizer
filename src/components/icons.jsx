// Minimal inline icon set (stroke-based, 16px grid).
const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

export const IconPlay = () => (
  <svg {...base}><path d="M7 5l12 7-12 7V5z" fill="currentColor" stroke="none" /></svg>
)
export const IconPause = () => (
  <svg {...base}><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none" /><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" stroke="none" /></svg>
)
export const IconStepF = () => (
  <svg {...base}><path d="M6 5l9 7-9 7V5z" fill="currentColor" stroke="none" /><line x1="18" y1="5" x2="18" y2="19" /></svg>
)
export const IconStepB = () => (
  <svg {...base}><path d="M18 5l-9 7 9 7V5z" fill="currentColor" stroke="none" /><line x1="6" y1="5" x2="6" y2="19" /></svg>
)
export const IconStart = () => (
  <svg {...base}><line x1="6" y1="5" x2="6" y2="19" /><path d="M20 5l-9 7 9 7V5z" fill="currentColor" stroke="none" /></svg>
)
export const IconEnd = () => (
  <svg {...base}><path d="M4 5l9 7-9 7V5z" fill="currentColor" stroke="none" /><line x1="18" y1="5" x2="18" y2="19" /></svg>
)
export const IconRestart = () => (
  <svg {...base}><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v4h4" /></svg>
)
export const IconShuffle = () => (
  <svg {...base}><path d="M16 3h5v5" /><path d="M4 20L21 3" /><path d="M21 16v5h-5" /><path d="M15 15l6 6" /><path d="M4 4l5 5" /></svg>
)
export const IconDice = () => (
  <svg {...base}><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" stroke="none" /><circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" /></svg>
)
