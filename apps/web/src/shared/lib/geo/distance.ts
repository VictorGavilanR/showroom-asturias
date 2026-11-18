export type LatLng = { lat: number; lng: number }

const EARTH_RADIUS_METERS = 6_371_000

const toRadians = (degrees: number) => (degrees * Math.PI) / 180

/** Straight-line (great-circle) distance between two points, using the Haversine formula. */
export function distanceInMeters(from: LatLng, to: LatLng): number {
  const deltaLat = toRadians(to.lat - from.lat)
  const deltaLng = toRadians(to.lng - from.lng)
  const a =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(deltaLng / 2) ** 2

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(a))
}

/** Average adult walking speed (~4.8 km/h). */
const WALKING_METERS_PER_MINUTE = 80

/** Approximate walking time in whole minutes (at least 1). */
export function walkingMinutes(meters: number): number {
  return Math.max(1, Math.round(meters / WALKING_METERS_PER_MINUTE))
}

/** Formats a distance for display, e.g. "850 m" or "2,4 km". */
export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`
  return `${(meters / 1000).toLocaleString('es-CL', { maximumFractionDigits: 1 })} km`
}
