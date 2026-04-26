import clsx from 'clsx'

const sizes = {
  sm: 'w-4 h-4 border-2',
  md: 'w-6 h-6 border-2',
  lg: 'w-10 h-10 border-3',
}

export default function LoadingSpinner({ size = 'md', className = '' }) {
  return (
    <div
      className={clsx(
        'rounded-full border-gray-700 border-t-brand-500 animate-spin',
        sizes[size],
        className
      )}
      role="status"
      aria-label="Loading"
    />
  )
}
