import { cn } from '@/lib/utils'

// Heat scale: the one place risk and severity get color
const HEAT = {
  low: 'bg-heat-low/10 text-heat-low',
  medium: 'bg-heat-medium/10 text-heat-medium',
  high: 'bg-heat-high/10 text-heat-high',
  critical: 'bg-heat-critical/10 text-heat-critical',
}

export default function RiskBadge({ level, className = '' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium capitalize',
        HEAT[level?.toLowerCase()] || 'bg-secondary text-muted-foreground',
        className
      )}
    >
      {level}
    </span>
  )
}
