import type { Unit } from '@/entities/unit'

import { subjectBoundsOf } from './reframe'

/**
 * Unit zones on the top-down roof render (`building-aerial.webp`), in render pixels.
 *
 * Eyeballed first pass: the schematic floor plate (`plateSlots`, same layout on every
 * floor) was affine-mapped onto the roof bounding box, then each edge was snapped to
 * the seams and parapets visible on the render. Slot N on the roof is slot N on the
 * plate (same order and adjacency). Refine these against the architect's plans, and
 * re-trace them if the aerial render changes.
 */
export const AERIAL_RENDER_SIZE = { width: 1920, height: 1080 } as const

type SlotPosition = Unit['position']
type Point = readonly [x: number, y: number]

type AerialSlot = {
  shape: readonly Point[]
  /** Where the unit code is drawn. */
  labelPoint: Point
}

export const aerialSlots: Record<SlotPosition, AerialSlot> = {
  1: {
    shape: [[548, 500], [848, 500], [848, 722], [548, 722]],
    labelPoint: [698, 611],
  },
  2: {
    shape: [[175, 530], [548, 530], [548, 738], [205, 738], [205, 690], [175, 690]],
    labelPoint: [362, 634],
  },
  3: {
    shape: [[203, 320], [548, 320], [548, 530], [175, 530], [175, 380], [203, 380]],
    labelPoint: [362, 425],
  },
  4: {
    shape: [[548, 302], [811, 302], [811, 465], [548, 465]],
    labelPoint: [680, 384],
  },
  5: {
    shape: [[811, 302], [1115, 302], [1115, 465], [811, 465]],
    labelPoint: [963, 384],
  },
  6: {
    shape: [[1115, 302], [1165, 302], [1165, 326], [1370, 326], [1370, 312], [1419, 312], [1419, 465], [1115, 465]],
    labelPoint: [1267, 395],
  },
  7: {
    shape: [[1419, 318], [1525, 318], [1525, 328], [1575, 328], [1575, 357], [1695, 357], [1695, 432], [1762, 432], [1762, 495], [1419, 495]],
    labelPoint: [1560, 430],
  },
  8: {
    shape: [[1412, 495], [1762, 495], [1762, 632], [1620, 632], [1620, 720], [1555, 720], [1555, 750], [1412, 750]],
    labelPoint: [1515, 615],
  },
  9: {
    shape: [[1150, 500], [1412, 500], [1412, 722], [1150, 722]],
    labelPoint: [1281, 611],
  },
}

export const AERIAL_SLOT_POSITIONS: readonly SlotPosition[] = [1, 2, 3, 4, 5, 6, 7, 8, 9]

/** Part of the aerial render that must stay in view when it is reframed (the whole roof). */
export const AERIAL_SUBJECT_BOUNDS = subjectBoundsOf(
  Object.values(aerialSlots).flatMap((slot) => slot.shape),
  AERIAL_RENDER_SIZE,
)

/** SVG `points` attribute of a slot polygon. */
export const aerialSlotPoints = (position: SlotPosition) =>
  aerialSlots[position].shape.map(([x, y]) => `${x},${y}`).join(' ')

/** Anchor of the "pick a floor" pill: right edge of the roof, beside the floor list, in %. */
export const aerialPickFloorAnchor = {
  left: (1762 / AERIAL_RENDER_SIZE.width) * 100,
  top: (565 / AERIAL_RENDER_SIZE.height) * 100,
}
