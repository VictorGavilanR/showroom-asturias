# 0001 — Mapa de ubicación con Leaflet

- **Estado:** aceptada
- **Fecha:** 2026-11-18

## Contexto

La sección "Ubicación" muestra el proyecto (Av. Costanera Andalién Sur 2430, Valle Noble, Concepción) y los servicios cercanos: salud, educación, supermercados y áreas verdes. Cada punto debe identificarse con claridad.

## Decisión

1. **Librería:** `leaflet` con `react-leaflet`. Es de código abierto, liviana y no requiere API key.
2. **Mapa base:** tiles estándar de OpenStreetMap (`tile.openstreetmap.org`) con la atribución "© OpenStreetMap contributors". Se descartó CARTO porque sus tiles ahora exigen API key. La política de uso de OSM está pensada para tráfico moderado: si el sitio crece mucho, migrar a un proveedor con plan comercial (por ejemplo MapTiler o Stadia Maps).
3. **Interfaz:** chips de filtro (una categoría a la vez o "Todos"), panel con la lista ordenada por distancia y tiempo aproximado a pie (80 m/min), y botón "Cómo llegar" hacia Google Maps. Los colores de categoría son tonos suaves para no competir con la estética del sitio.
4. **Datos de los puntos:** lista fija revisada, no una consulta en tiempo real.
   - Los puntos se obtuvieron una sola vez desde OpenStreetMap (Overpass API) y se guardaron en `entities/place/model/places.ts`.
   - Así el mapa carga al instante, no depende de un servicio externo y solo muestra los lugares aprobados.
5. **Carga diferida:** el widget se importa con `React.lazy`, de modo que Leaflet solo se descarga al abrir "Ubicación".

## Estructura

| Capa | Ubicación | Responsabilidad |
| --- | --- | --- |
| `shared` | `shared/lib/geo` | Distancia Haversine y formato (`850 m`, `2,4 km`). |
| `entities` | `entities/place` | Tipos `Place` / `PlaceCategory`, configuración de categorías, coordenadas del proyecto y lista de puntos. |
| `widgets` | `widgets/location-map` | Mapa a pantalla completa, marcadores, chips de filtro, lista de lugares, "Cómo llegar" y cierre. |
| `app` | `app/styles/global.css` | Tokens de color de categorías (`--place-*`). |

## Mantenimiento

- **Agregar o quitar un punto:** editar `nearbyPlaces` en `entities/place/model/places.ts`.
- **Agregar una categoría:** extender `PlaceCategory`, agregar su entrada en `placeCategories` y su token `--place-*` en `global.css`.
- **Coordenadas del proyecto:** `projectLocation` (−36.8162323, −73.0044287) se tomó del pin de Google Maps del proyecto. Si cambia, todas las distancias se recalculan solas.
