import { lazy, Suspense, useCallback, useRef, useState } from 'react'
import { ArrowRight, Pointer } from 'lucide-react'

import type { FloorNumber } from '@/entities/floor'
import type { TypologyId } from '@/entities/unit'
import { FloorSelector } from '@/features/select-floor'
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

import { RotateDeviceHint } from './RotateDeviceHint'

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

/** Where the floor panel is a right side panel: Tailwind's `md` up and landscape phones (`short`). */
const SIDE_PANEL_QUERY = '(min-width: 48rem), (max-height: 500px)'
/** Landscape phones (Tailwind `short`): the full-height side panel leaves little room. */
const SHORT_QUERY = '(max-height: 500px)'
/** Space kept clear below the top toolbar on mobile, in rem (`top-20`, as on desktop). */
const MOBILE_TOP_CLEARANCE = 5
/** Space kept clear above the scene switcher (and its hint), in rem. */
const BOTTOM_CLEARANCE = 6.25

/** Rem to px, following the root font size (smaller on phones, see `global.css`). */
function remToPx(rem: number) {
  return rem * Number.parseFloat(getComputedStyle(document.documentElement).fontSize)
}
/**
 * Viewports where the cover-cropped aerial render hides part of the roof: portrait
 * screens (sides cropped) and landscape phones (roof under the floor list).
 */
const AERIAL_FIT_QUERY = '(orientation: portrait), (max-height: 500px)'

/**
 * Viewport area left free by the open floor panel: from md up, left of the panel (its
 * wrapper also spans the toolbar-free band); on landscape phones, left of the full-height
 * panel and below the toolbar; below md, none (the sheet covers the whole screen).
 */
function measureFocusArea(panel: HTMLElement): FocusArea {
  const rect = panel.getBoundingClientRect()
  if (window.matchMedia(SHORT_QUERY).matches) {
    // The panel starts below the toolbar.
    return {
      left: 0,
      top: rect.top,
      right: rect.left,
      bottom: window.innerHeight,
      minScale: 0,
      isCompact: true,
    }
  }
  if (window.matchMedia(SIDE_PANEL_QUERY).matches) {
    return { left: 0, top: rect.top, right: rect.left, bottom: rect.bottom }
  }
  // Portrait phones: the sheet covers the render, which only shows blurred behind it.
  return { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight, isCovered: true }
}

/**
 * Area the whole aerial roof is fitted into while no floor is open, left of the floor
 * list and between the toolbar and the switcher; `null` where the render already fits.
 */
function measureAerialFitArea(floorList: HTMLElement): FocusArea | null {
  if (!window.matchMedia(AERIAL_FIT_QUERY).matches) return null
  // Layout offset (not the rect), so the list's slide-in transform is ignored.
  const right = floorList.offsetWidth > 0 ? floorList.offsetLeft : window.innerWidth
  return {
    left: 0,
    top: remToPx(MOBILE_TOP_CLEARANCE),
    right,
    bottom: window.innerHeight - remToPx(BOTTOM_CLEARANCE),
    minScale: 0,
  }
}

