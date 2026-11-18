import { type RefObject, useEffect, useMemo, useRef } from 'react'

import type { PanoramaRenderer } from './panorama-renderer'

const MAX_PITCH_DEG = 85
const INERTIA_DECAY_MS = 260
const MIN_VELOCITY = 4e-4
/** A drag released after this long without movement stops dead (no fling). */
const RELEASE_GRACE_MS = 90
const IDLE_AUTOROTATE_MS = 6000
const AUTOROTATE_DEG_PER_MS = 2 / 1000
const AUTOROTATE_RAMP_MS = 1800
const FOV_SMOOTHING_MS = 90
const KEY_VELOCITY = 0.09
const KEY_STEP_DEG = 6
const ZOOM_STEP_DEG = 6
const MIN_FOV = 35
const MAX_FOV = 95

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const wrapDeg = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180
const smoothstep = (t: number) => t * t * (3 - 2 * t)

/** Pitch limit so the view never goes past the image's top/bottom edge. */
const pitchLimit = (verticalCoverageDeg: number, fovDeg: number) =>
  verticalCoverageDeg >= 180
    ? MAX_PITCH_DEG
    : clamp(verticalCoverageDeg / 2 - fovDeg * 0.3, 0, MAX_PITCH_DEG)

export type TourControls = {
  setView: (yawDeg: number, pitchDeg: number) => void
  getYaw: () => number
  /** Returns true when the key was handled. */
  handleKeyDown: (event: KeyboardEvent) => boolean
}

type UseTourControlsOptions = {
  renderer: PanoramaRenderer | null
  targetRef: RefObject<HTMLElement | null>
  verticalCoverageDeg: number
  reducedMotion: boolean
  onDragStart?: () => void
}

