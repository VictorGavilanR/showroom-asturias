import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import { ArrowRight, Pointer } from 'lucide-react'

import type { FloorNumber } from '@/entities/floor'
import type { TypologyId } from '@/entities/unit'
import { FloorSelector } from '@/features/select-floor'
import { ShareQrButton } from '@/features/share-qr'
import { SceneSwitcher, type SceneId } from '@/features/switch-scene'
import { FullscreenButton } from '@/features/toggle-fullscreen'
import { NightModeToggle } from '@/features/toggle-night-mode'
import { heroBuildingImage, logoImage } from '@/shared/assets/images'
import { heroVideoMp4, heroVideoWebm } from '@/shared/assets/videos'
import { cn } from '@/shared/lib/utils'
import { BackgroundVideo, Button, FloatingHint } from '@/shared/ui'
import {
  BuildingScenes,
  type BuildingScenesHandle,
  type FocusArea,
} from '@/widgets/building-scenes'
import { FloorPanel } from '@/widgets/floor-panel'
import { SideMenu } from '@/widgets/side-menu'

// Leaflet is heavy: load the map only when the location section is opened.
const LocationMap = lazy(() =>
  import('@/widgets/location-map').then((module) => ({ default: module.LocationMap })),
)

/** Hides floating controls while a cinematic video plays. */
const controlsVisibility = (isHidden: boolean) =>
  cn('transition-opacity duration-500', isHidden && 'pointer-events-none opacity-0')

/** Scenes whose render lets the user pick a floor. */
const FLOOR_PICKER_SCENES: readonly SceneId[] = ['front', 'aerial']

// Photo Sphere Viewer (three.js) is heavy: load the tour only when it is opened.
const VirtualTour = lazy(() =>
  import('@/widgets/virtual-tour').then((module) => ({ default: module.VirtualTour })),
)

/** Same breakpoint as Tailwind's `md`, where the floor panel moves to the right side. */
const MD_QUERY = '(min-width: 48rem)'
/** Space kept clear below the top toolbar on mobile, in px (`top-20`, as on desktop). */
const MOBILE_TOP_CLEARANCE = 80

/**
 * Viewport area left free by the open floor panel: from md up, left of the panel (its
 * wrapper also spans the toolbar-free band); below md, above the floor strip and sheet.
 */
function measureFocusArea(panel: HTMLElement): FocusArea {
  const rect = panel.getBoundingClientRect()
  if (window.matchMedia(MD_QUERY).matches) {
    return { left: 0, top: rect.top, right: rect.left, bottom: rect.bottom }
  }
  return { left: 0, top: MOBILE_TOP_CLEARANCE, right: window.innerWidth, bottom: rect.top }
}

