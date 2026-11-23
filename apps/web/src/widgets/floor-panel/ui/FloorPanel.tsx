import { type PointerEvent as ReactPointerEvent, useEffect, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'

import { type FloorNumber, floorLabel } from '@/entities/floor'
import {
  formatAvailable,
  getFloorPlan,
  IS_AVAILABILITY_DEMO,
  type Unit,
  unitStatusDotClass,
  unitStatusLabel,
  type UnitStatus,
} from '@/entities/unit'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui'

import { FloorPlate } from './FloorPlate'
import { UnitDetail } from './UnitDetail'
import { UnitList } from './UnitList'

type BedroomFilter = 'all' | 2 | 3

const bedroomFilters: { id: BedroomFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 2, label: '2 dorm.' },
  { id: 3, label: '3 dorm.' },
]

const statuses: UnitStatus[] = ['available', 'reserved', 'sold']

/**
 * Where the panel is a side panel, not a draggable bottom sheet: from Tailwind `md` up and
 * on landscape phones (`short`).
 */
const SIDE_PANEL_QUERY = '(min-width: 48rem), (max-height: 500px)'
/** Drag distance (px) past which releasing the sheet closes it. */
const CLOSE_DISTANCE = 100
/** Release speed (px/ms) past which a short flick also closes the sheet. */
const CLOSE_VELOCITY = 0.5

type DragStart = { pointerId: number; y: number; time: number }

type FloorPanelProps = {
  floor: FloorNumber
  onClose: () => void
  onOpenTour?: (unit: Unit) => void
  className?: string
  /** Controlled unit selection (e.g. synced with the aerial roof); internal when omitted. */
  selectedUnitId?: string | null
  onSelectedUnitChange?: (unitId: string | null) => void
  /** Controlled unit hover; internal when omitted. */
  hoveredUnitId?: string | null
  onHoveredUnitChange?: (unitId: string | null) => void
}

/**
 * Floor detail: interactive plate, bedroom filter and unit list, synced on hover.
 * Selecting a unit opens its detail in place. Mount it with `key={floor}` so the
 * view resets when the floor changes.
 *
 * Clicking outside closes it, except on elements marked with `data-floor-panel-safe`
 * (floor list, building floors), inside dialogs, and while any dialog is open.
 */
