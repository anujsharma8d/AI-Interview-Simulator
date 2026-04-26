import clsx from 'clsx'

// Color-coded score badge based on value
export default function ScoreBadge({ score, size = 'md' }) {
  const color =
    score >= 8 ? 'text-emerald-400 bg-emerald-400/10 border-emerald-400/30' :
    score >= 6 ? 'text-brand-400 bg-brand-400/10 border-brand-400/30' :
    score >= 4 ? 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30' :
                 'text-red-400 bg-red-400/10 border-red-400/30'

  const sizeClass = size === 'lg' ? 'text-3xl font-bold px-4 py-2' : 'text-sm font-semibold px-2.5 py-1'

  return (
    <span className={clsx('inline-flex items-center rounded-xl border', color, sizeClass)}>
      {score.toFixed(1)}<span className={size === 'lg' ? 'text-lg ml-0.5' : 'text-xs ml-0.5'}>/10</span>
    </span>
  )
}
