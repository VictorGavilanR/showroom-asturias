import { useEffect, useId, useRef, useState } from 'react'

import { cn } from '@/shared/lib/utils'

import type { PanoramaRenderer } from '../lib/panorama-renderer'
import type { TourPlan } from '../model/tour-plans'
import { type TourSceneId, tourScenes } from '../model/tour-scenes'

const DEG = Math.PI / 180
/** Cone radius as a fraction of the visible plan width. */
const CONE_RADIUS = 0.2
/** Headings whose calibration disagrees more than this are not drawn. */
const MAX_HEADING_RESIDUAL_DEG = 45
const MAX_CONE_SPREAD_DEG = 170

/** SVG wedge from (cx, cy) pointing to `bearingDeg`, opening `spreadDeg`. */
function conePath(cx: number, cy: number, radius: number, bearingDeg: number, spreadDeg: number) {
  const half = Math.min(spreadDeg, MAX_CONE_SPREAD_DEG) / 2
  const edge = (deg: number) =>
    `${(cx + radius * Math.sin(deg * DEG)).toFixed(1)} ${(cy - radius * Math.cos(deg * DEG)).toFixed(1)}`
  return `M ${cx.toFixed(1)} ${cy.toFixed(1)} L ${edge(bearingDeg - half)} A ${radius.toFixed(1)} ${radius.toFixed(1)} 0 0 1 ${edge(bearingDeg + half)} Z`
}

/** Horizontal field of view, from the vertical FOV and the canvas aspect. */
function horizontalFov(renderer: PanoramaRenderer) {
  const { fovDeg } = renderer.getView()
  const { width, height } = renderer.getSize()
  const aspect = height > 0 ? width / height : 1
  return (2 * Math.atan(Math.tan((fovDeg * DEG) / 2) * aspect)) / DEG
}

type TourMapProps = {
  plan: TourPlan
  currentId: TourSceneId
  /** Scene whose panorama is on screen (lags `currentId` while loading). */
  viewSceneId: TourSceneId | null
  accessibleIds: ReadonlySet<TourSceneId>
  renderer: PanoramaRenderer | null
  onSelect: (id: TourSceneId) => void
}

