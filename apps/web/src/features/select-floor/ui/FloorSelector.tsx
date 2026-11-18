import { FLOOR_NUMBERS, type FloorNumber, floorLabel } from '@/entities/floor'
import { cn } from '@/shared/lib/utils'

type FloorSelectorProps = {
  selectedFloor: FloorNumber | null
  hoveredFloor: FloorNumber | null
  onSelect: (floor: FloorNumber) => void
  onHover: (floor: FloorNumber | null) => void
  className?: string
}

/** Capsule floor list ordered like the building (top floor first), synced with the building hotspots. */
export function FloorSelector({
  selectedFloor,
  hoveredFloor,
  onSelect,
  onHover,
  className,
}: FloorSelectorProps) {
  const floorsTopDown = [...FLOOR_NUMBERS].reverse()

  return (
    <nav
      aria-label="Pisos"
      className={cn('glass flex flex-col items-center gap-1 rounded-full px-1.5 py-3', className)}
    >
      <p className="pb-1 text-[0.625rem] font-semibold tracking-[0.2em] text-muted-foreground uppercase">
        Pisos
      </p>
      {floorsTopDown.map((floor) => {
        const isSelected = floor === selectedFloor
        const isHovered = floor === hoveredFloor
        return (
          <button
            key={floor}
            type="button"
            aria-pressed={isSelected}
            aria-label={floorLabel(floor)}
            onClick={() => onSelect(floor)}
            onPointerEnter={() => onHover(floor)}
            onPointerLeave={() => onHover(null)}
            onFocus={() => onHover(floor)}
            onBlur={() => onHover(null)}
            className={cn(
              'flex size-10 items-center justify-center rounded-full font-heading text-sm font-medium transition-all outline-none',
              'focus-visible:ring-[3px] focus-visible:ring-ring/50',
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
