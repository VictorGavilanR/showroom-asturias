import type { ReactElement } from 'react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui'

type LegalNoticeDialogProps = {
  /** Element that opens the dialog (rendered with `asChild`). */
  trigger: ReactElement
}

export function LegalNoticeDialog({ trigger }: LegalNoticeDialogProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>

      <DialogContent className="glass glass-strong bg-(--glass-bg) shadow-(--glass-shadow) sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Aviso legal</DialogTitle>
          <DialogDescription className="text-label font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Imágenes referenciales
          </DialogDescription>
        </DialogHeader>

        <span aria-hidden="true" className="h-0.5 w-10 rounded-full bg-brand-secondary" />

        <div className="text-body-sm flex flex-col gap-3 text-foreground">
          <p>
            Las imágenes, renders, planos y recorridos virtuales de este sitio son ilustrativos.
            Muestran una idea general del proyecto, no el resultado final exacto.
          </p>
          <p>
            Durante la construcción, el proyecto puede cambiar por motivos legales, técnicos o de
            diseño. Esto incluye la distribución, los materiales, las terminaciones y los colores.
          </p>
          <p>
            La información oficial de cada departamento se entrega en la documentación de compra.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
