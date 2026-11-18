export {
  formatArea,
  formatAvailable,
  formatBathrooms,
  formatBedrooms,
  unitStatusLabel,
} from './lib/format'
export { unitStatusDotClass, unitStatusFillClass } from './lib/status-styles'
export { IS_AVAILABILITY_DEMO } from './model/availability'
export { PLATE_VIEWBOX } from './model/floor-plate'
export { typologies } from './model/typologies'
export type { CommonArea, Typology, TypologyId, Unit, UnitStatus } from './model/types'
export { countAvailableUnits, type FloorPlan, getFloorPlan } from './model/units'
export { UnitStatusBadge } from './ui/UnitStatusBadge'
