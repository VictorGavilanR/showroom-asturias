import type { FloorNumber } from '@/entities/floor'

import type { SlotPosition, UnitStatus } from './types'

/**
 * Availability is a placeholder (taken from the previous showroom demo) until the
 * sales team provides the real status. While true, the UI labels it as referential.
 */
export const IS_AVAILABILITY_DEMO = true

/** Units that are not available, per floor and slot. Every other unit is available. */
export const unavailableUnits: Partial<
  Record<FloorNumber, Partial<Record<SlotPosition, Exclude<UnitStatus, 'available'>>>>
> = {
  1: { 3: 'sold', 7: 'reserved' },
  2: { 2: 'sold', 5: 'reserved', 9: 'sold' },
  3: { 1: 'sold', 4: 'reserved' },
  4: { 6: 'sold', 8: 'reserved' },
  5: { 2: 'reserved', 7: 'sold' },
  6: { 3: 'reserved', 5: 'sold', 9: 'reserved' },
}
