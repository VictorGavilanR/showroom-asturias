import type { UnitStatus } from '../model/types'

/** Dot color per status, shared by badges, legends and lists. */
export const unitStatusDotClass: Record<UnitStatus, string> = {
  available: 'bg-unit-available',
  reserved: 'bg-unit-reserved',
  sold: 'bg-unit-sold',
}

/** Plan fill per status (idle and highlighted). */
export const unitStatusFillClass: Record<UnitStatus, { idle: string; active: string }> = {
  available: { idle: 'fill-unit-available/35', active: 'fill-unit-available/70' },
  reserved: { idle: 'fill-unit-reserved/35', active: 'fill-unit-reserved/65' },
  sold: { idle: 'fill-unit-sold/40', active: 'fill-unit-sold/70' },
}