/** Minimap: the typology plan, a dot per room and a cone showing where the camera looks. */
export function TourMap({
  plan,
  currentId,
  viewSceneId,
  accessibleIds,
  renderer,
  onSelect,
}: TourMapProps) {
  const [isOpen, setIsOpen] = useState(false)
  const panelId = useId()
  const gradientId = `tour-cone-${useId().replace(/[^\w-]/g, '')}`
  const coneRef = useRef<SVGPathElement>(null)

  const view = {
    x: (plan.crop.x / 100) * plan.width,
    y: (plan.crop.y / 100) * plan.height,
    width: (plan.crop.width / 100) * plan.width,
    height: (plan.crop.height / 100) * plan.height,
  }
  const viewPoint = viewSceneId ? plan.points[viewSceneId] : undefined
  const heading = viewSceneId ? plan.headings[viewSceneId] : undefined
  const reliableHeading =
    heading && heading.residualDeg <= MAX_HEADING_RESIDUAL_DEG ? heading : undefined
  const origin = viewPoint
    ? { x: (viewPoint.x / 100) * plan.width, y: (viewPoint.y / 100) * plan.height }
    : null
  const radius = view.width * CONE_RADIUS
  const originX = origin?.x
  const originY = origin?.y
  const offsetDeg = reliableHeading?.offsetDeg

  // The cone follows the camera every frame, outside React rendering.
  useEffect(() => {
    const cone = coneRef.current
    if (!renderer || !cone || originX === undefined || originY === undefined || offsetDeg === undefined)
      return
    const update = () => {
      const bearingDeg = offsetDeg + renderer.getView().yawDeg
      cone.setAttribute('d', conePath(originX, originY, radius, bearingDeg, horizontalFov(renderer)))
    }
    update()
    return renderer.addAfterFrameListener(update)
  }, [renderer, originX, originY, radius, offsetDeg])

  const placedScenes = tourScenes.flatMap((scene) => {
    const point = plan.points[scene.id]
    return point ? [{ scene, point }] : []
  })

  return (
    <div className="pointer-events-none flex flex-col items-end gap-2">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((current) => !current)}
        className="glass pointer-events-auto min-h-11 rounded-full px-4 text-xs font-semibold tracking-[0.22em] uppercase md:hidden"
      >
        Plano
      </button>

      <nav
        id={panelId}
        aria-label={`Plano de la tipología ${plan.typologyId}`}
        className={cn(
          'glass pointer-events-auto w-[min(280px,100%)] rounded-2xl p-2',
          isOpen ? 'block' : 'hidden md:block',
        )}
      >
        <div
          className="relative w-full overflow-hidden rounded-xl bg-[#f7f9fb]"
          style={{ aspectRatio: `${view.width.toFixed(1)} / ${view.height.toFixed(1)}` }}
        >
          <svg
            aria-hidden="true"
            viewBox={`${view.x.toFixed(1)} ${view.y.toFixed(1)} ${view.width.toFixed(1)} ${view.height.toFixed(1)}`}
            className="block h-full w-full"
          >
            <image href={plan.image} x={0} y={0} width={plan.width} height={plan.height} />
            {origin && reliableHeading && (
              <>
                <defs>
                  <radialGradient
                    id={gradientId}
                    gradientUnits="userSpaceOnUse"
                    cx={origin.x}
                    cy={origin.y}
                    r={radius}
                  >
                    <stop offset="0" stopColor="var(--brand-primary)" stopOpacity={0.75} />
                    <stop offset="1" stopColor="var(--brand-primary)" stopOpacity={0.18} />
                  </radialGradient>
                </defs>
                <path
                  ref={coneRef}
                  fill={`url(#${gradientId})`}
                  stroke="var(--brand-primary)"
                  strokeOpacity={0.7}
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              </>
            )}
          </svg>

          <ul className="absolute inset-0">
            {placedScenes.map(({ scene, point }) => {
              const isCurrent = scene.id === currentId
              const isAccessible = scene.isEnabled && !isCurrent && accessibleIds.has(scene.id)
              const label = !scene.isEnabled
                ? `${scene.title} (próximamente)`
                : isCurrent
                  ? `${scene.title} (ubicación actual)`
                  : isAccessible
                    ? `Ir a ${scene.title}`
                    : `${scene.title} (sin acceso directo desde aquí)`
              return (
                <li
                  key={scene.id}
                  className="absolute size-0"
                  style={{
                    left: `${(((point.x - plan.crop.x) / plan.crop.width) * 100).toFixed(2)}%`,
                    top: `${(((point.y - plan.crop.y) / plan.crop.height) * 100).toFixed(2)}%`,
                  }}
                >
                  <button
                    type="button"
                    aria-label={label}
                    title={label}
                    aria-current={isCurrent ? 'location' : undefined}
                    disabled={!isAccessible}
                    onClick={() => onSelect(scene.id)}
                    className={cn(
                      // The pseudo-element widens the hit area to 44px without changing the dot size.
                      "group absolute -top-3 -left-3 size-6 rounded-full outline-none before:absolute before:-inset-2.5 before:rounded-full before:content-[''] focus-visible:ring-2 focus-visible:ring-[#121830]",
                      isAccessible ? 'cursor-pointer' : 'cursor-default',
                    )}
                  >
                    <span
                      className={cn(
                        'absolute rounded-full transition-transform duration-150',
                        isCurrent
                          ? 'inset-1.5 border-2 border-white bg-[#121830] shadow-[0_0_0_1.5px_#121830]'
                          : isAccessible
                            ? 'inset-[7px] border-[1.5px] border-[#121830] bg-brand-secondary group-hover:scale-125'
                            : scene.isEnabled
                              ? 'inset-[7px] border-[1.5px] border-[#121830]/40 bg-white'
                              : 'inset-[7px] border-[1.5px] border-dashed border-[#121830]/75 bg-white/60',
                      )}
                    />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </nav>
    </div>
  )
}
