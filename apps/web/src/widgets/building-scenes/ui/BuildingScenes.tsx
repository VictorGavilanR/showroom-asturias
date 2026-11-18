import { type Ref, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'

import type { SceneId } from '@/features/switch-scene'
import { cn } from '@/shared/lib/utils'
import { BackgroundVideo, CinematicBars } from '@/shared/ui'

import { FloorHotspots, type FloorSelection } from './FloorHotspots'

import {
  type StageZoom,
  sceneTransitions,
  type TransitionId,
  transitionToScene,
} from '../model/scene-media'

/** Duration of the render crossfade and stage zoom, which start once the video has fully ended. */
const CROSSFADE_MS = 1200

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

/** Imperative API, called from user events (clicks), so videos start within the gesture. */
export type BuildingScenesHandle = {
  /** Plays the intro video (only the first time). */
  start: () => void
  /** Switches to a scene, playing its transition video. */
  goTo: (scene: SceneId) => void
  /** Skips any video and shows the front render right away. */
  skipToFront: () => void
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
  /** Floor selection shown as clickable areas on the front render. */
  floorSelection?: FloorSelection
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
  floorSelection,
}: BuildingScenesProps) {
  const videoRefs = useRef<Partial<Record<TransitionId, HTMLVideoElement | null>>>({})
  const topRef = useRef<TransitionId>('intro')
  const playingRef = useRef<TransitionId | null>(null)
  const hasStartedRef = useRef(false)
  const hasRevealedRef = useRef(false)
  const hideTimeoutRef = useRef<number | undefined>(undefined)
  const callbacksRef = useRef({ onFirstReveal, onCinematicChange })

  const [stages, setStages] = useState(initialStages)
  const [top, setTop] = useState<TransitionId>('intro')

  useEffect(() => {
    callbacksRef.current = { onFirstReveal, onCinematicChange }
  }, [onFirstReveal, onCinematicChange])

  useEffect(() => () => window.clearTimeout(hideTimeoutRef.current), [])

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
    [reveal],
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
        if (sceneTransitions[topRef.current].to === 'front' && stages[topRef.current] === 'revealed')
          return
        play('intro', false)
      },
    }),
    [play, stages],
  )

  const isCinematicPlaying = TRANSITION_IDS.some(
    (id) => stages[id] === 'playing' || stages[id] === 'priming',
  )

  return (
    <div
      className={cn(
        'absolute inset-0 z-20 overflow-hidden transition-opacity duration-700',
        isActive ? 'opacity-100' : 'pointer-events-none opacity-0',
      )}
    >
      {TRANSITION_IDS.map((id) => {
        const transition = sceneTransitions[id]
        const state = stages[id]
        const isRevealed = state === 'revealed'
        const zoom = stageZoom(state, transition.zoom, transition.startZoom)
        const renderStyle = {
          top: `${transition.box.top}%`,
          left: `${transition.box.left}%`,
          width: `${transition.box.width}%`,
        }

        return (
          <div
            key={id}
            className={cn(
              'absolute inset-0 transition-opacity duration-500',
              state === 'hidden' ? 'opacity-0' : 'opacity-100',
              top === id ? 'z-10' : 'z-0',
            )}
          >
            <div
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
              {transition.nightRender && (
                <img
                  src={transition.nightRender.src}
                  alt={transition.nightRender.alt}
                  style={renderStyle}
                  className={cn(
                    'absolute max-w-none transition-opacity duration-1000 ease-in-out',
                    isRevealed && isNight ? 'opacity-100' : 'opacity-0',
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
            </div>
          </div>
        )
      })}

      <CinematicBars isVisible={isCinematicPlaying} className="z-20" />
    </div>
  )
}
