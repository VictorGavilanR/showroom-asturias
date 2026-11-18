import { type FloorPlan, PLATE_VIEWBOX, type Unit, unitStatusFillClass } from '@/entities/unit'
import { cn } from '@/shared/lib/utils'

type FloorPlateProps = {
  plan: FloorPlan
  isUnitDimmed: (unit: Unit) => boolean
  hoveredUnitId: string | null
  onHoverUnit: (unitId: string | null) => void
  onSelectUnit: (unitId: string) => void
}

const toPoints = (shape: Unit['shape']) => shape.map(([x, y]) => `${x},${y}`).join(' ')

/**
 * Schematic floor plate. Units are pointer-interactive; keyboard and screen-reader
 * users get the same actions from the unit list, so the drawing is hidden from them.
 * Hover highlighting is mouse-only so a tap never leaves a sticky highlight.
 */
export function FloorPlate({
  plan,
  isUnitDimmed,
  hoveredUnitId,
  onHoverUnit,
  onSelectUnit,
}: FloorPlateProps) {
  const { x, y, width, height } = PLATE_VIEWBOX

  return (
    <svg
      aria-hidden="true"
      viewBox={`${x} ${y} ${width} ${height}`}
      className="h-auto w-full select-none"
    >
      {plan.commonAreas.map((area) => (
        <g key={area.id}>
          <polygon
            points={toPoints(area.shape)}
            className="fill-muted stroke-white"
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
          <text
            x={area.labelPoint[0]}
            y={area.labelPoint[1]}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-muted-foreground font-sans"
            fontSize={6.5}
          >
            {area.label}
          </text>
        </g>
      ))}

      {plan.units.map((unit) => {
        const isHovered = unit.id === hoveredUnitId
        const isDimmed = isUnitDimmed(unit)
        const fills = unitStatusFillClass[unit.status]
        const [labelX, labelY] = unit.labelPoint

        return (
          <g
            key={unit.id}
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse') onHoverUnit(unit.id)
            }}
            onPointerLeave={() => onHoverUnit(null)}
            onClick={() => onSelectUnit(unit.id)}
            className={cn(
              'cursor-pointer transition-opacity duration-300',
              isDimmed ? 'opacity-25' : 'opacity-100',
            )}
          >
            <polygon
              points={toPoints(unit.shape)}
              strokeWidth={isHovered ? 1.6 : 1.2}
              strokeLinejoin="round"
              className={cn(
                'transition-[fill,stroke] duration-300',
                isHovered ? cn(fills.active, 'stroke-primary') : cn(fills.idle, 'stroke-white'),
              )}
            />
            <text
              x={labelX}
              y={labelY - 3.5}
              textAnchor="middle"
              dominantBaseline="central"
              className="pointer-events-none fill-foreground font-heading font-semibold"
              fontSize={11}
            >
              {unit.code}
            </text>
            <text
              x={labelX}
              y={labelY + 6.5}
              textAnchor="middle"
              dominantBaseline="central"
              className="pointer-events-none fill-muted-foreground font-sans"
              fontSize={7.5}
            >
              {unit.typology.bedrooms}D · {unit.typology.bathrooms}B
            </text>
          </g>
        )
      })}
    </svg>
  )
}
