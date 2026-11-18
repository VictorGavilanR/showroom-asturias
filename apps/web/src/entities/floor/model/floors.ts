/** Residential floors of the building, from the lowest to the highest. */
export const FLOOR_NUMBERS = [1, 2, 3, 4, 5, 6] as const

export type FloorNumber = (typeof FLOOR_NUMBERS)[number]

export const floorLabel = (floor: FloorNumber) => `Piso ${floor}`
