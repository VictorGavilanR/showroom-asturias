import type { ReactElement, ReactNode } from 'react'
import { Clock, Mail, Phone } from 'lucide-react'

import { formatArea, type Unit, UnitStatusBadge } from '@/entities/unit'
import { contactChannels } from '@/shared/config'
import { cn } from '@/shared/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  WhatsappIcon,
} from '@/shared/ui'

import { type ContactChannel, getContactOptions } from '../lib/contact-links'

const channelCopy: Record<ContactChannel, { label: string; icon: ReactNode }> = {
  whatsapp: { label: 'Escribir por WhatsApp', icon: <WhatsappIcon /> },
  phone: { label: 'Llamar a un ejecutivo', icon: <Phone /> },
  email: { label: 'Enviar un correo', icon: <Mail /> },
}

type ContactSalesDialogProps = {
  unit: Unit
  /** Element that opens the dialog (rendered with `asChild`). */
  trigger: ReactElement
}

/** Quote dialog: unit summary plus the configured contact channels, with the message pre-filled. */
export function ContactSalesDialog({ unit, trigger }: ContactSalesDialogProps) {
  const options = getContactOptions(unit)
  const { typology } = unit
  const executiveName = contactChannels.salesExecutiveName

  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>

      <DialogContent className="glass glass-strong bg-(--glass-bg) shadow-(--glass-shadow) sm:max-w-md">
        <DialogHeader>
          <p className="text-caption font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Cotizar
          </p>
          <DialogTitle className="font-heading text-xl">Habla con un ejecutivo</DialogTitle>
          <DialogDescription>
            {executiveName ? `${executiveName} te ayudará` : 'Te ayudamos'} con precios, formas de
            pago y disponibilidad del Depto {unit.code}.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-3 rounded-xl bg-white/70 px-4 py-3 ring-1 ring-border">
          <div className="min-w-0">
            <p className="font-heading font-semibold">
              Depto {unit.code} · Tipología {typology.id}
            </p>
            <p className="text-body-sm text-muted-foreground">
              {typology.bedrooms} dorm. · {typology.bathrooms}{' '}
              {typology.bathrooms === 1 ? 'baño' : 'baños'} · {formatArea(typology.totalAreaM2)}
            </p>
          </div>
          <UnitStatusBadge status={unit.status} />
        </div>

        {options.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {options.map((option, index) => {
              const copy = channelCopy[option.channel]
              const isPrimary = index === 0
              return (
                <li key={option.channel}>
                  <a
                    href={option.href}
                    target={option.isExternal ? '_blank' : undefined}
                    rel={option.isExternal ? 'noopener noreferrer' : undefined}
                    className={cn(
                      'group flex min-h-14 items-center gap-3 rounded-xl px-4 py-3 transition-colors outline-none',
                      'focus-visible:ring-[3px] focus-visible:ring-ring/50',
                      isPrimary
                        ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                        : 'bg-white/70 text-foreground ring-1 ring-border hover:bg-white',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-lg [&_svg]:size-5',
                        isPrimary ? 'bg-white/15' : 'bg-secondary text-primary',
                      )}
                    >
                      {copy.icon}
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="font-semibold">{copy.label}</span>
                      <span
                        className={cn(
                          'text-body-sm truncate',
                          isPrimary ? 'text-primary-foreground/75' : 'text-muted-foreground',
                        )}
                      >
                        {option.detail}
                      </span>
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        ) : (
          <div className="flex items-start gap-3 rounded-xl bg-white/70 px-4 py-3 ring-1 ring-border">
            <Clock className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
            <p className="text-body-sm text-muted-foreground">
              Muy pronto podrás contactar a un ejecutivo de ventas desde aquí.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