export function FloorPanel({
  floor,
  onClose,
  onOpenTour,
  className,
  selectedUnitId: controlledSelectedUnitId,
  onSelectedUnitChange,
  hoveredUnitId: controlledHoveredUnitId,
  onHoveredUnitChange,
}: FloorPanelProps) {
  const plan = getFloorPlan(floor)
  const [bedroomFilter, setBedroomFilter] = useState<BedroomFilter>('all')
  const [internalHoveredUnitId, setInternalHoveredUnitId] = useState<string | null>(null)
  const [internalSelectedUnitId, setInternalSelectedUnitId] = useState<string | null>(null)
  const hoveredUnitId =
    controlledHoveredUnitId !== undefined ? controlledHoveredUnitId : internalHoveredUnitId
  const selectedUnitId =
    controlledSelectedUnitId !== undefined ? controlledSelectedUnitId : internalSelectedUnitId
  const panelRef = useRef<HTMLElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Element)) return
      if (panelRef.current?.contains(target)) return
      if (target.closest('[data-floor-panel-safe], [role="dialog"]')) return
      // While a modal is open, outside clicks belong to it (e.g. its overlay closes it).
      if (document.querySelector('[role="dialog"][data-state="open"]')) return
      onCloseRef.current()
    }
    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [])

  const [dragOffset, setDragOffset] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const dragStartRef = useRef<DragStart | null>(null)

  /** Mobile bottom sheet: drag the handle/header down to close it. */
  const handleDragStart = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (window.matchMedia(SIDE_PANEL_QUERY).matches) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    if (event.target instanceof Element && event.target.closest('button')) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStartRef.current = { pointerId: event.pointerId, y: event.clientY, time: event.timeStamp }
    setIsDragging(true)
  }

  const handleDragMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current
    if (!start || start.pointerId !== event.pointerId) return
    setDragOffset(Math.max(0, event.clientY - start.y))
  }

  const handleDragEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current
    if (!start || start.pointerId !== event.pointerId) return
    dragStartRef.current = null
    setIsDragging(false)
    const distance = Math.max(0, event.clientY - start.y)
    const velocity = distance / Math.max(1, event.timeStamp - start.time)
    if (event.type === 'pointerup' && (distance > CLOSE_DISTANCE || velocity > CLOSE_VELOCITY)) {
      onClose()
      return
    }
    setDragOffset(0)
  }

  // Switching between the plan and a unit detail (from here or the roof) starts at the top.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [selectedUnitId])

  const showUnit = (unitId: string | null) => {
    setInternalSelectedUnitId(unitId)
    onSelectedUnitChange?.(unitId)
  }

  const hoverUnit = (unitId: string | null) => {
    setInternalHoveredUnitId(unitId)
    onHoveredUnitChange?.(unitId)
  }

  const matchesFilter = (unit: Unit) =>
    bedroomFilter === 'all' || unit.typology.bedrooms === bedroomFilter

  const visibleUnits = useMemo(
    () =>
      plan.units.filter(
        (unit) => bedroomFilter === 'all' || unit.typology.bedrooms === bedroomFilter,
      ),
    [plan, bedroomFilter],
  )
  const availableCount = plan.units.filter((unit) => unit.status === 'available').length
  const selectedUnit = plan.units.find((unit) => unit.id === selectedUnitId) ?? null

  return (
    <section
      ref={panelRef}
      aria-label={`Planta del ${floorLabel(floor)}`}
      className={cn(
        'glass glass-strong flex flex-col overflow-hidden rounded-t-2xl animate-in duration-500 fade-in slide-in-from-bottom-4 md:rounded-2xl md:slide-in-from-right-4 short:rounded-2xl short:slide-in-from-right-4',
        !isDragging && 'transition-transform duration-200 ease-out',
        className,
      )}
      style={dragOffset > 0 ? { transform: `translateY(${dragOffset}px)` } : undefined}
    >
      {/* Drag zone (mobile only): handle + header pull the sheet down to close it. */}
      <div
        onPointerDown={handleDragStart}
        onPointerMove={handleDragMove}
        onPointerUp={handleDragEnd}
        onPointerCancel={handleDragEnd}
        className="shrink-0 max-md:not-short:cursor-grab max-md:not-short:touch-none max-md:not-short:select-none"
      >
      <span aria-hidden="true" className="mx-auto mt-2 block h-1 w-10 rounded-full bg-muted-foreground/40 md:hidden short:hidden" />
      <header className="flex items-start justify-between gap-3 border-b border-white/60 px-5 pt-3 pb-4 md:pt-5 short:pt-3 short:pb-3">
        <div>
          <p className="text-caption font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Planta
          </p>
          <h2 className="font-heading text-2xl font-bold">{floorLabel(floor)}</h2>
          <p className="text-body-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{formatAvailable(availableCount)}</span>{' '}
            de {plan.units.length} departamentos
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-lg"
          onClick={onClose}
          aria-label="Cerrar planta"
          title="Cerrar planta"
          className="-mt-1 -mr-2 hover:bg-white/60"
        >
          <X />
        </Button>
      </header>
      </div>

      <div ref={scrollRef} className="scrollbar-thin min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4 safe-pb-4">
        {selectedUnit ? (
          <UnitDetail
            unit={selectedUnit}
            onBack={() => showUnit(null)}
            onOpenTour={onOpenTour}
          />
        ) : (
          <div className="flex flex-col gap-4 animate-in duration-300 fade-in">
            <div role="radiogroup" aria-label="Filtrar por dormitorios" className="flex gap-1 rounded-full bg-white/50 p-1 ring-1 ring-border">
              {bedroomFilters.map(({ id, label }) => {
                const isActive = bedroomFilter === id
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    onClick={() => setBedroomFilter(id)}
                    className={cn(
                      'h-11 flex-1 rounded-full text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                      isActive ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {label}
                  </button>
                )
              })}
            </div>

            <div className="rounded-xl bg-white/75 p-3 ring-1 ring-border">
              <FloorPlate
                plan={plan}
                isUnitDimmed={(unit) => !matchesFilter(unit)}
                hoveredUnitId={hoveredUnitId}
                onHoverUnit={hoverUnit}
                onSelectUnit={showUnit}
              />
              <ul className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1" aria-label="Leyenda">
                {statuses.map((status) => (
                  <li key={status} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span aria-hidden="true" className={cn('size-2.5 rounded-full', unitStatusDotClass[status])} />
                    {unitStatusLabel[status]}
                  </li>
                ))}
              </ul>
            </div>

            <p className="text-caption -mb-2 font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Departamentos
            </p>
            <UnitList
              units={visibleUnits}
              hoveredUnitId={hoveredUnitId}
              onHoverUnit={hoverUnit}
              onSelectUnit={showUnit}
            />

            {IS_AVAILABILITY_DEMO && (
              <p className="text-caption text-center text-muted-foreground">
                Disponibilidad referencial, sujeta a confirmación.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
