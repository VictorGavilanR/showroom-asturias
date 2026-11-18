import type { CSSProperties } from 'react'
import { ArrowRight } from 'lucide-react'

import { getFloorPlan, unitStatusFillClass } from '@/entities/unit'
import { cn } from '@/shared/lib/utils'

import type { FloorSelection } from './FloorHotspots'

import {
  AERIAL_RENDER_SIZE,
  AERIAL_SLOT_POSITIONS,
  aerialPickFloorAnchor,
  aerialSlotPoints,
  aerialSlots,
} from '../model/aerial-hotspots'

/** Unit selection shared between the roof zones and the floor panel. */
export type UnitSelection = {
  selectedUnitId: string | null
  hoveredUnitId: string | null
  onSelectUnit: (unitId: string) => void
  onHoverUnit: (unitId: string | null) => void
}

type AerialHotspotsProps = FloorSelection &
  Partial<UnitSelection> & {
    isVisible: boolean
    /** Same box as the render, so the zones sit exactly on it. */
    style: CSSProperties
    /** On-screen px per render px, so the unit codes can be enlarged when the roof is small. */
    pixelScale?: number
  }

/** Smooth ease-out used by every zone highlight transition. */
const EASE_OUT = 'ease-[cubic-bezier(0.22,1,0.36,1)]'

/** Unit code size at full scale, in render px. */
const LABEL_FONT_SIZE = 26
/** Smallest on-screen size of the unit codes, in px. */
const MIN_LABEL_SCREEN_SIZE = 11

/** Minimum distance between the unit tooltip and the viewport edges, in px. */
const TOOLTIP_VIEWPORT_MARGIN = 12

/**
 * Keeps the unit tooltip on screen: shifted horizontally inside the viewport and moved
 * below its anchor when it would overflow the top. Measured once per mount (keyed by
 * unit); the shift is converted back to local px because the stage is scaled.
 */
function keepTooltipInViewport(tooltip: HTMLSpanElement | null) {
  if (!tooltip) return
  const rect = tooltip.getBoundingClientRect()
  const maxRight = window.innerWidth - TOOLTIP_VIEWPORT_MARGIN
  const shiftX =
    rect.left < TOOLTIP_VIEWPORT_MARGIN
      ? TOOLTIP_VIEWPORT_MARGIN - rect.left
      : Math.min(0, maxRight - rect.right)
  const flipY = rect.top < TOOLTIP_VIEWPORT_MARGIN
  if (shiftX === 0 && !flipY) return
  const scale = tooltip.offsetWidth > 0 ? rect.width / tooltip.offsetWidth : 1
  tooltip.style.translate = `calc(-50% + ${shiftX / scale}px) ${flipY ? '1.25rem' : 'calc(-100% - 1.25rem)'}`
}

/**
 * Unit zones over the top-down roof render. Every floor stacks under the roof, so the
 * floor is picked from the floor list and the roof then shows that floor's units.
 * - No floor: dashed slot outlines and a pill pointing to the floor list.
 * - Floor selected: a tint per unit status; hover (mouse only) or selection strengthens
 *   one zone and dims the rest. Click or tap opens the unit in the floor panel.
 * Keyboard users pick units from the panel list, so the zones are pointer-only and
 * hidden from assistive tech.
 */
