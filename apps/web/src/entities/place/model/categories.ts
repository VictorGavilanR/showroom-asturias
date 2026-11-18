import { GraduationCap, HeartPulse, ShoppingCart, Trees, type LucideIcon } from 'lucide-react'

import type { PlaceCategory } from './types'

export type PlaceCategoryConfig = {
  id: PlaceCategory
  label: string
  icon: LucideIcon
  /** CSS color token defined in global.css. */
  colorVar: string
}

export const placeCategories: readonly PlaceCategoryConfig[] = [
  { id: 'health', label: 'Salud', icon: HeartPulse, colorVar: 'var(--place-health)' },
  { id: 'education', label: 'Educación', icon: GraduationCap, colorVar: 'var(--place-education)' },
  { id: 'supermarket', label: 'Supermercados', icon: ShoppingCart, colorVar: 'var(--place-supermarket)' },
  { id: 'park', label: 'Áreas verdes', icon: Trees, colorVar: 'var(--place-park)' },
]

export const placeCategoryById = Object.fromEntries(
  placeCategories.map((category) => [category.id, category]),
) as Record<PlaceCategory, PlaceCategoryConfig>