export function HomePage() {
  const scenesRef = useRef<BuildingScenesHandle>(null)
  const [isExploring, setIsExploring] = useState(false)
  const [isSceneVisible, setIsSceneVisible] = useState(false)
  const [isCinematicPlaying, setIsCinematicPlaying] = useState(false)
  const [isNight, setIsNight] = useState(false)
  const [isNightTransitioning, setIsNightTransitioning] = useState(false)
  const [activeScene, setActiveScene] = useState<SceneId>('front')
  const [isLocationOpen, setIsLocationOpen] = useState(false)
  const [selectedFloor, setSelectedFloor] = useState<FloorNumber | null>(null)
  const [hoveredFloor, setHoveredFloor] = useState<FloorNumber | null>(null)
  // Lifted so the aerial roof and the floor panel share the same unit selection.
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null)
  const [hoveredUnitId, setHoveredUnitId] = useState<string | null>(null)
  const [focusArea, setFocusArea] = useState<FocusArea | null>(null)
  const [aerialFitArea, setAerialFitArea] = useState<FocusArea | null>(null)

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

  // Tracks the floor list, so the aerial roof stays clear of it on narrow screens.
  const floorListRef = useCallback((element: HTMLDivElement | null) => {
    if (!element) return
    const measure = () => setAerialFitArea(measureAerialFitArea(element))
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      setAerialFitArea(null)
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

  const toggleNight = () => {
    const next = !isNight
    setIsNight(next)
    scenesRef.current?.playNightTransition(next)
  }

  const changeScene = (scene: SceneId) => {
    // Wait for the day/night timelapse, so two videos never overlap.
    if (isNightTransitioning) return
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
            onToggle={toggleNight}
            disabled={isNightTransitioning}
            className="animate-in fade-in [--tw-animation-duration:500ms]"
          />
        )}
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
        onNightTransitionChange={setIsNightTransitioning}
        floorSelection={{ ...floorSelection, ...unitSelection }}
        focusArea={focusArea}
        idleFocusAreas={{ aerial: aerialFitArea }}
      />

      {isFloorPickerVisible && (
        // The wrapper reserves the free band between the top toolbar and the bottom
        // switcher; the list scrolls when it does not fit. On mobile, while a floor is
        // open, the horizontal strip above the sheet replaces it.
        <div
          ref={floorListRef}
          data-floor-panel-safe
          className={cn(
            'pointer-events-none absolute top-20 safe-right-4 bottom-36 z-30 flex flex-col justify-center animate-in fade-in slide-in-from-right-4 [--tw-animation-duration:600ms]',
            selectedFloor ? 'max-md:not-short:hidden short:bottom-4' : 'short:bottom-4',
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
            // Below md: from just under the toolbar (safe top + 3rem buttons + gap) to the bottom.
            'absolute inset-x-0 top-[calc(max(1rem,env(safe-area-inset-top))+3.75rem)] bottom-0 z-40 flex flex-col gap-2 md:inset-x-auto md:top-20 md:right-[calc(max(1rem,env(safe-area-inset-right))+3.75rem)] md:bottom-24 md:w-[380px] short:inset-x-auto short:top-20 short:right-[calc(max(1rem,env(safe-area-inset-right))+3.75rem)] short:safe-bottom-3 short:w-[min(22.5rem,45vw)]',
            controlsVisibility(isCinematicPlaying),
          )}
          inert={isCinematicPlaying}
        >
          <div data-floor-panel-safe className="flex justify-center px-4 md:hidden short:hidden">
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
        // Below the toolbar, clear of the floor list, switcher and sheet.
        <div
          className={cn(
            'absolute top-20 left-1/2 z-30 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 justify-center',
            // The open floor panel (and the roof fitted above the sheet) owns this band.
            isFloorPickerVisible && selectedFloor && 'hidden',
            controlsVisibility(isCinematicPlaying),
          )}
          inert={isCinematicPlaying}
        >
          {/* Not armed while a floor is open, so a hidden hint never counts as shown. */}
          <RotateDeviceHint isEnabled={isSceneVisible && !(isFloorPickerVisible && selectedFloor)} />
        </div>
      )}

      {isSceneVisible && (
        <div
          className={cn(
            'absolute safe-bottom-6 left-1/2 z-30 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 flex-col items-center gap-3',
            // Landscape phones: hint beside the switcher, both clear of the floor list.
            'short:flex-row short:max-w-[calc(100%-2*(max(1rem,env(safe-area-inset-right))+3.75rem))]',
            // On mobile and landscape phones the open floor panel owns the screen.
            isFloorPickerVisible && selectedFloor && 'max-md:hidden short:hidden',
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
            className={cn(
              'animate-in fade-in delay-1000 fill-mode-backwards duration-500 transition-opacity',
              isNightTransitioning && 'pointer-events-none opacity-60',
            )}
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
