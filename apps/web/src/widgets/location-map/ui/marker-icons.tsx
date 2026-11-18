import { divIcon, type DivIcon } from 'leaflet'
import { Building2 } from 'lucide-react'
import { renderToStaticMarkup } from 'react-dom/server'

const PLACE_MARKER_SIZE = 20

/** Small dot marker in the category color. */
export function createPlaceIcon(colorVar: string): DivIcon {
  return divIcon({
    className: 'map-marker-reset',
    html: `<span class="place-marker" style="background-color: ${colorVar}"></span>`,
    iconSize: [PLACE_MARKER_SIZE, PLACE_MARKER_SIZE],
    iconAnchor: [PLACE_MARKER_SIZE / 2, PLACE_MARKER_SIZE / 2],
    popupAnchor: [0, -PLACE_MARKER_SIZE / 2],
  })
}

/** Brand pin for the project, pointing at the exact location. */
export function createProjectIcon(): DivIcon {
  return divIcon({
    className: 'map-marker-reset',
    html: renderToStaticMarkup(
      <span className="project-marker">
        <span className="project-marker__pin">
          <Building2 aria-hidden="true" />
        </span>
      </span>,
    ),
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    popupAnchor: [0, -46],
  })
}