/** Drag with inertia, pinch / wheel zoom, keyboard and idle auto-rotation. */
export function useTourControls({
  renderer,
  targetRef,
  verticalCoverageDeg,
  reducedMotion,
  onDragStart,
}: UseTourControlsOptions): TourControls {
  const state = useRef({
    yaw: 0,
    pitch: 0,
    fov: 75,
    fovTarget: 75,
    velYaw: 0,
    velPitch: 0,
    pointers: new Map<number, { x: number; y: number }>(),
    lastMoveTime: 0,
    pinchStartDistance: 0,
    pinchStartFov: 75,
    autoRotate: false,
    autoRotateRamp: 0,
    idleTimer: 0,
  })
  const coverageRef = useRef(verticalCoverageDeg)
  const reducedMotionRef = useRef(reducedMotion)
  const onDragStartRef = useRef(onDragStart)
  const rendererRef = useRef(renderer)

  useEffect(() => {
    coverageRef.current = verticalCoverageDeg
    reducedMotionRef.current = reducedMotion
    onDragStartRef.current = onDragStart
    rendererRef.current = renderer
    renderer?.requestFrame()
  })

  const { controls, markInteraction } = useMemo(() => {
    const s = state.current

    // Any interaction stops auto-rotation and restarts the idle countdown.
    const markInteraction = () => {
      s.autoRotate = false
      s.autoRotateRamp = 0
      window.clearTimeout(s.idleTimer)
      if (!reducedMotionRef.current) {
        s.idleTimer = window.setTimeout(() => {
          s.autoRotate = true
          rendererRef.current?.requestFrame()
        }, IDLE_AUTOROTATE_MS)
      }
    }

    const controls: TourControls = {
      setView(yawDeg, pitchDeg) {
        s.yaw = wrapDeg(yawDeg)
        s.pitch = pitchDeg
        s.velYaw = 0
        s.velPitch = 0
        rendererRef.current?.requestFrame()
      },
      getYaw: () => s.yaw,
      handleKeyDown(event) {
        if (event.altKey || event.ctrlKey || event.metaKey) return false
        const smooth = !reducedMotionRef.current
        const nudge = (axis: 'yaw' | 'pitch', direction: number) => {
          if (smooth) {
            if (axis === 'yaw') s.velYaw = direction * KEY_VELOCITY
            else s.velPitch = direction * KEY_VELOCITY
          } else if (axis === 'yaw') s.yaw += direction * KEY_STEP_DEG
          else s.pitch += direction * KEY_STEP_DEG
        }
        switch (event.key) {
          case 'ArrowLeft':
            nudge('yaw', -1)
            break
          case 'ArrowRight':
            nudge('yaw', 1)
            break
          case 'ArrowUp':
            nudge('pitch', 1)
            break
          case 'ArrowDown':
            nudge('pitch', -1)
            break
          case '+':
          case '=':
            s.fovTarget = clamp(s.fovTarget - ZOOM_STEP_DEG, MIN_FOV, MAX_FOV)
            break
          case '-':
          case '_':
            s.fovTarget = clamp(s.fovTarget + ZOOM_STEP_DEG, MIN_FOV, MAX_FOV)
            break
          default:
            return false
        }
        markInteraction()
        rendererRef.current?.requestFrame()
        return true
      },
    }
    return { controls, markInteraction }
  }, [])

  // Per-frame integration: inertia, auto-rotation, smooth zoom and limits.
  useEffect(() => {
    if (!renderer) return
    const s = state.current
    return renderer.addFrameListener((delta) => {
      let needsMore = false
      const isDragging = s.pointers.size > 0

      if (!isDragging && (Math.abs(s.velYaw) > MIN_VELOCITY || Math.abs(s.velPitch) > MIN_VELOCITY)) {
        s.yaw += s.velYaw * delta
        s.pitch += s.velPitch * delta
        const decay = Math.exp(-delta / INERTIA_DECAY_MS)
        s.velYaw *= decay
        s.velPitch *= decay
        needsMore = true
      } else if (!isDragging) {
        s.velYaw = 0
        s.velPitch = 0
      }

      if (s.autoRotate && !isDragging) {
        s.autoRotateRamp = Math.min(1, s.autoRotateRamp + delta / AUTOROTATE_RAMP_MS)
        s.yaw += AUTOROTATE_DEG_PER_MS * delta * smoothstep(s.autoRotateRamp)
        needsMore = true
      }

      const fovDelta = s.fovTarget - s.fov
      if (Math.abs(fovDelta) > 0.02 && !reducedMotionRef.current) {
        s.fov += fovDelta * (1 - Math.exp(-delta / FOV_SMOOTHING_MS))
        needsMore = true
      } else {
        s.fov = s.fovTarget
      }

      const limit = pitchLimit(coverageRef.current, s.fov)
      s.pitch = clamp(s.pitch, -limit, limit)
      s.yaw = wrapDeg(s.yaw)
      renderer.setView({ yawDeg: s.yaw, pitchDeg: s.pitch, fovDeg: s.fov })
      return needsMore
    })
  }, [renderer])

  // Pointer (mouse, touch, pen) and wheel input.
  useEffect(() => {
    const target = targetRef.current
    if (!renderer || !target) return
    const s = state.current
    markInteraction()

    const pinchDistance = () => {
      const [a, b] = [...s.pointers.values()]
      return Math.hypot(a.x - b.x, a.y - b.y)
    }

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      target.setPointerCapture(event.pointerId)
      s.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      s.velYaw = 0
      s.velPitch = 0
      s.lastMoveTime = event.timeStamp
      if (s.pointers.size === 1) onDragStartRef.current?.()
      if (s.pointers.size === 2) {
        s.pinchStartDistance = pinchDistance()
        s.pinchStartFov = s.fovTarget
      }
      markInteraction()
      renderer.requestFrame()
    }

    const onPointerMove = (event: PointerEvent) => {
      const previous = s.pointers.get(event.pointerId)
      if (!previous) return
      const point = { x: event.clientX, y: event.clientY }
      s.pointers.set(event.pointerId, point)

      if (s.pointers.size >= 2) {
        if (s.pinchStartDistance > 0) {
          const ratio = s.pinchStartDistance / Math.max(1, pinchDistance())
          s.fovTarget = clamp(s.pinchStartFov * ratio, MIN_FOV, MAX_FOV)
          s.fov = s.fovTarget
        }
      } else {
        // Degrees per pixel follow the vertical field of view, so dragging feels 1:1.
        const degPerPx = s.fov / renderer.getSize().height
        const deltaYaw = -(point.x - previous.x) * degPerPx
        const deltaPitch = (point.y - previous.y) * degPerPx
        s.yaw += deltaYaw
        s.pitch += deltaPitch
        const elapsed = Math.max(1, event.timeStamp - s.lastMoveTime)
        if (!reducedMotionRef.current) {
          s.velYaw = s.velYaw * 0.5 + (deltaYaw / elapsed) * 0.5
          s.velPitch = s.velPitch * 0.5 + (deltaPitch / elapsed) * 0.5
        }
      }
      s.lastMoveTime = event.timeStamp
      markInteraction()
      renderer.requestFrame()
    }

    const onPointerUp = (event: PointerEvent) => {
      if (!s.pointers.delete(event.pointerId)) return
      if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId)
      if (s.pointers.size === 1) {
        s.pinchStartDistance = 0
        s.velYaw = 0
        s.velPitch = 0
      }
      const heldStill = event.timeStamp - s.lastMoveTime > RELEASE_GRACE_MS
      if (s.pointers.size === 0 && (heldStill || reducedMotionRef.current)) {
        s.velYaw = 0
        s.velPitch = 0
      }
      markInteraction()
      renderer.requestFrame()
    }

    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1
      const sensitivity = event.ctrlKey ? 0.01 : 0.0015
      s.fovTarget = clamp(s.fovTarget * Math.exp(event.deltaY * unit * sensitivity), MIN_FOV, MAX_FOV)
      markInteraction()
      renderer.requestFrame()
    }

    target.addEventListener('pointerdown', onPointerDown)
    target.addEventListener('pointermove', onPointerMove)
    target.addEventListener('pointerup', onPointerUp)
    target.addEventListener('pointercancel', onPointerUp)
    target.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      target.removeEventListener('pointerdown', onPointerDown)
      target.removeEventListener('pointermove', onPointerMove)
      target.removeEventListener('pointerup', onPointerUp)
      target.removeEventListener('pointercancel', onPointerUp)
      target.removeEventListener('wheel', onWheel)
      window.clearTimeout(s.idleTimer)
      s.pointers.clear()
      s.autoRotate = false
    }
  }, [renderer, targetRef, markInteraction])

  return controls
}
