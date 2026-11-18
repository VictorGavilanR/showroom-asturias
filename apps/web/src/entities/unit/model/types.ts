import type { FloorNumber } from '@/entities/floor'

export type Point = readonly [x: number, y: number]

export type UnitStatus = 'available' | 'reserved' | 'sold'

export type TypologyId = 'B1' | 'B2' | 'C1' | 'C2' | 'C3' | 'D1' | 'D2' | 'E1' | 'E2'

export type Typology = {
  id: TypologyId
  bedrooms: number
  bathrooms: number
  usefulAreaM2: number
  terraceAreaM2: number
  totalAreaM2: number
  planImage: string
}

/** Position of a unit on the floor plate (1–9, same on every floor). */
export type SlotPosition = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9

export type Unit = {
  id: string
  /** Sales code: floor × 10 + position, e.g. "305". */
  code: string
  floor: FloorNumber
  position: SlotPosition
  typology: Typology
  status: UnitStatus
  shape: readonly Point[]
  labelPoint: Point
}

export type CommonArea = {
  id: string
  label: string
  shape: readonly Point[]
  labelPoint: Point
}
