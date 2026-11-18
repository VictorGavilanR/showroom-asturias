import { type ReactNode, useEffect, useState } from 'react'
import { X } from 'lucide-react'

import { cn } from '@/shared/lib/utils'

type FloatingHintProps = {
  children: ReactNode
  icon?: ReactNode
  /** Milliseconds before the hint hides itself. */
  duration?: number
  className?: string
}

/** Subtle, self-dismissing hint announced to screen readers. */
function FloatingHint({ children, icon, duration = 7000, className }: FloatingHintProps) {
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setIsVisible(false), duration)
    return () => window.clearTimeout(timeoutId)
  }, [duration])

  if (!isVisible) return null

  return (
    <div
      role="status"
      className={cn(
        'glass flex items-center gap-2 rounded-full py-1 pr-1 pl-4 text-sm text-foreground',
        'animate-in duration-500 fade-in slide-in-from-bottom-2',
        className,
      )}
    >
      {icon && <span className="text-muted-foreground [&_svg]:size-4">{icon}</span>}
      <span>{children}</span>
      <button
        type="button"
        onClick={() => setIsVisible(false)}
        aria-label="Cerrar aviso"
        className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-background hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <X className="size-3.5" />
      </button>
    </div>
  )
}

export { FloatingHint }
