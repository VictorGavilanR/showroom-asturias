import { type TypologyId, typologies } from '@/entities/unit'

import { type TourScene, type TourSceneId, tourScenes } from './tour-scenes'

/** Point on a plan image, in % of its width/height. */
type PlanPoint = { x: number; y: number }

type PlanLayout = {
  width: number
  height: number
  /** Area of the plan image shown in the minimap, in %. */
  crop: { x: number; y: number; width: number; height: number }
  /** Where each room's panorama was taken. */
  points: Partial<Record<TourSceneId, PlanPoint>>
}

/** How a panorama is oriented on the plan: plan bearing = offsetDeg + view yaw. */
export type SceneHeading = { offsetDeg: number; residualDeg: number; samples: number }

export type TourPlan = PlanLayout & {
  typologyId: TypologyId
  image: string
  headings: Partial<Record<TourSceneId, SceneHeading>>
}

const RAD_TO_DEG = 180 / Math.PI
const DEG_TO_RAD = Math.PI / 180

const wrapDeg = (deg: number) => ((((deg + 180) % 360) + 360) % 360) - 180

/** Bearing from one plan point to another (0° = up), correcting for the plan's aspect. */
const bearing = (from: PlanPoint, to: PlanPoint, aspect: number) =>
  wrapDeg(Math.atan2((to.x - from.x) * aspect, -(to.y - from.y)) * RAD_TO_DEG)

const circularMean = (angles: number[]) => {
  let sin = 0
  let cos = 0
  for (const angle of angles) {
    sin += Math.sin(angle * DEG_TO_RAD)
    cos += Math.cos(angle * DEG_TO_RAD)
  }
  return wrapDeg(Math.atan2(sin, cos) * RAD_TO_DEG)
}

/**
 * Derives each panorama's orientation on the plan by comparing the plan bearing to
 * each linked room with the doorway's yaw in the panorama. Rooms without usable links
 * borrow the heading of a connected room.
 */
function computeHeadings(
  scenes: readonly TourScene[],
  points: PlanLayout['points'],
  aspect: number,
): TourPlan['headings'] {
  const headings: TourPlan['headings'] = {}

  for (const scene of scenes) {
    const origin = points[scene.id]
    if (!origin) continue
    const samples: number[] = []
    for (const sceneLink of scene.links) {
      const target = points[sceneLink.to]
      if (target && sceneLink.to !== scene.id) {
        samples.push(wrapDeg(bearing(origin, target, aspect) - sceneLink.yawDeg))
      }
    }
    if (samples.length === 0) continue
    const offsetDeg = circularMean(samples)
    const residualDeg = Math.max(...samples.map((sample) => Math.abs(wrapDeg(sample - offsetDeg))))
    headings[scene.id] = { offsetDeg, residualDeg, samples: samples.length }
  }

  for (const scene of scenes) {
    if (!points[scene.id] || headings[scene.id]) continue
    const neighbors = [
      ...scene.links.map((sceneLink) => sceneLink.to),
      ...scenes.filter((other) => other.links.some((l) => l.to === scene.id)).map((other) => other.id),
    ]
    const donor = neighbors.find((id) => (headings[id]?.samples ?? 0) > 0)
    const donorHeading = donor ? headings[donor] : undefined
    if (donorHeading) headings[scene.id] = { ...donorHeading, samples: 0 }
  }

  return headings
}

const SHARED_C_LAYOUT: PlanLayout = {
  width: 901,
  height: 401,
  crop: { x: 23.3, y: 5, width: 53.3, height: 86 },
  points: {
    entrance: { x: 55.5, y: 17.5 },
    living: { x: 49.9, y: 61.1 },
    kitchen: { x: 47.7, y: 23.7 },
    terrace: { x: 48.8, y: 82.3 },
    'main-bedroom': { x: 31.1, y: 56.1 },
    'second-bedroom': { x: 67.7, y: 57.4 },
    'main-bathroom': { x: 29.4, y: 23.7 },
    'second-bathroom': { x: 66.6, y: 20 },
  },
}

