import type { SceneId } from '@/features/switch-scene'
import {
  buildingAerialImage,
  buildingFrontDayImage,
  buildingFrontNightImage,
} from '@/shared/assets/images'
import {
  buildingAerialReturnVideoMp4,
  buildingAerialReturnVideoWebm,
  buildingAerialVideoMp4,
  buildingAerialVideoWebm,
  buildingEntryVideoMp4,
  buildingEntryVideoWebm,
  buildingNightReturnVideoMp4,
  buildingNightReturnVideoWebm,
  buildingNightVideoMp4,
  buildingNightVideoWebm,
} from '@/shared/assets/videos'

/** Render position inside the 16:9 stage, in % of the stage, aligned with the video's last frame. */
type RenderBox = { top: number; left: number; width: number }

/** Stage zoom (CSS `scale` + `transform-origin`). */
export type StageZoom = { scale: number; origin: string }

type Render = { src: string; alt: string }

export type TransitionId = 'intro' | 'to-aerial' | 'to-front'

export type SceneTransition = {
  /** Scene shown when the transition ends. */
  to: SceneId
  video: { webm: string; mp4: string }
  render: Render
  nightRender?: Render
  box: RenderBox
  /** Zoom on reveal, so the render covers the viewport. */
  zoom: StageZoom
  /**
   * Zoom the video starts at, matching how the previous scene is displayed,
   * so the cut into the video is invisible. It eases back to 1 while playing.
   */
  startZoom?: StageZoom
}

const frontRender: Render = {
  src: buildingFrontDayImage,
  alt: 'Fachada frontal del edificio Asturias 3 de día',
}
const frontNightRender: Render = {
  src: buildingFrontNightImage,
  alt: 'Fachada frontal del edificio Asturias 3 de noche',
}

/** Zoom applied when the aerial render is revealed. */
const AERIAL_REVEAL_ZOOM: StageZoom = { scale: 1.16, origin: '49% 34%' }

/**
 * Maps the aerial video's first frame (and the reversed video's last frame) onto the
 * front render exactly as the intro displays it, so the front scene looks identical
 * no matter how it was reached.
 */
const FRONT_FROM_AERIAL_VIDEO_ZOOM: StageZoom = { scale: 1.00443, origin: '6.42% 945.66%' }

/**
 * Every way to reach a scene. `box` and the zooms were measured by aligning each
 * render with the last frame of its video; re-measure them whenever a video or
 * render changes.
 */
export const sceneTransitions: Record<TransitionId, SceneTransition> = {
  intro: {
    to: 'front',
    video: { webm: buildingEntryVideoWebm, mp4: buildingEntryVideoMp4 },
    render: frontRender,
    nightRender: frontNightRender,
    box: { top: -1.25, left: 0, width: 93.13 },
    // Shows the render exactly where the previous intro did, so the aerial zooms still match.
    zoom: { scale: 1.08101, origin: '6.18% 136.63%' },
  },
  'to-aerial': {
    to: 'aerial',
    video: { webm: buildingAerialVideoWebm, mp4: buildingAerialVideoMp4 },
    render: { src: buildingAerialImage, alt: 'Vista aérea del techo del edificio Asturias 3' },
    box: { top: 4.44, left: 6.48, width: 86.8 },
    zoom: AERIAL_REVEAL_ZOOM,
    startZoom: FRONT_FROM_AERIAL_VIDEO_ZOOM,
  },
  'to-front': {
    to: 'front',
    video: { webm: buildingAerialReturnVideoWebm, mp4: buildingAerialReturnVideoMp4 },
    render: frontRender,
    nightRender: frontNightRender,
    box: { top: -8.19, left: -0.47, width: 100.23 },
    zoom: FRONT_FROM_AERIAL_VIDEO_ZOOM,
    startZoom: AERIAL_REVEAL_ZOOM,
  },
}

export type NightDirection = 'to-night' | 'to-day'

/**
 * Day/night timelapse played over the front render. Its frames match the render box
 * exactly, so it is placed with the same `box` as the render. `to-day` is the reversed clip.
 */
export const nightVideos: Record<NightDirection, { webm: string; mp4: string }> = {
  'to-night': { webm: buildingNightVideoWebm, mp4: buildingNightVideoMp4 },
  'to-day': { webm: buildingNightReturnVideoWebm, mp4: buildingNightReturnVideoMp4 },
}

/** Transition used to switch into each scene after the intro. */
export const transitionToScene: Record<SceneId, TransitionId> = {
  front: 'to-front',
  aerial: 'to-aerial',
}
