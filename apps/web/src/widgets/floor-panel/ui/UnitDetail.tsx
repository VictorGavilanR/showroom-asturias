import { ArrowLeft, Bath, BedDouble, MessageCircle, Rotate3d, Ruler, Sun } from 'lucide-react'
import type { ReactNode } from 'react'

import {
  formatArea,
  formatBathrooms,
  formatBedrooms,
  type Unit,
  UnitStatusBadge,
} from '@/entities/unit'
import { contactChannels } from '@/shared/config'
import { Button } from '@/shared/ui'

type UnitDetailProps = {
  unit: Unit
  onBack: () => void
  onOpenTour?: (unit: Unit) => void
}

function contactHref(unit: Unit): string | null {
  const message = `Hola, me interesa el departamento ${unit.code} (tipología ${unit.typology.id}) de Asturias 3.`
  if (contactChannels.whatsappNumber) {
    return `https://wa.me/${contactChannels.whatsappNumber}?text=${encodeURIComponent(message)}`
  }
  if (contactChannels.email) {
    return `mailto:${contactChannels.email}?subject=${encodeURIComponent(`Depto ${unit.code}`)}&body=${encodeURIComponent(message)}`
  }
  return null
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white/70 px-3 py-2.5 ring-1 ring-border">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary [&_svg]:size-4">
        {icon}
      </span>
      <span className="flex flex-col">
        <span className="text-caption text-muted-foreground">{label}</span>
        <span className="text-sm font-semibold text-foreground">{value}</span>
      </span>
    </div>
  )
}

export function UnitDetail({ unit, onBack, onOpenTour }: UnitDetailProps) {
  const { typology } = unit
  const href = contactHref(unit)
  const isSold = unit.status === 'sold'

  return (
    <div className="flex flex-col gap-4 animate-in duration-300 fade-in slide-in-from-right-2">
      <button
        type="button"
        onClick={onBack}
        className="-ml-2 flex min-h-11 w-fit items-center gap-1.5 rounded-md px-2 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ArrowLeft className="size-4" />
        Volver a la planta
      </button>

      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-caption font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Tipología {typology.id}
          </p>
          <h3 className="font-heading text-2xl font-bold">Depto {unit.code}</h3>
        </div>
        <UnitStatusBadge status={unit.status} className="mt-1" />
      </div>

      {onOpenTour && (
        <Button size="lg" onClick={() => onOpenTour(unit)} className="group h-12 gap-2 font-semibold">
          <Rotate3d className="size-5 transition-transform duration-500 group-hover:rotate-180" />
          Recorrido virtual 360°
        </Button>
      )}

      <figure className="overflow-hidden rounded-xl bg-white ring-1 ring-border">
        <img
          src={typology.planImage}
          alt={`Planta amoblada de la tipología ${typology.id}`}
          className="aspect-[9/4] w-full object-contain"
        />
      </figure>

      <div className="grid grid-cols-2 gap-2">
        <Stat icon={<BedDouble />} label="Dormitorios" value={formatBedrooms(typology.bedrooms)} />
        <Stat icon={<Bath />} label="Baños" value={formatBathrooms(typology.bathrooms)} />
        <Stat icon={<Ruler />} label="Superficie útil" value={formatArea(typology.usefulAreaM2)} />
        <Stat icon={<Sun />} label="Terraza" value={formatArea(typology.terraceAreaM2)} />
      </div>

      <div className="flex items-center justify-between rounded-xl bg-primary px-4 py-3 text-primary-foreground">
        <span className="text-sm">Superficie total</span>
        <span className="font-heading text-lg font-bold">{formatArea(typology.totalAreaM2)}</span>
      </div>

      {href && !isSold && (
        <Button asChild variant="outline" size="lg" className="h-12 gap-2 font-semibold">
          <a href={href} target="_blank" rel="noopener noreferrer">
            <MessageCircle className="size-5" />
            Consultar por este departamento
          </a>
        </Button>
      )}

      <p className="text-caption text-muted-foreground">
        Superficies aproximadas. Imágenes referenciales.
      </p>
    </div>
  )
}
