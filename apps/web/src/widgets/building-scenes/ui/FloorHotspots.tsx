import { type CSSProperties, useId } from 'react'

import { FLOOR_NUMBERS, type FloorNumber, floorLabel } from '@/entities/floor'
import { countAvailableUnits } from '@/entities/unit'
import { cn } from '@/shared/lib/utils'

import { FRONT_RENDER_SIZE, floorHotspots, floorTagAnchors } from '../model/floor-hotspots'

export type FloorSelection = {
  selectedFloor: FloorNumber | null
  hoveredFloor: FloorNumber | null
  onSelect: (floor: FloorNumber) => void
  onHover: (floor: FloorNumber | null) => void
}

type FloorHotspotsProps = FloorSelection & {
  isVisible: boolean
  /** Same box as the render, so the polygons sit exactly on it. */
  style: CSSProperties
}

/** Smooth ease-out used by every floor highlight transition. */
const EASE_OUT = 'ease-[cubic-bezier(0.22,1,0.36,1)]'

/** Minimum distance between the floor tag and the viewport edges, in px. */
const TAG_VIEWPORT_MARGIN = 12
/** Gap between the anchor and the tag when it flips to the left side, in px. */
const TAG_FLIP_GAP = 12

/**
 * Keeps the floor tag on screen: when it would overflow the right edge it flips to the
 * left of its anchor, clamped inside the viewport. Measured once per mount (the tag is
 * keyed by floor); the shift is converted back to local px because the stage is scaled.
 */
function keepTagInViewport(tag: HTMLSpanElement | null) {
  if (!tag) return
  const rect = tag.getBoundingClientRect()
  const maxRight = window.innerWidth - TAG_VIEWPORT_MARGIN
  if (rect.right <= maxRight) return
  const flippedLeft = rect.left - rect.width - TAG_FLIP_GAP
  const left = Math.max(TAG_VIEWPORT_MARGIN, Math.min(flippedLeft, maxRight - rect.width))
  const scale = tag.offsetWidth > 0 ? rect.width / tag.offsetWidth : 1
  tag.style.translate = `${(left - rect.left) / scale}px -50%`
}

/**
 * Clickable floor polygons over the front render.
 * - Hover (mouse only): light tint, thin outline and a tag beside the building.
 * - Selection (click or tap): stronger tint and a scrim that dims everything except that floor.
 * Keyboard users select floors from the floor list instead, so the polygons are
 * pointer-only and hidden from assistive tech.
 */
export function FloorHotspots({
  isVisible,
  style,
  selectedFloor,
  hoveredFloor,
  onSelect,
  onHover,
}: FloorHotspotsProps) {
  const maskId = `floor-focus-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  // The tag is only for hover: a selected floor is already named in the floor list.
  const taggedFloor = hoveredFloor !== null && hoveredFloor !== selectedFloor ? hoveredFloor : null
  const anchor = taggedFloor ? floorTagAnchors[taggedFloor] : null
  const { width, height } = FRONT_RENDER_SIZE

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
      <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 h-full w-full">
        <defs>
          <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={width} height={height}>
            <rect width={width} height={height} fill="white" />
            {selectedFloor && <polygon points={floorHotspots[selectedFloor]} fill="black" />}
          </mask>
        </defs>

        <rect
          width={width}
          height={height}
          mask={`url(#${maskId})`}
          className={cn(
            'fill-primary transition-opacity duration-700 ease-in-out',
            selectedFloor ? 'opacity-40' : 'opacity-0',
          )}
        />

        {FLOOR_NUMBERS.map((floor) => {
          const isSelected = floor === selectedFloor
          const isHovered = floor === hoveredFloor
          return (
            <polygon
              key={floor}
              points={floorHotspots[floor]}
              onClick={() => onSelect(floor)}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') onHover(floor)
              }}
              onPointerLeave={() => onHover(null)}
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              className={cn(
                'cursor-pointer stroke-white transition-[fill,stroke-width,stroke] duration-350',
                EASE_OUT,
                isVisible ? 'pointer-events-auto' : 'pointer-events-none',
                isSelected
                  ? 'fill-brand-secondary/42 stroke-white stroke-2'
                  : isHovered
                    ? 'fill-brand-secondary/28 stroke-white/85 stroke-[1.25]'
                    : 'fill-transparent stroke-transparent stroke-0',
              )}
            />
          )
        })}
      </svg>

      {anchor && taggedFloor && (
        <span
          key={taggedFloor}
          ref={keepTagInViewport}
          style={{ left: `${anchor.left}%`, top: `${anchor.top}%` }}
          className={cn(
            'glass glass-strong absolute -translate-y-1/2 animate-in rounded-full px-3 py-1 text-xs font-medium tracking-wider whitespace-nowrap text-foreground duration-350 fade-in',
            EASE_OUT,
          )}
        >
          {floorLabel(taggedFloor)} · {countAvailableUnits(taggedFloor)} disp.
        </span>
      )}
    </div>
  )
}
