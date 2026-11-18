import { useEffect, useRef } from 'react'

import { FLOOR_NUMBERS, type FloorNumber, floorLabel } from '@/entities/floor'
import { cn } from '@/shared/lib/utils'

type FloorSelectorProps = {
  selectedFloor: FloorNumber | null
  hoveredFloor: FloorNumber | null
  onSelect: (floor: FloorNumber) => void
  onHover: (floor: FloorNumber | null) => void
  /** `horizontal` renders a swipeable strip, e.g. above the mobile floor sheet. */
  orientation?: 'vertical' | 'horizontal'
  className?: string
}

/**
 * Capsule floor list synced with the building hotspots.
 * Vertical: ordered like the building (top floor first); scrolls when its container is shorter
 * than the list and compacts itself on short viewports.
 * Horizontal: ground floor first, keeps the selected floor centred.
 */
export function FloorSelector({
  selectedFloor,
  hoveredFloor,
  onSelect,
  onHover,
  orientation = 'vertical',
  className,
}: FloorSelectorProps) {
  const isHorizontal = orientation === 'horizontal'
  const floors = isHorizontal ? FLOOR_NUMBERS : [...FLOOR_NUMBERS].reverse()
  const selectedRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isHorizontal) return
    selectedRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }, [isHorizontal, selectedFloor])

  return (
    <nav
      aria-label="Pisos"
      className={cn(
        'glass flex min-h-0 items-center gap-1 overscroll-contain rounded-full',
        isHorizontal
          ? 'scrollbar-none max-w-full overflow-x-auto overflow-y-hidden p-1.5'
          : 'scrollbar-thin max-h-full flex-col overflow-x-hidden overflow-y-auto px-1.5 py-3 short:py-1.5',
        className,
      )}
    >
      {!isHorizontal && (
        <p className="pb-1 text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase short:hidden">
          Pisos
        </p>
      )}
      {floors.map((floor) => {
        const isSelected = floor === selectedFloor
        const isHovered = floor === hoveredFloor
        return (
          <button
            key={floor}
            ref={isSelected ? selectedRef : undefined}
            type="button"
            aria-pressed={isSelected}
            aria-label={floorLabel(floor)}
            onClick={() => onSelect(floor)}
            onPointerEnter={(event) => event.pointerType === 'mouse' && onHover(floor)}
            onPointerLeave={() => onHover(null)}
            onFocus={() => onHover(floor)}
            onBlur={() => onHover(null)}
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-full font-heading text-sm font-medium transition-all outline-none',
              'focus-visible:ring-[3px] focus-visible:ring-ring/50',
              isHorizontal && 'size-11',
              isSelected
                ? 'bg-white text-foreground shadow-sm ring-1 ring-primary/15'
                : isHovered
                  ? 'bg-white/60 text-foreground'
                  : 'text-secondary-foreground/80 hover:bg-white/50',
            )}
          >
            {floor}
          </button>
        )
      })}
    </nav>
  )
}
