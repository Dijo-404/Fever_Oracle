import { cn } from '@/lib/utils'

export default function StatCard({ title, value, context, className = '' }) {
  return (
    <div className={cn("rounded-lg border bg-card p-5", className)}>
      <p className="text-sm text-muted-foreground">{title}</p>
      <p className="mt-2 text-3xl font-medium tabular-nums">{value}</p>
      {context && <p className="mt-1 text-xs text-faint">{context}</p>}
    </div>
  )
}
