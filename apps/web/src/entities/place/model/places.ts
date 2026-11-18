import type { LatLng } from '@/shared/lib/geo'

import type { Place } from './types'

/**
 * Project location: Av. Costanera Andalién Sur 2430, Valle Noble, Concepción.
 * Exact point confirmed from the project's Google Maps pin.
 */
export const projectLocation: LatLng = { lat: -36.8162323, lng: -73.0044287 }

/**
 * Curated nearby places. Source: OpenStreetMap (ODbL), queried on 2026-11-18.
 * Review names and positions before publishing.
 */
export const nearbyPlaces: readonly Place[] = [
  // Health
  { id: 'cesfam-villa-nonguen', name: 'CESFAM Villa Nonguén', category: 'health', position: { lat: -36.831089, lng: -73.006372 } },
  { id: 'farmacia-sana', name: 'Farmacia Sana', category: 'health', position: { lat: -36.820086, lng: -73.019068 } },
  { id: 'clinica-del-sur', name: 'Clínica del Sur', category: 'health', position: { lat: -36.81363, lng: -73.031289 } },
  { id: 'hospital-regional', name: 'Hospital Regional Dr. Guillermo Grant Benavente', category: 'health', position: { lat: -36.824935, lng: -73.038235 } },

  // Education
  { id: 'colegio-almondale-valle', name: 'Colegio Almondale Valle', category: 'education', position: { lat: -36.818061, lng: -73.006112 } },
  { id: 'jardin-palomares', name: 'Jardín Infantil Palomares', category: 'education', position: { lat: -36.822956, lng: -72.993501 } },
  { id: 'liceo-industrial', name: 'Liceo Industrial de Concepción', category: 'education', position: { lat: -36.822163, lng: -73.009686 } },
  { id: 'escuela-palestina', name: 'Escuela Palestina de Palomares', category: 'education', position: { lat: -36.827205, lng: -72.993566 } },
  { id: 'sala-cuna-junji-ubb', name: 'Sala Cuna y Jardín Infantil JUNJI UBB', category: 'education', position: { lat: -36.824996, lng: -73.008465 } },
  { id: 'universidad-bio-bio', name: 'Universidad del Bío-Bío', category: 'education', position: { lat: -36.823175, lng: -73.011991 } },
  { id: 'rene-louvel-bert', name: 'Colegio René Louvel Bert', category: 'education', position: { lat: -36.819775, lng: -73.014888 } },

  // Supermarkets
  { id: 'don-fernando', name: 'Supermercado Don Fernando', category: 'supermarket', position: { lat: -36.823952, lng: -72.991374 } },
  { id: 'supermercado-central', name: 'Supermercado Central', category: 'supermarket', position: { lat: -36.82517, lng: -72.99303 } },
  { id: 'santa-isabel', name: 'Santa Isabel', category: 'supermarket', position: { lat: -36.819028, lng: -73.024095 } },
  { id: 'lider', name: 'Lider', category: 'supermarket', position: { lat: -36.817816, lng: -73.032376 } },

  // Parks
  { id: 'parque-costanera-valle-noble', name: 'Parque Costanera Valle Noble', category: 'park', position: { lat: -36.815607, lng: -73.003552 } },
  { id: 'plaza-altos-palomares', name: 'Plaza Altos de Palomares', category: 'park', position: { lat: -36.819532, lng: -72.985854 } },
  { id: 'parque-los-arrayanes', name: 'Parque Los Arrayanes', category: 'park', position: { lat: -36.812183, lng: -72.981466 } },
  { id: 'parque-rios-de-chile', name: 'Parque Ríos de Chile', category: 'park', position: { lat: -36.826513, lng: -73.006809 } },
  { id: 'jardines-ubb', name: 'Jardines Universidad del Bío-Bío', category: 'park', position: { lat: -36.821213, lng: -73.01525 } },
]