export function HomePage() {
  const scenesRef = useRef<BuildingScenesHandle>(null)
  const [isExploring, setIsExploring] = useState(false)
  const [isSceneVisible, setIsSceneVisible] = useState(false)
  const [isCinematicPlaying, setIsCinematicPlaying] = useState(false)
  const [isNight, setIsNight] = useState(false)
  const [activeScene, setActiveScene] = useState<SceneId>('front')
  const [isLocationOpen, setIsLocationOpen] = useState(false)
  const [selectedFloor, setSelectedFloor] = useState<FloorNumber | null>(null)
  const [hoveredFloor, setHoveredFloor] = useState<FloorNumber | null>(null)
  // Lifted so the aerial roof and the floor panel share the same unit selection.
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null)
  const [hoveredUnitId, setHoveredUnitId] = useState<string | null>(null)
  const [focusArea, setFocusArea] = useState<FocusArea | null>(null)

  // Tracks the open panel's wrapper, so the building render moves into the free area.
  const floorPanelRef = useCallback((element: HTMLDivElement | null) => {
    if (!element) return
    const measure = () => setFocusArea(measureFocusArea(element))
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      setFocusArea(null)
    }
  }, [])

  /** Changes (or clears) the floor; unit selection never carries over to another floor. */
  const selectFloor = (floor: FloorNumber | null) => {
    if (floor === selectedFloor) return
    setSelectedFloor(floor)
    setSelectedUnitId(null)
    setHoveredUnitId(null)
  }

  const floorSelection = {
    selectedFloor,
    hoveredFloor,
    onSelect: selectFloor,
    onHover: setHoveredFloor,
  }
  const unitSelection = {
    selectedUnitId,
    hoveredUnitId,
    onSelectUnit: setSelectedUnitId,
    onHoverUnit: setHoveredUnitId,
  }
  const isFloorPickerVisible = isSceneVisible && FLOOR_PICKER_SCENES.includes(activeScene)

  const [tour, setTour] = useState<{ context: string; typologyId: TypologyId } | null>(null)

  const closeLocation = useCallback(() => setIsLocationOpen(false), [])
  const closeTour = useCallback(() => setTour(null), [])
  const handleFirstReveal = useCallback(() => setIsSceneVisible(true), [])

  const goToFacade = () => {
    setIsExploring(true)
    setIsNight(false)
    setActiveScene('front')
    scenesRef.current?.skipToFront()
  }

  const startExploring = () => {
    setIsExploring(true)
    scenesRef.current?.start()
  }

  const changeScene = (scene: SceneId) => {
    // Only the front scene has a night render.
    if (scene !== 'front') setIsNight(false)
    setActiveScene(scene)
    scenesRef.current?.goTo(scene)
  }

  return (
    <main className="relative isolate flex min-h-svh items-center justify-center overflow-hidden px-4 short:py-4">
      {isExploring && (
        <header
          className={cn(
            'absolute safe-top-4 safe-left-4 z-30 flex items-center gap-2 animate-in fade-in duration-700',
            controlsVisibility(isCinematicPlaying),
          )}
          inert={isCinematicPlaying}
        >
          <SideMenu onGoHome={goToFacade} onOpenLocation={() => setIsLocationOpen(true)} />
          <div className="glass hidden h-12 items-center rounded-md px-4 sm:flex">
            <img src={logoImage} alt="Asturias 3 Departamentos" className="h-8 w-auto" />
          </div>
        </header>
      )}

      <div
        className={cn('absolute safe-top-4 safe-right-4 z-30 flex gap-2', controlsVisibility(isCinematicPlaying))}
        inert={isCinematicPlaying}
      >
        {isSceneVisible && activeScene === 'front' && (
          <NightModeToggle
            isNight={isNight}
            onToggle={() => setIsNight((current) => !current)}
            className="animate-in fade-in [--tw-animation-duration:500ms]"
          />
        )}
        <ShareQrButton />
        <FullscreenButton />
      </div>

      <img
        src={heroBuildingImage}
        alt="Vista aérea del edificio Asturias 3 entre las nubes"
        className="absolute inset-0 -z-30 h-full w-full object-cover"
      />
      <BackgroundVideo
        webmSrc={heroVideoWebm}
        mp4Src={heroVideoMp4}
        poster={heroBuildingImage}
        autoPlay
        preload="auto"
        className="-z-20 motion-reduce:hidden"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgb(255_255_255/0.85)_0%,rgb(255_255_255/0.4)_45%,transparent_75%)]"
      />

      <section
        className={cn(
          'flex max-w-2xl flex-col items-center gap-6 text-center transition-opacity duration-500 short:gap-3',
          isExploring && 'pointer-events-none opacity-0',
        )}
        inert={isExploring}
      >
        <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.3em] text-primary/80 uppercase animate-in fade-in duration-1000 fill-mode-backwards">
          <span aria-hidden="true" className="h-px w-8 bg-primary/40" />
          Valle Noble · Concepción
          <span aria-hidden="true" className="h-px w-8 bg-primary/40" />
        </p>

        <h1 className="animate-in fade-in zoom-in-95 slide-in-from-bottom-4 delay-200 duration-1000 fill-mode-backwards">
          <img
            src={logoImage}
            alt="Asturias 3 Departamentos"
            className="w-[min(18rem,80vw)] drop-shadow-[0_2px_16px_rgb(255_255_255/0.9)] sm:w-96 md:w-md short:w-56"
          />
        </h1>

        <div className="flex flex-col items-center gap-4 animate-in fade-in slide-in-from-bottom-3 delay-700 duration-1000 fill-mode-backwards">
          <span aria-hidden="true" className="h-0.5 w-12 rounded-full bg-brand-secondary" />
          <p className="text-body text-lg text-primary sm:text-xl short:text-base">
            Nuevo edificio en barrio Valle Noble.
            <br />
            <span className="font-heading font-bold">Departamentos de 2 y 3 dormitorios</span>
          </p>
        </div>

        <Button
          size="lg"
          onClick={startExploring}
          className="group h-14 gap-3 px-10 text-lg short:h-12 font-semibold shadow-lg transition-all animate-in fade-in slide-in-from-bottom-3 [--tw-animation-delay:1000ms] [--tw-animation-duration:1000ms] fill-mode-backwards hover:-translate-y-0.5 hover:shadow-xl"
        >
          Explorar el edificio
          <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
        </Button>
      </section>

      <BuildingScenes
        ref={scenesRef}
        isActive={isExploring}
        isNight={isNight}
        onFirstReveal={handleFirstReveal}
        onCinematicChange={setIsCinematicPlaying}
        floorSelection={{ ...floorSelection, ...unitSelection }}
        focusArea={focusArea}
      />

      {isFloorPickerVisible && (
        // The wrapper reserves the free band between the top toolbar and the bottom
        // switcher; the list scrolls when it does not fit. On mobile, while a floor is
        // open, the horizontal strip above the sheet replaces it.
        <div
          data-floor-panel-safe
          className={cn(
            'pointer-events-none absolute top-20 safe-right-4 bottom-36 z-30 flex flex-col justify-center animate-in fade-in slide-in-from-right-4 [--tw-animation-duration:600ms]',
            selectedFloor ? 'max-md:hidden md:short:bottom-4' : 'short:bottom-4',
            controlsVisibility(isCinematicPlaying),
          )}
          inert={isCinematicPlaying}
        >
          <FloorSelector {...floorSelection} className="pointer-events-auto" />
        </div>
      )}

      {isFloorPickerVisible && selectedFloor && (
        // Below md: floor strip + bottom sheet. From md up: side panel left of the floor list.
        <div
          ref={floorPanelRef}
          className={cn(
            'absolute inset-x-0 bottom-0 z-40 flex max-h-[calc(62svh+4rem)] flex-col gap-2 md:inset-x-auto md:top-20 md:right-[76px] md:bottom-24 md:max-h-none md:w-[380px]',
            controlsVisibility(isCinematicPlaying),
          )}
          inert={isCinematicPlaying}
        >
          <div data-floor-panel-safe className="flex justify-center px-4 md:hidden">
            <FloorSelector {...floorSelection} orientation="horizontal" />
          </div>
          <FloorPanel
            key={selectedFloor}
            floor={selectedFloor}
            onClose={() => selectFloor(null)}
            selectedUnitId={selectedUnitId}
            onSelectedUnitChange={setSelectedUnitId}
            hoveredUnitId={hoveredUnitId}
            onHoveredUnitChange={setHoveredUnitId}
            onOpenTour={(unit) =>
              setTour({
                context: `Depto ${unit.code} · Tipología ${unit.typology.id}`,
                typologyId: unit.typology.id,
              })
            }
            className="min-h-0 w-full flex-1"
          />
        </div>
      )}

      {isSceneVisible && (
        <div
          className={cn(
            'absolute safe-bottom-6 left-1/2 z-30 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 flex-col items-center gap-3',
            // On mobile the open floor sheet owns the bottom of the screen.
            isFloorPickerVisible && selectedFloor && 'max-md:hidden',
            controlsVisibility(isCinematicPlaying),
          )}
          inert={isCinematicPlaying}
        >
          {/* Remounted per scene, once its video ends, so each scene shows its own hint. */}
          {!isCinematicPlaying && (
            <FloatingHint
              key={activeScene}
              icon={<Pointer />}
              duration={9000}
              className="delay-1500 fill-mode-backwards"
            >
              {activeScene === 'aerial' ? (
                'Elige un piso para ver sus departamentos'
              ) : (
                <>
                  <span className="[@media(hover:hover)]:hidden">
                    Toca un piso del edificio para ver detalles
                  </span>
                  <span className="[@media(hover:none)]:hidden">
                    Pasa el cursor sobre el edificio para ver detalles
                  </span>
                </>
              )}
            </FloatingHint>
          )}
          <SceneSwitcher
            activeScene={activeScene}
            onSceneChange={changeScene}
            className="animate-in fade-in delay-1000 fill-mode-backwards duration-500"
          />
        </div>
      )}

      {tour && (
        <Suspense fallback={null}>
          <VirtualTour context={tour.context} typologyId={tour.typologyId} onClose={closeTour} />
        </Suspense>
      )}

      {isLocationOpen && (
        <Suspense fallback={null}>
          <LocationMap onClose={closeLocation} />
        </Suspense>
      )}
    </main>
  )
}
