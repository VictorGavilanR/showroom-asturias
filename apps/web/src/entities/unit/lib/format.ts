import type { UnitStatus } from '../model/types'

const areaFormatter = new Intl.NumberFormat('es-CL', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export const formatArea = (m2: number) => `${areaFormatter.format(m2)} m²`

const plural = (count: number, singular: string, pluralForm: string) =>
  `${count} ${count === 1 ? singular : pluralForm}`

export const formatBedrooms = (count: number) => plural(count, 'dormitorio', 'dormitorios')
export const formatBathrooms = (count: number) => plural(count, 'baño', 'baños')
export const formatAvailable = (count: number) => plural(count, 'disponible', 'disponibles')

export const unitStatusLabel: Record<UnitStatus, string> = {
  available: 'Disponible',
  reserved: 'Reservado',
  sold: 'Vendido',
}
