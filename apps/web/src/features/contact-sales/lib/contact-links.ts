import type { Unit } from '@/entities/unit'
import { contactChannels } from '@/shared/config'

export type ContactChannel = 'whatsapp' | 'phone' | 'email'

export type ContactOption = {
  channel: ContactChannel
  href: string
  /** Human-readable destination, e.g. "+56 9 1234 5678". */
  detail: string
  /** Opens outside the site (new tab). Calls and mail open the device app instead. */
  isExternal: boolean
}

/** Formats "56912345678" as "+56 9 1234 5678"; other numbers just get a "+". */
export function formatPhone(digits: string): string {
  const match = /^56(9)(\d{4})(\d{4})$/.exec(digits)
  return match ? `+56 ${match[1]} ${match[2]} ${match[3]}` : `+${digits}`
}

export const quoteMessage = (unit: Unit) =>
  `Hola, me interesa cotizar el departamento ${unit.code} (tipología ${unit.typology.id}) de Asturias 3.`

/** Contact options for a unit, only for the channels that are configured. */
export function getContactOptions(unit: Unit): ContactOption[] {
  const message = encodeURIComponent(quoteMessage(unit))
  const { whatsappNumber, salesPhoneNumber, email } = contactChannels
  const options: ContactOption[] = []

  if (whatsappNumber) {
    options.push({
      channel: 'whatsapp',
      href: `https://wa.me/${whatsappNumber}?text=${message}`,
      detail: formatPhone(whatsappNumber),
      isExternal: true,
    })
  }
  if (salesPhoneNumber) {
    options.push({
      channel: 'phone',
      href: `tel:+${salesPhoneNumber}`,
      detail: formatPhone(salesPhoneNumber),
      isExternal: false,
    })
  }
  if (email) {
    const subject = encodeURIComponent(`Cotización Depto ${unit.code} · Asturias 3`)
    options.push({
      channel: 'email',
      href: `mailto:${email}?subject=${subject}&body=${message}`,
      detail: email,
      isExternal: false,
    })
  }
  return options
}
