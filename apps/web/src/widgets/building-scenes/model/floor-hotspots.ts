import type { FloorNumber } from '@/entities/floor'

import { type SubjectBounds, subjectBoundsOf } from './reframe'

/** Pixel size of the front render the polygons were traced on (day and night share the framing). */
export const FRONT_RENDER_SIZE = { width: 2000, height: 1299 } as const

type Point = readonly [x: number, y: number]

/**
 * Clickable area of each floor on the front render, in render pixels. Traced along
 * the facade setback (x ≈ 1136), the main corner (x ≈ 1510) and the side face, whose
 * edges converge toward the eye level (floor 3) like the real perspective.
 * Re-trace them if the front render changes.
 */
const floorPolygons: Record<FloorNumber, readonly Point[]> = {
  6: [[640, 504], [1136, 414], [1137, 400], [1511, 334], [1607, 398], [1607, 499], [1510, 460], [1137, 498], [1136, 507], [640, 572]],
  5: [[640, 572], [1136, 507], [1137, 498], [1510, 460], [1607, 499], [1606, 573], [1510, 554], [1137, 572], [1136, 582], [640, 623]],
  4: [[640, 623], [1136, 582], [1137, 572], [1510, 554], [1606, 573], [1606, 648], [1510, 648], [1137, 648], [1136, 658], [640, 673]],
  3: [[640, 673], [1136, 658], [1137, 648], [1510, 648], [1606, 648], [1606, 722], [1509, 742], [1137, 723], [1135, 735], [640, 723]],
  2: [[640, 723], [1135, 735], [1137, 723], [1509, 742], [1606, 722], [1606, 797], [1509, 835], [1137, 798], [1135, 811], [640, 773]],
  1: [[640, 773], [1135, 811], [1137, 798], [1509, 835], [1606, 797], [1605, 871], [1509, 928], [1136, 873], [1135, 887], [639, 823]],
}

/** Part of the front render that must stay in view when it is reframed (all floors). */
export const FRONT_SUBJECT_BOUNDS = subjectBoundsOf(
  Object.values(floorPolygons).flat(),
  FRONT_RENDER_SIZE,
)

/** Bounds of each floor on the front render, e.g. to centre the selected floor. */
export const floorSubjectBounds = Object.fromEntries(
  Object.entries(floorPolygons).map(([floor, polygon]) => [
    floor,
    subjectBoundsOf(polygon, FRONT_RENDER_SIZE),
  ]),
) as Record<FloorNumber, SubjectBounds>

const toPoints = (polygon: readonly Point[]) => polygon.map(([x, y]) => `${x},${y}`).join(' ')

/** SVG `points` attribute of each floor polygon. */
export const floorHotspots = Object.fromEntries(
  Object.entries(floorPolygons).map(([floor, polygon]) => [floor, toPoints(polygon)]),
) as Record<FloorNumber, string>

/** Tag position beside the side face, in render pixels. */
const TAG_X = 1622
const tagY: Record<FloorNumber, number> = { 6: 448, 5: 536, 4: 610, 3: 685, 2: 760, 1: 834 }

/** Where each floor tag is attached, in % of the render. */
export const floorTagAnchors = Object.fromEntries(
  Object.entries(tagY).map(([floor, y]) => [
    floor,
    {
      left: (TAG_X / FRONT_RENDER_SIZE.width) * 100,
      top: (y / FRONT_RENDER_SIZE.height) * 100,
    },
  ]),
) as Record<FloorNumber, { left: number; top: number }>