/** Where each room sits on every typology plan (calibrated on the plan images). */
const planLayouts: Record<TypologyId, PlanLayout> = {
  B1: {
    width: 900,
    height: 400,
    crop: { x: 20.6, y: 3.8, width: 59.4, height: 90 },
    points: {
      entrance: { x: 38.3, y: 80 },
      living: { x: 31.1, y: 41.2 },
      kitchen: { x: 28.3, y: 72.5 },
      terrace: { x: 33.3, y: 17.5 },
      'main-bedroom': { x: 71.1, y: 47.5 },
      'second-bedroom': { x: 49.4, y: 50 },
      'main-bathroom': { x: 71.1, y: 80 },
    },
  },
  B2: {
    width: 900,
    height: 401,
    crop: { x: 22.2, y: 7.5, width: 55.6, height: 81 },
    points: {
      entrance: { x: 39.4, y: 79.8 },
      living: { x: 33.3, y: 39.9 },
      kitchen: { x: 30, y: 72.3 },
      terrace: { x: 34.4, y: 17.5 },
      'main-bedroom': { x: 69.4, y: 44.9 },
      'second-bedroom': { x: 49.4, y: 47.4 },
      'main-bathroom': { x: 68.9, y: 76.1 },
    },
  },
  C1: {
    width: 901,
    height: 401,
    crop: { x: 22.2, y: 8.7, width: 51.6, height: 78.6 },
    points: {
      entrance: { x: 40.8, y: 71.1 },
      living: { x: 36.6, y: 43.6 },
      kitchen: { x: 30.5, y: 72.3 },
      terrace: { x: 32.2, y: 20 },
      'main-bedroom': { x: 64.9, y: 47.4 },
      'second-bedroom': { x: 49.9, y: 37.4 },
      'main-bathroom': { x: 66, y: 74.8 },
      'second-bathroom': { x: 48.8, y: 74.8 },
    },
  },
  C2: SHARED_C_LAYOUT,
  C3: SHARED_C_LAYOUT,
  D1: {
    width: 901,
    height: 401,
    crop: { x: 17.8, y: 3, width: 64.9, height: 95.3 },
    points: {
      entrance: { x: 26.1, y: 71.1 },
      living: { x: 30, y: 34.9 },
      kitchen: { x: 37.7, y: 77.3 },
      terrace: { x: 32.2, y: 12.5 },
      'main-bedroom': { x: 71, y: 74.8 },
      'second-bedroom': { x: 44.4, y: 39.9 },
      'main-bathroom': { x: 51.1, y: 83.5 },
    },
  },
  D2: {
    width: 901,
    height: 401,
    crop: { x: 23.3, y: 5, width: 53.3, height: 86 },
    points: {
      entrance: { x: 28.3, y: 21.2 },
      living: { x: 32.2, y: 61.1 },
      kitchen: { x: 37.7, y: 22.4 },
      terrace: { x: 34.4, y: 82.3 },
      'main-bedroom': { x: 67.1, y: 24.9 },
      'second-bedroom': { x: 45.5, y: 57.4 },
      'main-bathroom': { x: 51.1, y: 18.7 },
    },
  },
  E1: {
    width: 901,
    height: 401,
    crop: { x: 15, y: 11.2, width: 66.6, height: 77.3 },
    points: {
      entrance: { x: 68.3, y: 74.8 },
      living: { x: 62.7, y: 39.9 },
      kitchen: { x: 74.4, y: 44.9 },
      terrace: { x: 63.8, y: 22.4 },
      'main-bedroom': { x: 23.3, y: 46.1 },
      'second-bedroom': { x: 39.4, y: 33.7 },
      'main-bathroom': { x: 22.8, y: 74.8 },
      'second-bathroom': { x: 47.7, y: 74.8 },
    },
  },
  E2: {
    width: 901,
    height: 401,
    crop: { x: 15, y: 8.7, width: 67.7, height: 79.8 },
    points: {
      entrance: { x: 74.9, y: 24.9 },
      living: { x: 64.4, y: 56.1 },
      kitchen: { x: 76, y: 54.9 },
      terrace: { x: 64.9, y: 76.1 },
      'main-bedroom': { x: 23.9, y: 49.9 },
      'second-bedroom': { x: 40, y: 62.3 },
      'main-bathroom': { x: 23.9, y: 22.4 },
      'second-bathroom': { x: 48.3, y: 22.4 },
    },
  },
}

const tourPlanCache = new Map<TypologyId, TourPlan>()

export function getTourPlan(typologyId: TypologyId): TourPlan {
  const cached = tourPlanCache.get(typologyId)
  if (cached) return cached
  const layout = planLayouts[typologyId]
  const plan: TourPlan = {
    ...layout,
    typologyId,
    image: typologies[typologyId].planImage,
    headings: computeHeadings(tourScenes, layout.points, layout.width / layout.height),
  }
  tourPlanCache.set(typologyId, plan)
  return plan
}
