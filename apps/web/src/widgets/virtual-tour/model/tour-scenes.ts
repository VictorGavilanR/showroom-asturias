import {
  tourEntranceImage,
  tourKitchenImage,
  tourLivingImage,
  tourMainBathroomImage,
  tourMainBedroomImage,
  tourSecondBathroomImage,
  tourSecondBedroomImage,
  tourTerraceImage,
  tourEntranceThumb,
  tourLivingThumb,
  tourKitchenThumb,
  tourTerraceThumb,
  tourMainBedroomThumb,
  tourSecondBedroomThumb,
  tourMainBathroomThumb,
  tourSecondBathroomThumb,
} from '@/shared/assets/images/tour'

export type TourSceneId =
  | 'entrance'
  | 'living'
  | 'kitchen'
  | 'terrace'
  | 'main-bedroom'
  | 'second-bedroom'
  | 'main-bathroom'
  | 'second-bathroom'

/** Doorway to another room: where it sits in this panorama and where the camera looks on arrival. */
export type TourLink = {
  to: TourSceneId
  yawDeg: number
  pitchDeg: number
  arrivalYawDeg: number
  arrivalPitchDeg: number
}

export type TourScene = {
  id: TourSceneId
  title: string
  image: string
  /** Small preview for the room strip. */
  thumb: string
  /** Vertical field covered by the image (180 for a full equirectangular). */
  verticalCoverageDeg: number
  initialYawDeg: number
  initialPitchDeg: number
  /** Disabled scenes show as "Próximamente" and their links are skipped. */
  isEnabled: boolean
  links: readonly TourLink[]
}

const link = (
  to: TourSceneId,
  yawDeg: number,
  pitchDeg: number,
  arrivalYawDeg: number,
): TourLink => ({ to, yawDeg, pitchDeg, arrivalYawDeg, arrivalPitchDeg: 0 })

/**
 * Demo tour shared by every unit (equirectangular 2:1 panoramas), in strip order.
 * Link angles were calibrated on these images; re-check them if a panorama changes.
 */
export const tourScenes: readonly TourScene[] = [
  {
    id: 'entrance',
    title: 'Acceso',
    image: tourEntranceImage,
    thumb: tourEntranceThumb,
    verticalCoverageDeg: 180,
    initialYawDeg: 0,
    initialPitchDeg: 0,
    isEnabled: true,
    links: [
      link('living', -120, -10, 65),
      link('kitchen', -60, -10, -50),
      link('main-bedroom', 51, -10, -30),
      link('second-bedroom', 180, -8, 20),
      link('main-bathroom', 113, -10, -40),
      link('second-bathroom', 150, -8, -45),
    ],
  },
  {
    id: 'living',
    title: 'Living',
    image: tourLivingImage,
    thumb: tourLivingThumb,
    verticalCoverageDeg: 180,
    initialYawDeg: 20,
    initialPitchDeg: 0,
    isEnabled: true,
    links: [
      link('entrance', -106, -17, 60),
      link('terrace', 65, -8, 60),
      link('kitchen', 111, -8, 70),
      link('main-bedroom', -95, -3, -30),
      link('second-bedroom', -104, 5, 20),
    ],
  },
  {
    id: 'kitchen',
    title: 'Cocina',
    image: tourKitchenImage,
    thumb: tourKitchenThumb,
    verticalCoverageDeg: 180,
    initialYawDeg: -20,
    initialPitchDeg: 0,
    isEnabled: true,
    links: [link('entrance', 130, -10, 120), link('living', -107, -5, -70)],
  },
  {
    id: 'terrace',
    title: 'Terraza',
    image: tourTerraceImage,
    thumb: tourTerraceThumb,
    verticalCoverageDeg: 180,
    initialYawDeg: 55,
    initialPitchDeg: 0,
    isEnabled: true,
    links: [link('living', -113, -8, -115)],
  },
  {
    id: 'main-bedroom',
    title: 'Dormitorio principal',
    image: tourMainBedroomImage,
    thumb: tourMainBedroomThumb,
    verticalCoverageDeg: 180,
    initialYawDeg: -20,
    initialPitchDeg: 0,
    isEnabled: true,
    links: [link('entrance', 123, -14, -130), link('living', 134, -2, 65)],
  },
  {
    id: 'second-bedroom',
    title: 'Dormitorio secundario',
    image: tourSecondBedroomImage,
    thumb: tourSecondBedroomThumb,
    verticalCoverageDeg: 180,
    initialYawDeg: 10,
    initialPitchDeg: 0,
    isEnabled: true,
    links: [link('living', -104, -12, 65)],
  },
  {
    id: 'main-bathroom',
    title: 'Baño principal',
    image: tourMainBathroomImage,
    thumb: tourMainBathroomThumb,
    verticalCoverageDeg: 180,
    initialYawDeg: -40,
    initialPitchDeg: 0,
    isEnabled: true,
    links: [link('entrance', 145, -10, -68)],
  },
  // Disabled, as in the previous showroom: its panorama is low resolution.
  {
    id: 'second-bathroom',
    title: 'Segundo baño',
    image: tourSecondBathroomImage,
    thumb: tourSecondBathroomThumb,
    verticalCoverageDeg: 180,
    initialYawDeg: -40,
    initialPitchDeg: 0,
    isEnabled: false,
    links: [link('entrance', 133, -10, -40)],
  },
]

export const TOUR_TITLE = 'Recorrido virtual'
export const TOUR_NOTE = 'Recorrido ilustrativo — terminaciones y mobiliario referenciales'
export const TOUR_START_SCENE: TourSceneId = 'entrance'

const scenesById = new Map(tourScenes.map((scene) => [scene.id, scene]))

export const getTourScene = (id: TourSceneId): TourScene => scenesById.get(id) ?? tourScenes[0]

export const enabledTourScenes = tourScenes.filter((scene) => scene.isEnabled)

/** Links whose destination is enabled. */
export const enabledLinks = (scene: TourScene) =>
  scene.links.filter((sceneLink) => getTourScene(sceneLink.to).isEnabled)
