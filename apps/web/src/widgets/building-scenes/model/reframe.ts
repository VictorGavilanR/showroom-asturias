import type { SceneTransition } from './scene-media'

/** Viewport rect (px) left free by the floor panel, where the render is moved to. */
export type FocusArea = {
  left: number
  top: number
  right: number
  bottom: number
  /**
   * Smallest scale the building may shrink to in this area (defaults to `MIN_SCALE`).
   * `0` always fits the whole building, e.g. on phones where the area is very narrow.
   */
  minScale?: number
}

/** Untransformed size and position of the scenes layer and of its 16:9 stages, in px. */
export type ScenesLayout = {
  left: number
  top: number
  width: number
  height: number
  stageWidth: number
  stageHeight: number
}

/** Part of a render that must stay in view (the building), as fractions (0–1) of the render. */
export type SubjectBounds = { left: number; top: number; right: number; bottom: number }

/** Bounding box of traced points (render pixels) as fractions of the render size. */
export function subjectBoundsOf(
  points: readonly (readonly [x: number, y: number])[],
  size: { width: number; height: number },
): SubjectBounds {
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  return {
    left: Math.min(...xs) / size.width,
    top: Math.min(...ys) / size.height,
    right: Math.max(...xs) / size.width,
    bottom: Math.max(...ys) / size.height,
  }
}

/** Space kept between the reframed building and the edges of the focus area, in px. */
const FOCUS_MARGIN = 24
/**
 * Smallest reframe scale, so the building never becomes unreadable on very narrow areas;
 * below it the building is centred in the area at this scale instead.
 */
const MIN_SCALE = 0.4

/** CSS transform of the reframe wrapper and the scale it applies. */
export type Reframe = { transform: string; scale: number }

export const IDENTITY_REFRAME: Reframe = { transform: 'translate(0px, 0px) scale(1)', scale: 1 }

function parseOrigin(origin: string): [x: number, y: number] {
  const [x = '50%', y = '50%'] = origin.split(/\s+/)
  return [Number.parseFloat(x) / 100, Number.parseFloat(y) / 100]
}

/**
 * Transform (origin top-left of the scenes layer) that moves the revealed render into the
 * focus area: the building (`subject`) is fitted with "contain" semantics, never scaled up,
 * and centred in the area, so the panel never covers any unit.
 */
export function reframeTransform(
  transition: SceneTransition,
  renderAspect: number,
  subject: SubjectBounds,
  layout: ScenesLayout,
  area: FocusArea,
): Reframe {
  const { stageWidth, stageHeight } = layout
  if (stageWidth <= 0 || stageHeight <= 0 || renderAspect <= 0) return IDENTITY_REFRAME

  // Render box inside the stage, before the reveal zoom.
  const boxLeft = (transition.box.left / 100) * stageWidth
  const boxTop = (transition.box.top / 100) * stageHeight
  const boxWidth = (transition.box.width / 100) * stageWidth
  const boxHeight = boxWidth / renderAspect

  // Reveal zoom (CSS `scale` around `transform-origin`), mapped to layer coordinates.
  const [originX, originY] = parseOrigin(transition.zoom.origin)
  const ox = originX * stageWidth
  const oy = originY * stageHeight
  const { scale } = transition.zoom
  const stageLeft = (layout.width - stageWidth) / 2
  const stageTop = (layout.height - stageHeight) / 2

  const renderLeft = stageLeft + ox + scale * (boxLeft - ox)
  const renderTop = stageTop + oy + scale * (boxTop - oy)

  // The building inside the zoomed render is what has to fit.
  const renderWidth = scale * boxWidth
  const renderHeight = scale * boxHeight
  const visibleLeft = renderLeft + subject.left * renderWidth
  const visibleTop = renderTop + subject.top * renderHeight
  const visibleWidth = (subject.right - subject.left) * renderWidth
  const visibleHeight = (subject.bottom - subject.top) * renderHeight
  if (visibleWidth <= 0 || visibleHeight <= 0) return IDENTITY_REFRAME

  // Focus area in layer coordinates, inset by the margin.
  const targetLeft = area.left - layout.left + FOCUS_MARGIN
  const targetTop = area.top - layout.top + FOCUS_MARGIN
  const targetWidth = area.right - area.left - 2 * FOCUS_MARGIN
  const targetHeight = area.bottom - area.top - 2 * FOCUS_MARGIN
  if (targetWidth <= 0 || targetHeight <= 0) return IDENTITY_REFRAME

  const fit = Math.min(1, targetWidth / visibleWidth, targetHeight / visibleHeight)
  const k = Math.max(area.minScale ?? MIN_SCALE, fit)
  const tx = targetLeft + targetWidth / 2 - k * (visibleLeft + visibleWidth / 2)
  const ty = targetTop + targetHeight / 2 - k * (visibleTop + visibleHeight / 2)

  return { transform: `translate(${tx}px, ${ty}px) scale(${k})`, scale: k }
}
