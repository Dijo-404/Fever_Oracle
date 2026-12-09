export default function LoadingSpinner({ className = '' }) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div role="status" aria-label="Loading" className="h-5 w-5 animate-spin rounded-full border-2 border-border border-t-foreground"></div>
    </div>
  )
}
