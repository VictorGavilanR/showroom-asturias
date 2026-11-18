import {
  planB1Image,
  planB2Image,
  planC1Image,
  planC2Image,
  planC3Image,
  planD1Image,
  planD2Image,
  planE1Image,
  planE2Image,
} from '@/shared/assets/images/plans'

import type { Typology, TypologyId } from './types'

/** Apartment typologies of the project, with their surfaces in m². */
export const typologies: Record<TypologyId, Typology> = {
  B1: { id: 'B1', bedrooms: 2, bathrooms: 1, usefulAreaM2: 37.98, terraceAreaM2: 4.1, totalAreaM2: 42.08, planImage: planB1Image },
  B2: { id: 'B2', bedrooms: 2, bathrooms: 1, usefulAreaM2: 42.98, terraceAreaM2: 3.31, totalAreaM2: 46.29, planImage: planB2Image },
  C1: { id: 'C1', bedrooms: 2, bathrooms: 2, usefulAreaM2: 45.19, terraceAreaM2: 3.44, totalAreaM2: 48.63, planImage: planC1Image },
  C2: { id: 'C2', bedrooms: 2, bathrooms: 2, usefulAreaM2: 45.72, terraceAreaM2: 3.04, totalAreaM2: 48.76, planImage: planC2Image },
  C3: { id: 'C3', bedrooms: 2, bathrooms: 2, usefulAreaM2: 45.81, terraceAreaM2: 3.04, totalAreaM2: 48.85, planImage: planC3Image },
  D1: { id: 'D1', bedrooms: 3, bathrooms: 1, usefulAreaM2: 45.8, terraceAreaM2: 2.71, totalAreaM2: 48.51, planImage: planD1Image },
  D2: { id: 'D2', bedrooms: 3, bathrooms: 1, usefulAreaM2: 46.86, terraceAreaM2: 2.71, totalAreaM2: 49.57, planImage: planD2Image },
  E1: { id: 'E1', bedrooms: 3, bathrooms: 2, usefulAreaM2: 58.41, terraceAreaM2: 2.44, totalAreaM2: 60.85, planImage: planE1Image },
  E2: { id: 'E2', bedrooms: 3, bathrooms: 2, usefulAreaM2: 59.8, terraceAreaM2: 2.44, totalAreaM2: 62.24, planImage: planE2Image },
}
