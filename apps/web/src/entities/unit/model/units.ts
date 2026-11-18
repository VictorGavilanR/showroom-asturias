import { FLOOR_NUMBERS, type FloorNumber } from '@/entities/floor'

import { unavailableUnits } from './availability'
import { accessHall, centroid, plateCommonAreas, plateSlots } from './floor-plate'
import { typologies } from './typologies'
import type { CommonArea, Unit } from './types'

export type FloorPlan = {
  floor: FloorNumber
  units: readonly Unit[]
  commonAreas: readonly CommonArea[]
}

function buildFloorPlan(floor: FloorNumber): FloorPlan {
  const hasAccessHall = floor === 1
  const units = plateSlots
    .filter((slot) => !(hasAccessHall && slot.position === 1))
    .map((slot): Unit => {
      const code = String(floor * 10 + slot.position)
      return {
        id: `unit-${code}`,
        code,
        floor,
        position: slot.position,
        typology: typologies[slot.typologyId],
        status: unavailableUnits[floor]?.[slot.position] ?? 'available',
        shape: slot.shape,
        labelPoint: centroid(slot.shape),
      }
    })

  return {
    floor,
    units,
    commonAreas: hasAccessHall ? [...plateCommonAreas, accessHall] : plateCommonAreas,
  }
}

const floorPlans = Object.fromEntries(
  FLOOR_NUMBERS.map((floor) => [floor, buildFloorPlan(floor)]),
) as Record<FloorNumber, FloorPlan>

export const getFloorPlan = (floor: FloorNumber): FloorPlan => floorPlans[floor]

export const countAvailableUnits = (floor: FloorNumber): number =>
  floorPlans[floor].units.filter((unit) => unit.status === 'available').length
