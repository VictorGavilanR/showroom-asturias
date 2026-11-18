import type { ReactElement } from 'react'
import { QrCode } from 'lucide-react'

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui'

import { SiteQrCode } from './SiteQrCode'

type ShareQrDialogProps = {
  /** Element that opens the dialog (rendered with `asChild`). */
  trigger: ReactElement
}

/** Modal with the site QR code, opened by any trigger element. */
export function ShareQrDialog({ trigger }: ShareQrDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>

      <DialogContent className="glass glass-strong bg-(--glass-bg) shadow-(--glass-shadow) sm:max-w-sm">
        <DialogHeader className="sm:text-center">
          <DialogTitle>Llévalo en tu celular</DialogTitle>
          <DialogDescription>
            Escanea el código para abrir el proyecto en tu dispositivo.
          </DialogDescription>
        </DialogHeader>

        <SiteQrCode />
      </DialogContent>
    </Dialog>
  )
}

/** Icon button for the toolbar that opens the QR modal. */
export function ShareQrButton() {
  return (
    <ShareQrDialog
      trigger={
        <Button
          variant="glass"
          size="icon-xl"
          aria-label="Ver código QR"
          title="Ver código QR"
        >
          <QrCode />
        </Button>
      }
    />
  )
}
