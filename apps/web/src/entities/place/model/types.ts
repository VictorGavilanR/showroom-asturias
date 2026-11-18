import type { LatLng } from '@/shared/lib/geo'

export type PlaceCategory = 'health' | 'education' | 'supermarket' | 'park'

export type Place = {
  id: string
  name: string
  category: PlaceCategory
  position: LatLng
}
