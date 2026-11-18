import './virtual-tour.css'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

import type { TypologyId } from '@/entities/unit'
import { FullscreenButton } from '@/features/toggle-fullscreen'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui'

import { loadPanorama, PanoramaRenderer } from '../lib/panorama-renderer'
import { useTourControls } from '../lib/use-tour-controls'
import { getTourPlan } from '../model/tour-plans'
import { TourMap } from './TourMap'
import {
  enabledLinks,
  enabledTourScenes,
  getTourScene,
  TOUR_NOTE,
  TOUR_START_SCENE,
  TOUR_TITLE,
  type TourLink,
  type TourSceneId,
  tourScenes,
} from '../model/tour-scenes'

const SCENE_TRANSITION_MS = 700
const CLOSE_ANIMATION_MS = 450
const HINT_DURATION_MS = 3000

type ViewTarget = { sceneId: TourSceneId; yawDeg: number; pitchDeg: number }

const targetFor = (sceneId: TourSceneId, viaLink?: TourLink): ViewTarget => {
  const scene = getTourScene(sceneId)
  return {
    sceneId,
    yawDeg: viaLink?.arrivalYawDeg ?? scene.initialYawDeg,
    pitchDeg: viaLink?.arrivalPitchDeg ?? scene.initialPitchDeg,
  }
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

type VirtualTourProps = {
  /** Context shown in the header, e.g. "Depto 35 · Tipología C1". */
  context?: string
  /** Typology whose plan is shown in the minimap. */
  typologyId?: TypologyId
  onClose: () => void
}

/**
 * Full-screen 360° tour. Drag (or use the arrow keys) to look around, scroll or pinch
 * to zoom, and move between rooms with the doorways, the room strip or the minimap.
 */
export function VirtualTour({ context, typologyId = 'C1', onClose }: VirtualTourProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const hotspotRefs = useRef<(HTMLButtonElement | null)[]>([])
  const [reducedMotion] = useState(prefersReducedMotion)
  const [renderer, setRenderer] = useState<PanoramaRenderer | null>(null)
  const [isUnsupported, setIsUnsupported] = useState(false)
  const [target, setTarget] = useState<ViewTarget>(() => targetFor(TOUR_START_SCENE))
  const [shownSceneId, setShownSceneId] = useState<TourSceneId | null>(null)
  const [failedSceneId, setFailedSceneId] = useState<TourSceneId | null>(null)
  const [isHintVisible, setIsHintVisible] = useState(true)
  const [isClosing, setIsClosing] = useState(false)

  const shownScene = shownSceneId ? getTourScene(shownSceneId) : null
  const shownLinks = shownScene ? enabledLinks(shownScene) : []
  const isLoading = target.sceneId !== shownSceneId && failedSceneId !== target.sceneId
  const hideHint = useCallback(() => setIsHintVisible(false), [])

  const controls = useTourControls({
    renderer,
    targetRef: canvasRef,
    verticalCoverageDeg: shownScene?.verticalCoverageDeg ?? 180,
    reducedMotion,
    onDragStart: hideHint,
  })

  const requestClose = useCallback(() => setIsClosing(true), [])

  // Create the WebGL renderer when the canvas mounts (callback ref with cleanup).
  const attachCanvas = useCallback((canvas: HTMLCanvasElement | null) => {
    canvasRef.current = canvas
    if (!canvas) return
    const instance = PanoramaRenderer.create(canvas)
    if (!instance) {
      setIsUnsupported(true)
      return
    }
    setRenderer(instance)
    return () => {
      instance.dispose()
      setRenderer(null)
    }
  }, [])

  useEffect(() => {
    if (!isClosing) return
    const timeoutId = window.setTimeout(onClose, reducedMotion ? 0 : CLOSE_ANIMATION_MS)
    return () => window.clearTimeout(timeoutId)
  }, [isClosing, onClose, reducedMotion])

  // Load the target room, crossfade into it and prefetch the rooms it links to.
  useEffect(() => {
    if (!renderer) return
    const scene = getTourScene(target.sceneId)
    let isCancelled = false
    loadPanorama(scene.image)
      .then((image) => {
        if (isCancelled) return
        const previousYaw = controls.getYaw()
        controls.setView(target.yawDeg, target.pitchDeg)
        renderer.setView({ yawDeg: target.yawDeg, pitchDeg: target.pitchDeg })
        renderer.setScene(image, scene.verticalCoverageDeg, {
          transitionMs: reducedMotion ? 0 : SCENE_TRANSITION_MS,
          previousYawDeg: previousYaw,
        })
        setShownSceneId(scene.id)
        for (const sceneLink of enabledLinks(scene)) {
          loadPanorama(getTourScene(sceneLink.to).image).catch(() => undefined)
        }
      })
      .catch(() => {
        if (!isCancelled) setFailedSceneId(scene.id)
      })
    return () => {
      isCancelled = true
    }
  }, [renderer, target, controls, reducedMotion])

  useEffect(() => {
    if (shownSceneId === null || !isHintVisible) return
    const timeoutId = window.setTimeout(hideHint, HINT_DURATION_MS)
    return () => window.clearTimeout(timeoutId)
  }, [shownSceneId, isHintVisible, hideHint])

  // Keep each doorway glued to its spot in the panorama, every frame.
  useEffect(() => {
    if (!renderer || !shownScene) return
    const links = enabledLinks(shownScene)
    const update = () => {
      links.forEach((sceneLink, index) => {
        const element = hotspotRefs.current[index]
        if (!element) return
        const point = renderer.project(sceneLink.yawDeg, sceneLink.pitchDeg)
        element.style.transform = `translate3d(${point.x.toFixed(1)}px, ${point.y.toFixed(1)}px, 0)`
        element.style.visibility = point.visible ? 'visible' : 'hidden'
      })
    }
    update()
    renderer.requestFrame()
    return renderer.addAfterFrameListener(update)
  }, [renderer, shownScene])

  // Modal behavior: make the page inert, focus the close button, restore focus on exit.
  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const root = document.getElementById('root')
    const wasInert = root?.inert ?? false
    if (root) root.inert = true
    closeButtonRef.current?.focus({ preventScroll: true })
    return () => {
      if (root) root.inert = wasInert
      if (previouslyFocused?.isConnected) previouslyFocused.focus({ preventScroll: true })
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      event.stopPropagation()
      if (event.key === 'Escape') {
        event.preventDefault()
        requestClose()
      } else if (controls.handleKeyDown(event)) {
        event.preventDefault()
        hideHint()
      }
    }
    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [controls, requestClose, hideHint])

  const goTo = (sceneId: TourSceneId, viaLink?: TourLink) => {
    if (!getTourScene(sceneId).isEnabled) return
    if (sceneId === target.sceneId && failedSceneId !== sceneId) return
    setFailedSceneId(null)
    setTarget(targetFor(sceneId, viaLink))
  }

  const currentScene = getTourScene(target.sceneId)
  const accessibleIds = new Set(enabledLinks(currentScene).map((sceneLink) => sceneLink.to))
  const position = enabledTourScenes.findIndex((scene) => scene.id === target.sceneId)
  const plan = getTourPlan(typologyId)

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={TOUR_TITLE}
      className={cn(
        'virtual-tour fixed inset-0 z-50 overflow-hidden bg-[#0d1222] font-sans',
        isClosing && 'is-closing',
        shownSceneId !== null && 'is-ready',
        isLoading && 'is-loading',
      )}
    >
      <canvas ref={attachCanvas} aria-hidden="true" className="tour-canvas absolute inset-0 block h-full w-full" />
      <div aria-hidden="true" className="tour-vignette pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="tour-progress pointer-events-none absolute inset-x-0 top-0 h-0.5 overflow-hidden" />

      {shownScene && !isUnsupported && (
        <div key={shownScene.id} className="tour-hotspots pointer-events-none absolute inset-0">
          {shownLinks.map((sceneLink, index) => {
            const destination = getTourScene(sceneLink.to)
            return (
              <button
                key={`${sceneLink.to}-${index}`}
                ref={(element) => {
                  hotspotRefs.current[index] = element
                }}
                type="button"
                aria-label={`Ir a ${destination.title}`}
                onClick={() => goTo(sceneLink.to, sceneLink)}
                className="tour-hotspot"
              >
                <span aria-hidden="true" className="tour-hotspot__ring">
                  <span className="tour-hotspot__pulse" />
                  <svg viewBox="0 0 16 16" width="16" height="16">
                    <path
                      d="M3.5 10 8 5.5 12.5 10"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span aria-hidden="true" className="tour-hotspot__label">
                  {destination.title}
                </span>
              </button>
            )
          })}
        </div>
      )}

      <header className="pointer-events-none absolute safe-inset-x-4 safe-top-4 flex items-start justify-between gap-4">
        <div className="glass pointer-events-auto flex min-w-0 flex-col gap-0.5 rounded-[22px] px-5 py-2.5">
          <span className="truncate font-heading text-lg leading-tight font-semibold">{TOUR_TITLE}</span>
          <span aria-live="polite" className="truncate text-sm font-medium tracking-wide text-brand-secondary">
            {currentScene.title}
            {position >= 0 && (
              <span className="ml-2 font-normal text-muted-foreground tabular-nums">
                <span className="sr-only">, ambiente </span>
                {position + 1}
                <span aria-hidden="true"> / </span>
                <span className="sr-only"> de </span>
                {enabledTourScenes.length}
              </span>
            )}
          </span>
          {context && (
            <span className="truncate text-xs tracking-[0.14em] text-muted-foreground uppercase">
              {context}
            </span>
          )}
        </div>
        <div className="pointer-events-auto flex shrink-0 gap-2.5">
          <FullscreenButton className="rounded-full" />
          <Button
            ref={closeButtonRef}
            variant="glass"
            size="icon-xl"
            onClick={requestClose}
            aria-label="Cerrar recorrido"
            title="Cerrar recorrido"
            className="rounded-full"
          >
            <X />
          </Button>
        </div>
      </header>

      {!isUnsupported && (
        <div className="pointer-events-none absolute top-20 safe-right-4 safe-left-4 short:hidden">
          <TourMap
            plan={plan}
            currentId={target.sceneId}
            viewSceneId={shownSceneId}
            accessibleIds={accessibleIds}
            renderer={renderer}
            onSelect={(id) =>
              goTo(
                id,
                enabledLinks(currentScene).find((sceneLink) => sceneLink.to === id),
              )
            }
          />
        </div>
      )}

      {isUnsupported ? (
        <p className="absolute top-1/2 left-1/2 w-[min(420px,calc(100%-2rem))] -translate-1/2 text-center font-heading text-xl">
          Tu navegador no permite mostrar el recorrido 360°.
        </p>
      ) : (
        <>
          <p
            role="status"
            className="tour-loading glass glass-strong pointer-events-none absolute top-1/2 left-1/2 flex -translate-1/2 items-center gap-2.5 rounded-full px-5 py-2.5 text-xs font-medium tracking-[0.22em] whitespace-nowrap uppercase"
          >
            {isLoading && (
              <>
                <span aria-hidden="true" className="tour-spinner size-3.5 shrink-0 rounded-full" />
                Cargando ambiente…
              </>
            )}
          </p>

          {failedSceneId === target.sceneId && (
            <p className="absolute top-1/2 left-1/2 w-[min(420px,calc(100%-2rem))] -translate-1/2 text-center font-heading text-xl">
              No fue posible cargar esta vista.
            </p>
          )}

          <p
            aria-hidden="true"
            className={cn(
              'tour-hint glass pointer-events-none absolute top-1/2 left-1/2 rounded-full py-2.5 pr-5 pl-[calc(1.25rem+0.32em)] text-xs font-medium tracking-[0.32em] whitespace-nowrap uppercase',
              isHintVisible && shownSceneId !== null && 'is-visible',
            )}
          >
            Arrastra para explorar
          </p>

          <div className="pointer-events-none absolute safe-inset-x-4 safe-bottom-4 flex flex-col items-center gap-3 short:gap-1.5">
            <nav aria-label="Ambientes del recorrido" className="pointer-events-auto max-w-full">
              <ul className="glass scrollbar-thin flex gap-2.5 overflow-x-auto overscroll-x-contain rounded-[18px] p-2.5 short:gap-1.5 short:p-1.5">
                {tourScenes.map((scene) => {
                  const isActive = scene.id === target.sceneId
                  return (
                    <li key={scene.id}>
                      <button
                        type="button"
                        aria-current={isActive ? 'true' : undefined}
                        disabled={!scene.isEnabled}
                        onClick={() => goTo(scene.id)}
                        className={cn(
                          'tour-thumb flex w-[124px] flex-col gap-1.5 rounded-xl p-1 short:w-auto text-left transition-colors outline-none hover:bg-white/5 focus-visible:ring-1 focus-visible:ring-brand-secondary disabled:opacity-55',
                          isActive && 'is-active',
                        )}
                      >
                        {scene.isEnabled ? (
                          <img
                            src={scene.thumb}
                            alt=""
                            width={116}
                            height={62}
                            loading="lazy"
                            decoding="async"
                            className="tour-thumb__image h-[62px] w-[116px] rounded-lg object-cover short:hidden"
                          />
                        ) : (
                          <span className="tour-thumb__image grid h-[62px] w-[116px] place-items-center rounded-lg text-xs tracking-[0.14em] text-muted-foreground uppercase outline-dashed short:hidden">
                            Próximamente
                          </span>
                        )}
                        <span
                          className={cn(
                            'truncate px-0.5 text-xs tracking-[0.14em] uppercase transition-colors short:px-2 short:py-1.5',
                            isActive ? 'text-foreground' : 'text-muted-foreground',
                          )}
                        >
                          {scene.title}
                          {!scene.isEnabled && <span className="sr-only"> (próximamente)</span>}
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </nav>
            <p className="text-center text-xs tracking-[0.14em] text-muted-foreground uppercase [text-shadow:0_1px_10px_rgb(13_18_34/0.6)] short:hidden">
              {TOUR_NOTE}
            </p>
          </div>
        </>
      )}
    </div>,
    document.body,
  )
}
