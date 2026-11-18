import type { CommonArea, Point, SlotPosition, TypologyId } from './types'

/** Polygon centroid (shoelace formula), used to place labels inside each shape. */
export function centroid(shape: readonly Point[]): Point {
  let area = 0
  let cx = 0
  let cy = 0
  shape.forEach(([x1, y1], index) => {
    const [x2, y2] = shape[(index + 1) % shape.length]
    const cross = x1 * y2 - x2 * y1
    area += cross
    cx += (x1 + x2) * cross
    cy += (y1 + y2) * cross
  })
  if (Math.abs(area) < 1e-9) {
    const [sx, sy] = shape.reduce(([ax, ay], [x, y]) => [ax + x, ay + y], [0, 0])
    return [sx / shape.length, sy / shape.length]
  }
  return [cx / (3 * area), cy / (3 * area)]
}

type Slot = { position: SlotPosition; typologyId: TypologyId; shape: readonly Point[] }

/** SVG viewBox of the schematic floor plate. */
export const PLATE_VIEWBOX = { x: 100, y: 65, width: 400, height: 125 } as const

/** Unit slots of a typical floor; the same layout repeats on every floor. */
export const plateSlots: readonly Slot[] = [
  { position: 1, typologyId: 'C2', shape: [[198, 131], [250, 131], [250, 172], [248, 172], [248, 180], [222, 180], [222, 172], [198, 172]] },
  { position: 2, typologyId: 'E2', shape: [[107, 125], [187, 125], [187, 131], [198, 131], [198, 174], [186, 174], [186, 171], [125, 171], [125, 163], [107, 163]] },
  { position: 3, typologyId: 'E1', shape: [[107, 89], [125, 89], [125, 81], [198, 81], [198, 119], [187, 119], [187, 125], [107, 125]] },
  { position: 4, typologyId: 'B1', shape: [[198, 72], [222, 72], [222, 83], [262, 83], [262, 119], [198, 119]] },
  { position: 5, typologyId: 'C1', shape: [[262, 72], [314, 72], [314, 83], [336, 83], [336, 119], [262, 119]] },
  { position: 6, typologyId: 'B2', shape: [[336, 72], [363, 72], [363, 83], [410, 83], [410, 119], [336, 119]] },
  { position: 7, typologyId: 'D1', shape: [[410, 77], [437, 77], [437, 84], [465, 84], [465, 103], [493, 103], [493, 128], [425, 128], [425, 119], [410, 119]] },
  { position: 8, typologyId: 'D2', shape: [[417, 131], [425, 131], [425, 128], [493, 128], [493, 152], [468, 152], [468, 172], [440, 172], [440, 180], [412, 180], [412, 172], [417, 172]] },
  { position: 9, typologyId: 'C3', shape: [[345, 131], [417, 131], [417, 172], [395, 172], [395, 180], [365, 180], [365, 172], [345, 172]] },
]

const commonArea = (id: string, label: string, shape: readonly Point[]): CommonArea => ({
  id,
  label,
  shape,
  labelPoint: centroid(shape),
})

export const plateCommonAreas: readonly CommonArea[] = [
  commonArea('corridor', 'Circulación', [[187, 119], [425, 119], [425, 131], [187, 131]]),
  commonArea('core', 'Escaleras / ascensor', [[250, 131], [345, 131], [345, 172], [322, 172], [322, 180], [270, 180], [270, 172], [250, 172]]),
]

/** On floor 1, slot 1 is the access hall instead of an apartment. */
export const accessHall = commonArea(
  'access-hall',
  'Hall de acceso',
  plateSlots.find((slot) => slot.position === 1)!.shape,
)
