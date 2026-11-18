import { cn } from '@/shared/lib/utils'

type CinematicBarsProps = {
  isVisible: boolean
  className?: string
}

const BAR_CLASSES =
  'absolute inset-x-0 h-[11%] bg-black transition-transform duration-1000 ease-[cubic-bezier(0.65,0,0.35,1)]'

/** Letterbox bars that slide in from the edges to frame a video like a film. */
function CinematicBars({ isVisible, className }: CinematicBarsProps) {
  return (
    <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0', className)}>
      <div className={cn(BAR_CLASSES, 'top-0', isVisible ? 'translate-y-0' : '-translate-y-full')} />
      <div className={cn(BAR_CLASSES, 'bottom-0', isVisible ? 'translate-y-0' : 'translate-y-full')} />
    </div>
  )
}

export { CinematicBars }
