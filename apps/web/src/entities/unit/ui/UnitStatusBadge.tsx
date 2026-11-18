import { cn } from '@/shared/lib/utils'

import { unitStatusLabel } from '../lib/format'
import { unitStatusDotClass } from '../lib/status-styles'
import type { UnitStatus } from '../model/types'

type UnitStatusBadgeProps = {
  status: UnitStatus
  className?: string
}

export function UnitStatusBadge({ status, className }: UnitStatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-foreground ring-1 ring-border',
        status === 'sold' && 'text-muted-foreground',
        className,
      )}
    >
      <span aria-hidden="true" className={cn('size-2 rounded-full', unitStatusDotClass[status])} />
      {unitStatusLabel[status]}
    </span>
  )
}