export function AerialHotspots({
  isVisible,
  style,
  selectedFloor,
  selectedUnitId = null,
  hoveredUnitId = null,
  onSelectUnit,
  onHoverUnit,
  pixelScale = 1,
}: AerialHotspotsProps) {
  const { width, height } = AERIAL_RENDER_SIZE
  // Never smaller than today's size; larger only when the roof is shown shrunk.
  const labelFontSize =
    pixelScale > 0
      ? Math.max(LABEL_FONT_SIZE, MIN_LABEL_SCREEN_SIZE / pixelScale)
      : LABEL_FONT_SIZE
  const plan = selectedFloor ? getFloorPlan(selectedFloor) : null
  const focusedUnitId = hoveredUnitId ?? selectedUnitId
  const occupiedPositions = new Set(plan?.units.map((unit) => unit.position))
  // Hover comes from a roof zone (mouse only) or from the panel list.
  const hoveredUnit = plan?.units.find((unit) => unit.id === hoveredUnitId) ?? null
  const tooltipPoint = hoveredUnit ? aerialSlots[hoveredUnit.position].labelPoint : null

  return (
    <div
      aria-hidden="true"
      data-floor-panel-safe
      style={{ ...style, aspectRatio: `${width} / ${height}` }}
      className={cn(
        'pointer-events-none absolute transition-opacity duration-700',
        isVisible ? 'opacity-100 delay-700' : 'opacity-0',
      )}
    >
      <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 h-full w-full select-none">
        {!plan &&
          AERIAL_SLOT_POSITIONS.map((position) => (
            <polygon
              key={position}
              points={aerialSlotPoints(position)}
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              strokeDasharray="6 5"
              className="fill-transparent stroke-white/75 stroke-[1.25]"
            />
          ))}

        {plan &&
          AERIAL_SLOT_POSITIONS.filter((position) => !occupiedPositions.has(position)).map(
            (position) => (
              // Common area (floor 1 access hall): shown, never interactive.
              <polygon
                key={position}
                points={aerialSlotPoints(position)}
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
                strokeDasharray="6 5"
                className="fill-muted/30 stroke-white/70 stroke-[1.25]"
              />
            ),
          )}

        {plan?.units.map((unit) => {
          const isFocused = unit.id === focusedUnitId
          const isDimmed = focusedUnitId !== null && !isFocused
          const fills = unitStatusFillClass[unit.status]
          const [labelX, labelY] = aerialSlots[unit.position].labelPoint

          return (
            <g
              key={unit.id}
              onClick={() => onSelectUnit?.(unit.id)}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') onHoverUnit?.(unit.id)
              }}
              onPointerLeave={() => onHoverUnit?.(null)}
              className={cn(
                'cursor-pointer transition-opacity duration-350',
                EASE_OUT,
                isVisible ? 'pointer-events-auto' : 'pointer-events-none',
                isDimmed ? 'opacity-55' : 'opacity-100',
              )}
            >
              <polygon
                points={aerialSlotPoints(unit.position)}
                vectorEffect="non-scaling-stroke"
                strokeLinejoin="round"
                className={cn(
                  'stroke-white transition-[fill,stroke-width] duration-350',
                  EASE_OUT,
                  isFocused ? cn(fills.active, 'stroke-2') : cn(fills.idle, 'stroke-[1.25]'),
                )}
              />
              <text
                x={labelX}
                y={labelY}
                textAnchor="middle"
                dominantBaseline="central"
                paintOrder="stroke"
                strokeWidth={(3 * labelFontSize) / LABEL_FONT_SIZE}
                strokeLinejoin="round"
                className="pointer-events-none fill-white/90 stroke-primary/30 font-heading font-medium"
                fontSize={labelFontSize}
              >
                {unit.code}
              </text>
            </g>
          )
        })}
      </svg>

      {hoveredUnit && tooltipPoint && (
        <span
          key={hoveredUnit.id}
          ref={keepTooltipInViewport}
          style={{
            left: `${(tooltipPoint[0] / width) * 100}%`,
            top: `${(tooltipPoint[1] / height) * 100}%`,
          }}
          className={cn(
            'glass glass-strong absolute -translate-x-1/2 -translate-y-[calc(100%+1.25rem)] animate-in rounded-full px-3 py-1 text-xs font-medium tracking-wider whitespace-nowrap text-foreground duration-350 fade-in',
            EASE_OUT,
          )}
        >
          Depto {hoveredUnit.code} · {hoveredUnit.typology.id} ·{' '}
          {hoveredUnit.typology.bedrooms}D/{hoveredUnit.typology.bathrooms}B
        </span>
      )}

      {!plan && (
        // Points to the floor list; below md the roof edge is off screen, so it is hidden.
        <span
          style={{ left: `${aerialPickFloorAnchor.left}%`, top: `${aerialPickFloorAnchor.top}%` }}
          className={cn(
            'glass glass-strong absolute flex -translate-x-full -translate-y-1/2 animate-in items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium tracking-wider whitespace-nowrap text-foreground duration-350 fade-in max-md:hidden',
            EASE_OUT,
          )}
        >
          Elige un piso
          <ArrowRight className="size-3.5" />
        </span>
      )}
    </div>
  )
}
