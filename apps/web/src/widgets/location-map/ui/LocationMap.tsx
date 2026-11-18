import 'leaflet/dist/leaflet.css'
import './location-map.css'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  type DivIcon,
  latLngBounds,
  type Map as LeafletMap,
  type Marker as LeafletMarker,
} from 'leaflet'
import { ChevronDown, Navigation, X } from 'lucide-react'
import { MapContainer, Marker, Popup, TileLayer, ZoomControl } from 'react-leaflet'

import {
  nearbyPlaces,
  placeCategories,
  placeCategoryById,
  projectLocation,
  type PlaceCategory,
} from '@/entities/place'
import { distanceInMeters, formatDistance, walkingMinutes } from '@/shared/lib/geo'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui'

import { createPlaceIcon, createProjectIcon } from './marker-icons'

const PROJECT_NAME = 'Asturias 3'
const PROJECT_ADDRESS = 'Av. Costanera Andalién Sur 2430, Concepción, Región del Biobío'
const DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${projectLocation.lat},${projectLocation.lng}`

const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

const FOCUS_ZOOM = 16

type Filter = PlaceCategory | 'all'

const toTuple = ({ lat, lng }: { lat: number; lng: number }) => [lat, lng] as [number, number]

/** Translucent surface shared by the floating panels. */
const SURFACE_CLASSES = 'glass'

type LocationMapProps = {
  onClose: () => void
}

/** Full-screen map with the project and nearby services, filterable by category. */
export function LocationMap({ onClose }: LocationMapProps) {
  const mapRef = useRef<LeafletMap | null>(null)
  const markerRefs = useRef<Record<string, LeafletMarker>>({})
  const [filter, setFilter] = useState<Filter>('all')
  // Open by default only where it fits: wide screens that are not too short (landscape phones).
  const [isListOpen, setIsListOpen] = useState(
    () => window.matchMedia('(min-width: 768px) and (min-height: 501px)').matches,
  )

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const places = useMemo(
    () =>
      nearbyPlaces
        .map((place) => ({ ...place, distance: distanceInMeters(projectLocation, place.position) }))
        .sort((a, b) => a.distance - b.distance),
    [],
  )

  const visiblePlaces = filter === 'all' ? places : places.filter((place) => place.category === filter)

  const projectIcon = useMemo(() => createProjectIcon(), [])
  const placeIcons = useMemo(
    () =>
      Object.fromEntries(
        placeCategories.map(({ id, colorVar }) => [id, createPlaceIcon(colorVar)]),
      ) as Record<PlaceCategory, DivIcon>,
    [],
  )

  const initialBounds = useMemo(
    () => latLngBounds([toTuple(projectLocation), ...places.map((place) => toTuple(place.position))]),
    [places],
  )

  const focusPlace = (placeId: string) => {
    const map = mapRef.current
    const marker = markerRefs.current[placeId]
    if (!map || !marker) return
    map.once('moveend', () => marker.openPopup())
    map.flyTo(marker.getLatLng(), FOCUS_ZOOM, { duration: 0.8 })
  }

  const filters: { id: Filter; label: string; colorVar?: string }[] = [
    { id: 'all', label: 'Todos' },
    ...placeCategories.map(({ id, label, colorVar }) => ({ id, label, colorVar })),
  ]

  return (
    <section
      aria-label="Ubicación del proyecto"
      className="location-map fixed inset-0 z-40 animate-in bg-background duration-500 fade-in"
    >
      <MapContainer
        ref={mapRef}
        bounds={initialBounds}
        boundsOptions={{ padding: [80, 80] }}
        zoomControl={false}
        className="h-full w-full"
      >
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} maxZoom={19} />
        <ZoomControl position="bottomleft" />

        <Marker position={toTuple(projectLocation)} icon={projectIcon} zIndexOffset={1000}>
          <Popup>
            <p className="text-caption font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              El proyecto
            </p>
            <p className="font-heading text-base font-bold text-foreground">{PROJECT_NAME}</p>
            <p className="text-body-sm text-muted-foreground">{PROJECT_ADDRESS}</p>
          </Popup>
        </Marker>

        {visiblePlaces.map((place) => {
          const category = placeCategoryById[place.category]
          return (
            <Marker
              key={place.id}
              position={toTuple(place.position)}
              icon={placeIcons[place.category]}
              ref={(marker) => {
                if (marker) markerRefs.current[place.id] = marker
                else delete markerRefs.current[place.id]
              }}
            >
              <Popup>
                <p className="text-caption font-medium text-muted-foreground">{category.label}</p>
                <p className="font-heading text-base font-semibold text-foreground">{place.name}</p>
                <p className="text-body-sm text-muted-foreground">
                  {formatDistance(place.distance)} · ~{walkingMinutes(place.distance)} min a pie
                </p>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>

      {/* Title and category filters */}
      <div className="pointer-events-none absolute safe-top-4 safe-left-4 z-1000 flex max-w-[calc(100%-2rem)] flex-col items-start gap-3 md:max-w-[calc(100%-24rem)]">
        <div
          className={cn(
            'pointer-events-auto rounded-lg px-5 py-3 max-sm:mr-28 sm:max-md:mr-52',
            SURFACE_CLASSES,
          )}
        >
          <h2 className="font-heading text-xl font-semibold">Ubicación</h2>
          <p className="text-body-sm text-muted-foreground">{PROJECT_ADDRESS}</p>
        </div>

        <div
          role="radiogroup"
          aria-label="Filtrar lugares"
          className="pointer-events-auto scrollbar-none flex max-w-full gap-2 overflow-x-auto pb-1"
        >
          {filters.map(({ id, label, colorVar }) => {
            const isActive = filter === id
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={isActive}
                onClick={() => setFilter(id)}
                className={cn(
                  'inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : cn(SURFACE_CLASSES, 'text-muted-foreground hover:text-foreground'),
                )}
              >
                {colorVar && (
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: colorVar }}
                  />
                )}
                {label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="absolute safe-top-4 safe-right-4 z-1000 flex gap-2">
        <Button variant="glass" size="lg" asChild className="h-12 gap-2 px-4 font-semibold">
          <a href={DIRECTIONS_URL} target="_blank" rel="noopener noreferrer">
            <Navigation className="size-4" />
            <span className="hidden sm:inline">Cómo llegar</span>
          </a>
        </Button>
        <Button
          variant="glass"
          size="icon-xl"
          onClick={onClose}
          aria-label="Cerrar mapa"
          title="Cerrar mapa"
        >
          <X />
        </Button>
      </div>

      {/* Places list */}
      <aside
        aria-label="Lugares cercanos"
        className={cn(
          'glass-strong absolute safe-right-4 safe-bottom-6 z-1000 flex w-80 max-w-[calc(100%-2rem)] flex-col overflow-hidden rounded-lg',
          'max-md:safe-bottom-4 md:top-20',
          SURFACE_CLASSES,
          !isListOpen && 'md:bottom-auto',
        )}
      >
        <button
          type="button"
          aria-expanded={isListOpen}
          onClick={() => setIsListOpen((current) => !current)}
          className="flex items-center justify-between px-5 py-4 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <span className="text-caption font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Lugares ({visiblePlaces.length})
          </span>
          <ChevronDown
            className={cn('size-4 text-muted-foreground transition-transform', isListOpen && 'rotate-180')}
          />
        </button>

        {isListOpen && (
          <>
            <p className="text-caption px-5 pb-3 text-muted-foreground">
              Distancias en línea recta, tiempos aproximados a pie.
            </p>
            <ul className="scrollbar-thin flex-1 overflow-y-auto px-2 max-md:max-h-[40svh] short:max-h-[40svh]">
              {visiblePlaces.map((place) => {
                const category = placeCategoryById[place.category]
                return (
                  <li key={place.id}>
                    <button
                      type="button"
                      onClick={() => focusPlace(place.id)}
                      className="flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1.5 size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: category.colorVar }}
                      />
                      <span className="flex flex-col">
                        <span className="text-sm font-medium text-foreground">{place.name}</span>
                        <span className="text-caption text-muted-foreground">
                          {category.label} · {formatDistance(place.distance)} · ~
                          {walkingMinutes(place.distance)} min a pie
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <p className="text-caption border-t px-5 py-3 text-muted-foreground">
              Lugares: © colaboradores de OpenStreetMap.
            </p>
          </>
        )}
      </aside>
    </section>
  )
}
