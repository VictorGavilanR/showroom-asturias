import {
  type CSSProperties,
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react'

import type { SceneId } from '@/features/switch-scene'
import { cn } from '@/shared/lib/utils'
import { BackgroundVideo, CinematicBars } from '@/shared/ui'

import { AerialHotspots, type UnitSelection } from './AerialHotspots'
import { FloorHotspots, type FloorSelection } from './FloorHotspots'

import { AERIAL_RENDER_SIZE, AERIAL_SUBJECT_BOUNDS } from '../model/aerial-hotspots'
import {
  FRONT_RENDER_SIZE,
  FRONT_SUBJECT_BOUNDS,
  floorSubjectBounds,
} from '../model/floor-hotspots'
import {
  type FocusArea,
  type LayerRect,
  type ReframeFocus,
  type SubjectBounds,
  IDENTITY_REFRAME,
  type Reframe,
  reframeTransform,
  type ScenesLayout,
} from '../model/reframe'
import {
  type NightDirection,
  nightVideos,
  type SceneTransition,
  type StageZoom,
  sceneTransitions,
  type TransitionId,
  transitionToScene,
} from '../model/scene-media'

/** Duration of the render crossfade and stage zoom, which start once the video has fully ended. */
const CROSSFADE_MS = 1200

/** Fade between the day/night timelapse and the renders once the clip ends. */
const NIGHT_FADE_MS = 1000

/**
 * Day/night timelapse over the front render:
 * - `playing`: the clip runs; the night render stays hidden.
 * - `settling`: the clip ended and is crossfading into the target render.
 */
type NightTransition = { direction: NightDirection; phase: 'playing' | 'settling' }

const NIGHT_DIRECTIONS = Object.keys(nightVideos) as NightDirection[]

const TRANSITION_IDS = Object.keys(sceneTransitions) as TransitionId[]

/**
 * - `priming`: visible at `startZoom`, matching the previous scene, before the video plays.
 * - `playing`: video running while the stage eases back to scale 1.
 * - `revealed`: render shown at the reveal zoom.
 */
type StageState = 'hidden' | 'priming' | 'playing' | 'revealed'

type Stages = Record<TransitionId, StageState>

const initialStages = Object.fromEntries(TRANSITION_IDS.map((id) => [id, 'hidden'])) as Stages

const IDENTITY_ZOOM: StageZoom = { scale: 1, origin: '50% 50%' }

function stageZoom(state: StageState, zoom: StageZoom, startZoom?: StageZoom): StageZoom {
  if (state === 'revealed') return zoom
  if (state === 'priming') return startZoom ?? IDENTITY_ZOOM
  // While playing, keep the start origin so the zoom eases back around the same point.
  return { scale: 1, origin: startZoom?.origin ?? zoom.origin }
}

/** Width / height of each scene's render, used to place it before it has loaded. */
const renderAspect: Record<SceneId, number> = {
  front: FRONT_RENDER_SIZE.width / FRONT_RENDER_SIZE.height,
  aerial: AERIAL_RENDER_SIZE.width / AERIAL_RENDER_SIZE.height,
}

/** The building inside each scene's render, kept fully visible when the render is reframed. */
const subjectBounds: Record<SceneId, SubjectBounds> = {
  front: FRONT_SUBJECT_BOUNDS,
  aerial: AERIAL_SUBJECT_BOUNDS,
}

/**
 * Smallest scale of the front render on phones with a floor open: it fills the free
 * width, so the facade stays legible even when the area above the sheet is very short.
 */
const COMPACT_FRONT_MIN_SCALE = 0.45

/** On-screen soft edge (px) of a reframed render, blending it into the blurred backdrop. */
const RENDER_FEATHER = 40

/** Linear mask fading `size` px in at both ends of the element along `direction`. */
function featherMask(direction: 'right' | 'bottom', size: number): CSSProperties {
  const mask = `linear-gradient(to ${direction}, transparent, black ${size}px, black calc(100% - ${size}px), transparent)`
  return { maskImage: mask, WebkitMaskImage: mask }
}

type RenderClip = {
  box: CSSProperties
  horizontal: CSSProperties
  vertical: CSSProperties
  stage: CSSProperties
}

const UNCLIPPED: RenderClip = {
  box: { inset: 0 },
  horizontal: {},
  vertical: {},
  stage: { inset: 0 },
}

/**
 * Keeps only the reframed render, with feathered edges, so it blends into the blurred
 * backdrop and the rest of the stage (video remnants) never shows. `box` is placed on the
 * render rect (wrapper coordinates) and masked per axis on nested elements, so the masks
 * intersect; `stage` puts the layer-sized stage container back where it was.
 */
function renderClip(
  rect: LayerRect | undefined,
  scale: number,
  layout: ScenesLayout | null,
): RenderClip {
  if (!rect || !layout || scale <= 0) return UNCLIPPED
  const size = RENDER_FEATHER / scale
  return {
    box: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
    horizontal: featherMask('right', Math.min(size, rect.width / 2)),
    vertical: featherMask('bottom', Math.min(size, rect.height / 2)),
    stage: { left: -rect.left, top: -rect.top, width: layout.width, height: layout.height },
  }
}

/** Soft edge (px) between the sharp focus area and the blurred surroundings. */
const VIGNETTE_FEATHER = 56

/**
 * Frosted surround of the focus area: everything outside it is blurred and darkened, with a
 * feathered rectangular edge, so the render inside the area stays sharp.
 */
function vignetteStyle(area: FocusArea, layout: ScenesLayout): CSSProperties {
  const frost: CSSProperties = {
    background: 'color-mix(in oklab, var(--brand-primary) 40%, transparent)',
    backdropFilter: 'blur(18px) saturate(120%)',
    WebkitBackdropFilter: 'blur(18px) saturate(120%)',
  }
  // A covering panel leaves no sharp area: the whole screen is frosted.
  if (area.isCovered) return frost
  const left = area.left - layout.left
  const right = area.right - layout.left
  const top = area.top - layout.top
  const bottom = area.bottom - layout.top
  const f = VIGNETTE_FEATHER
  // Each band is opaque outside its axis range; their union masks everything outside the area.
  const mask = [
    `linear-gradient(to right, black ${left}px, transparent ${left + f}px, transparent ${right - f}px, black ${right}px)`,
    `linear-gradient(to bottom, black ${top}px, transparent ${top + f}px, transparent ${bottom - f}px, black ${bottom}px)`,
  ].join(', ')
  return { ...frost, maskImage: mask, WebkitMaskImage: mask }
}

/** Imperative API, called from user events (clicks), so videos start within the gesture. */
export type BuildingScenesHandle = {
  /** Plays the intro video (only the first time). */
  start: () => void
  /** Switches to a scene, playing its transition video. */
  goTo: (scene: SceneId) => void
  /** Skips any video and shows the front render right away. */
  skipToFront: () => void
  /**
   * Plays the day/night timelapse on the front render towards `isNight` (reversed for day).
   * Set the `isNight` prop at the same time; the renders follow once the clip ends.
   */
  playNightTransition: (isNight: boolean) => void
}

type BuildingScenesProps = {
  ref?: Ref<BuildingScenesHandle>
  /** Shows the scenes layer. */
  isActive: boolean
  isNight: boolean
  /** Called once, the first time a render appears. */
  onFirstReveal?: () => void
  /** Called when a cinematic video starts (true) or ends (false). */
  onCinematicChange?: (isPlaying: boolean) => void
  /** Called when the day/night timelapse starts (true) and once it has fully settled (false). */
  onNightTransitionChange?: (isPlaying: boolean) => void
  /**
   * Floor selection shown as clickable areas on the front render. On the aerial render
   * the selected floor's units are shown, synced with the optional unit selection.
   */
  floorSelection?: FloorSelection & Partial<UnitSelection>
  /**
   * Viewport area left free by the floor panel. While set, the revealed render is moved
   * and shrunk into it and the screen edges get a vignette.
   */
  focusArea?: FocusArea | null
  /**
   * Area each scene's render is fitted into while no `focusArea` is set, e.g. so the whole
   * roof shows on portrait phones. The gaps get the blurred backdrop and a lighter vignette.
   */
  idleFocusAreas?: Partial<Record<SceneId, FocusArea | null>>
}

/**
 * Plays transition videos between scenes and crossfades into each render.
 *
 * Every transition lives in its own 16:9 stage that covers the viewport. The render is
 * positioned in stage percentages so it overlaps the video's last frame, and the stage
 * zooms so the render fills the screen (see `scene-media.ts`).
 */
export function BuildingScenes({
  ref,
  isActive,
  isNight,
  onFirstReveal,
  onCinematicChange,
  onNightTransitionChange,
  floorSelection,
  focusArea = null,
  idleFocusAreas,
}: BuildingScenesProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const videoRefs = useRef<Partial<Record<TransitionId, HTMLVideoElement | null>>>({})
  const topRef = useRef<TransitionId>('intro')
  const playingRef = useRef<TransitionId | null>(null)
  const hasStartedRef = useRef(false)
  const hasRevealedRef = useRef(false)
  const hideTimeoutRef = useRef<number | undefined>(undefined)
  const callbacksRef = useRef({ onFirstReveal, onCinematicChange, onNightTransitionChange })
  const nightVideoRefs = useRef<Partial<Record<NightDirection, HTMLVideoElement | null>>>({})
  const nightDirectionRef = useRef<NightDirection | null>(null)
  const nightTimeoutRef = useRef<number | undefined>(undefined)
  const [nightTransition, setNightTransition] = useState<NightTransition | null>(null)

  const [stages, setStages] = useState(initialStages)
  const [top, setTop] = useState<TransitionId>('intro')
  // Stage shown before the current one: its framing is carried into the next video.
  const [previousTop, setPreviousTop] = useState<TransitionId | null>(null)
  const [layout, setLayout] = useState<ScenesLayout | null>(null)

  /** Area a stage's render is moved into: the panel's free area, else its scene's idle area. */
  const areaOf = (id: TransitionId) => focusArea ?? idleFocusAreas?.[sceneTransitions[id].to] ?? null
  const topArea = areaOf(top)

  // Last focus area, kept so the vignette fades out in place once the area is cleared.
  const [vignetteArea, setVignetteArea] = useState<FocusArea | null>(topArea)
  if (topArea && topArea !== vignetteArea) setVignetteArea(topArea)

  // Untransformed geometry of the layer and its stages (all stages share one size).
  useEffect(() => {
    const root = rootRef.current
    const stage = stageRef.current
    if (!root || !stage) return
    const measure = () => {
      const rect = root.getBoundingClientRect()
      setLayout({
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height,
        stageWidth: stage.offsetWidth,
        stageHeight: stage.offsetHeight,
      })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    callbacksRef.current = { onFirstReveal, onCinematicChange, onNightTransitionChange }
  }, [onFirstReveal, onCinematicChange, onNightTransitionChange])

  useEffect(
    () => () => {
      window.clearTimeout(hideTimeoutRef.current)
      window.clearTimeout(nightTimeoutRef.current)
    },
    [],
  )

  /** Stops the day/night timelapse at once, e.g. when the scene changes. */
  const cancelNightTransition = useCallback(() => {
    window.clearTimeout(nightTimeoutRef.current)
    for (const direction of NIGHT_DIRECTIONS) nightVideoRefs.current[direction]?.pause()
    if (nightDirectionRef.current === null) return
    nightDirectionRef.current = null
    setNightTransition(null)
    callbacksRef.current.onNightTransitionChange?.(false)
  }, [])

  /** Crossfades from the ended clip into the target render, then releases the controls. */
  const settleNightTransition = useCallback((direction: NightDirection) => {
    if (nightDirectionRef.current !== direction) return
    setNightTransition({ direction, phase: 'settling' })
    window.clearTimeout(nightTimeoutRef.current)
    nightTimeoutRef.current = window.setTimeout(() => {
      nightDirectionRef.current = null
      setNightTransition(null)
      callbacksRef.current.onNightTransitionChange?.(false)
    }, NIGHT_FADE_MS + 100)
  }, [])

  const playNightTransition = useCallback(
    (isNight: boolean) => {
      const direction: NightDirection = isNight ? 'to-night' : 'to-day'
      const video = nightVideoRefs.current[direction]
      // Without the clip (front render not shown yet), the renders just crossfade.
      if (!video) return
      window.clearTimeout(nightTimeoutRef.current)
      nightDirectionRef.current = direction
      video.currentTime = 0
      setNightTransition({ direction, phase: 'playing' })
      callbacksRef.current.onNightTransitionChange?.(true)
      video.play().catch((error: unknown) => {
        console.warn(`Night video "${direction}" could not start.`, error)
        settleNightTransition(direction)
      })
    },
    [settleNightTransition],
  )

  const reveal = useCallback((id: TransitionId) => {
    if (playingRef.current === id) playingRef.current = null
    // Any other stage still running (e.g. interrupted by "Inicio") is dropped.
    setStages(
      (current) =>
        Object.fromEntries(
          TRANSITION_IDS.map((stageId) => [
            stageId,
            stageId === id
              ? 'revealed'
              : current[stageId] === 'playing' || current[stageId] === 'priming'
                ? 'hidden'
                : current[stageId],
          ]),
        ) as Stages,
    )
    callbacksRef.current.onCinematicChange?.(false)

    if (!hasRevealedRef.current) {
      hasRevealedRef.current = true
      callbacksRef.current.onFirstReveal?.()
    }

    // Once the crossfade finishes, hide and pause every stage below the top one.
    window.clearTimeout(hideTimeoutRef.current)
    hideTimeoutRef.current = window.setTimeout(() => {
      const topId = topRef.current
      for (const stageId of TRANSITION_IDS) {
        if (stageId !== topId) videoRefs.current[stageId]?.pause()
      }
      setStages(
        (current) =>
          Object.fromEntries(
            TRANSITION_IDS.map((stageId) => [
              stageId,
              stageId === topId ? current[stageId] : 'hidden',
            ]),
          ) as Stages,
      )
    }, CROSSFADE_MS + 100)
  }, [])

  const play = useCallback(
    (id: TransitionId, withVideo: boolean) => {
      cancelNightTransition()
      setPreviousTop(topRef.current)
      topRef.current = id
      setTop(id)
      window.clearTimeout(hideTimeoutRef.current)

      const video = videoRefs.current[id]
      if (!withVideo || !video) {
        reveal(id)
        return
      }

      playingRef.current = id
      video.currentTime = 0
      setStages((current) => ({ ...current, [id]: 'priming' }))
      callbacksRef.current.onCinematicChange?.(true)

      // Let the primed zoom paint first, then ease back to scale 1 while the video plays.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (playingRef.current !== id) return
          setStages((current) => ({ ...current, [id]: 'playing' }))
        }),
      )
      video.play().catch((error: unknown) => {
        console.warn(`Video for transition "${id}" could not start.`, error)
        reveal(id)
      })
    },
    [reveal, cancelNightTransition],
  )

  useImperativeHandle(
    ref,
    () => ({
      start: () => {
        if (hasStartedRef.current) return
        hasStartedRef.current = true
        play('intro', true)
      },
      goTo: (scene) => {
        if (sceneTransitions[topRef.current].to === scene) return
        play(transitionToScene[scene], true)
      },
      skipToFront: () => {
        hasStartedRef.current = true
        for (const stageId of TRANSITION_IDS) videoRefs.current[stageId]?.pause()
        playingRef.current = null
        cancelNightTransition()
        if (sceneTransitions[topRef.current].to === 'front' && stages[topRef.current] === 'revealed')
          return
        play('intro', false)
      },
      playNightTransition,
    }),
    [play, stages, cancelNightTransition, playNightTransition],
  )

  const isNightClipPlaying = nightTransition?.phase === 'playing'

  const isCinematicPlaying = TRANSITION_IDS.some(
    (id) => stages[id] === 'playing' || stages[id] === 'priming',
  )

  const reframeOf = (id: TransitionId): Reframe => {
    const area = areaOf(id)
    // A covering panel hides the render, so it stays in place.
    if (!area || area.isCovered || !layout) return IDENTITY_REFRAME
    const transition = sceneTransitions[id]
    const selectedFloor = floorSelection?.selectedFloor
    // Phones with a floor open: the facade fills the width, centred on the selected floor.
    const focus: ReframeFocus | undefined =
      area.isCompact && transition.to === 'front' && selectedFloor
        ? { bounds: floorSubjectBounds[selectedFloor], minScale: COMPACT_FRONT_MIN_SCALE }
        : undefined
    return reframeTransform(
      transition,
      renderAspect[transition.to],
      subjectBounds[transition.to],
      layout,
      area,
      focus,
    )
  }

  /**
   * - Revealed: moved into the focus area.
   * - Priming: starts from the previous scene's framing, so the cut stays invisible,
   *   then eases back to the full frame while the video plays.
   */
  const stageReframe = (id: TransitionId, state: StageState): Reframe => {
    if (state === 'revealed') return reframeOf(id)
    if (state === 'priming' && previousTop && stages[previousTop] === 'revealed')
      return reframeOf(previousTop)
    return IDENTITY_REFRAME
  }

  const isVignetteVisible = topArea !== null && stages[top] === 'revealed'

  /** On-screen px per aerial render px once revealed, so the roof labels stay legible. */
  const aerialPixelScale = (transition: SceneTransition, reframe: Reframe) =>
    layout
      ? ((layout.stageWidth * transition.box.width) / 100) *
        transition.zoom.scale *
        reframe.scale /
        AERIAL_RENDER_SIZE.width
      : 1

  return (
    <div
      ref={rootRef}
      className={cn(
        'absolute inset-0 z-20 overflow-hidden transition-opacity duration-700',
        isActive ? 'opacity-100' : 'pointer-events-none opacity-0',
      )}
    >
      {/* Backdrop for the reframed stage: a blurred copy of the current render fills the
          gaps the shrunk stage leaves, so the hero behind never shows through. */}
      <img
        src={
          isNight && sceneTransitions[top].nightRender
            ? sceneTransitions[top].nightRender.src
            : sceneTransitions[top].render.src
        }
        alt=""
        aria-hidden="true"
        className={cn(
          // Above the stages below the top one, so none of them can show around the render.
          'pointer-events-none absolute inset-0 z-5 size-full scale-110 object-cover blur-2xl brightness-50 transition-opacity duration-700 ease-out motion-reduce:transition-none',
          isVignetteVisible ? 'opacity-100' : 'opacity-0',
        )}
      />

      {TRANSITION_IDS.map((id) => {
        const transition = sceneTransitions[id]
        const state = stages[id]
        const isRevealed = state === 'revealed'
        const zoom = stageZoom(state, transition.zoom, transition.startZoom)
        const reframe = stageReframe(id, state)
        const clip = renderClip(reframe.renderRect, reframe.scale, layout)
        const renderStyle = {
          top: `${transition.box.top}%`,
          left: `${transition.box.left}%`,
          width: `${transition.box.width}%`,
        }

        return (
          <div
            key={id}
            className={cn(
              // Visibility too: some mobile browsers keep painting videos in faded-out layers.
              'absolute inset-0 transition-[opacity,visibility] duration-500',
              state === 'hidden' ? 'invisible opacity-0' : 'visible opacity-100',
              top === id ? 'z-10' : 'z-0',
            )}
          >
            {/* Reframe wrapper: moves the stage into the focus area without touching its zoom. */}
            <div
              style={{ transform: reframe.transform }}
              className={cn(
                'absolute inset-0 origin-top-left ease-out motion-reduce:transition-none',
                state === 'priming' ? 'transition-none' : 'transition-transform duration-700',
              )}
            >
              <div style={{ ...clip.box, ...clip.horizontal }} className="absolute">
                <div style={clip.vertical} className="absolute inset-0">
                  <div style={clip.stage} className="absolute">
                    <div
                      ref={id === TRANSITION_IDS[0] ? stageRef : undefined}
                      className={cn(
                        'absolute top-1/2 left-1/2 aspect-video w-[max(100%,calc(100svh*16/9))] -translate-x-1/2 -translate-y-1/2 ease-out',
                        // Priming must apply instantly; every other change animates.
                        state === 'priming' ? 'transition-none' : 'transition-[scale] duration-1200',
                      )}
                      style={{ transformOrigin: zoom.origin, scale: String(zoom.scale) }}
                    >
                      <BackgroundVideo
                        ref={(element) => {
                          videoRefs.current[id] = element
                        }}
                        webmSrc={transition.video.webm}
                        mp4Src={transition.video.mp4}
                        preload="auto"
                        onEnded={() => {
                          if (playingRef.current === id) reveal(id)
                        }}
                      />
                      <img
                        src={transition.render.src}
                        alt={transition.render.alt}
                        style={renderStyle}
                        className={cn(
                          'absolute max-w-none transition-opacity duration-1200 ease-in-out',
                          isRevealed ? 'opacity-100' : 'opacity-0',
                        )}
                      />
                      {/* Day/night timelapse, only on the top front stage. Fades in over
                          the day render (its clip has no cars) and hides at once under the
                          night render; the reversed clip appears at once and fades out. */}
                      {transition.nightRender &&
                        top === id &&
                        NIGHT_DIRECTIONS.map((direction) => {
                          const isToNight = direction === 'to-night'
                          const isVisible =
                            nightTransition?.direction === direction &&
                            (isToNight || nightTransition.phase === 'playing')
                          // to-night fades in and cuts out; to-day cuts in and fades out.
                          const fadeClass = isToNight ? 'duration-500' : 'duration-1000'
                          return (
                            <BackgroundVideo
                              key={direction}
                              ref={(element) => {
                                nightVideoRefs.current[direction] = element
                              }}
                              webmSrc={nightVideos[direction].webm}
                              mp4Src={nightVideos[direction].mp4}
                              preload="auto"
                              onEnded={() => settleNightTransition(direction)}
                              style={{ ...renderStyle, aspectRatio: renderAspect.front }}
                              className={cn(
                                'inset-auto h-auto max-w-none ease-in-out',
                                isVisible ? 'opacity-100' : 'opacity-0',
                                isVisible === isToNight
                                  ? cn('transition-opacity', fadeClass)
                                  : 'transition-none',
                              )}
                            />
                          )
                        })}
                      {transition.nightRender && (
                        <img
                          src={transition.nightRender.src}
                          alt={transition.nightRender.alt}
                          style={renderStyle}
                          className={cn(
                            'absolute max-w-none transition-opacity duration-1000 ease-in-out',
                            isRevealed && isNight && !isNightClipPlaying ? 'opacity-100' : 'opacity-0',
                          )}
                        />
                      )}
                      {floorSelection && transition.to === 'front' && (
                        <FloorHotspots
                          {...floorSelection}
                          isVisible={isRevealed && top === id}
                          style={renderStyle}
                        />
                      )}
                      {floorSelection && transition.to === 'aerial' && (
                        <AerialHotspots
                          {...floorSelection}
                          isVisible={isRevealed && top === id}
                          style={renderStyle}
                          pixelScale={aerialPixelScale(transition, reframe)}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )
      })}

      {vignetteArea && layout && (
        <div
          aria-hidden="true"
          style={vignetteStyle(vignetteArea, layout)}
          className={cn(
            'pointer-events-none absolute inset-0 z-15 transition-opacity duration-700 ease-out',
            // Behind a covering panel, taps on the frosted render must not pick a floor.
            isVignetteVisible && focusArea?.isCovered && 'pointer-events-auto',
            // Lighter without the panel: it only frames the fitted render.
            isVignetteVisible ? (focusArea ? 'opacity-100' : 'opacity-60') : 'opacity-0',
          )}
        />
      )}

      <CinematicBars isVisible={isCinematicPlaying} className="z-20" />
    </div>
  )
}
