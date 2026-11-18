import { ChevronRight } from 'lucide-react'

import { formatArea, type Unit, UnitStatusBadge } from '@/entities/unit'
import { cn } from '@/shared/lib/utils'

type UnitListProps = {
  units: readonly Unit[]
  hoveredUnitId: string | null
  onHoverUnit: (unitId: string | null) => void
  onSelectUnit: (unitId: string) => void
}

export function UnitList({ units, hoveredUnitId, onHoverUnit, onSelectUnit }: UnitListProps) {
  if (units.length === 0) {
    return (
      <p className="text-body-sm px-2 py-6 text-center text-muted-foreground">
        No hay departamentos con este filtro en este piso.
      </p>
    )
  }

  return (
    <ul className="flex flex-col gap-1">
      {units.map((unit) => (
        <li key={unit.id}>
          <button
            type="button"
            onClick={() => onSelectUnit(unit.id)}
            onPointerEnter={() => onHoverUnit(unit.id)}
            onPointerLeave={() => onHoverUnit(null)}
            onFocus={() => onHoverUnit(unit.id)}
            onBlur={() => onHoverUnit(null)}
            className={cn(
              'group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors outline-none',
              'focus-visible:ring-[3px] focus-visible:ring-ring/50',
              unit.id === hoveredUnitId ? 'bg-white/80' : 'hover:bg-white/60',
            )}
          >
            <span className="flex size-11 shrink-0 flex-col items-center justify-center rounded-lg bg-white/80 ring-1 ring-border">
              <span className="font-heading text-sm leading-none font-bold text-foreground">
                {unit.code}
              </span>
              <span className="mt-0.5 text-[0.625rem] leading-none text-muted-foreground">
                {unit.typology.id}
              </span>
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-sm font-medium text-foreground">
                {unit.typology.bedrooms} dorm. · {unit.typology.bathrooms}{' '}
                {unit.typology.bathrooms === 1 ? 'baño' : 'baños'}
              </span>
              <span className="text-caption text-muted-foreground">
                {formatArea(unit.typology.totalAreaM2)} totales
              </span>
            </span>
            <UnitStatusBadge status={unit.status} />
            <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </button>
        </li>
      ))}
    </ul>
  )
}
