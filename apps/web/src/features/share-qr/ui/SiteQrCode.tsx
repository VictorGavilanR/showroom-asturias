import { QRCodeSVG } from 'qrcode.react'

import { publicSiteUrl } from '@/shared/config'
import { cn } from '@/shared/lib/utils'

type SiteQrCodeProps = {
  size?: number
  showUrl?: boolean
  className?: string
}

/** QR code pointing to the public site URL, in brand colors. */
export function SiteQrCode({ size = 224, showUrl = true, className }: SiteQrCodeProps) {
  return (
    <div className={cn('flex flex-col items-center gap-3', className)}>
      <div className="rounded-lg bg-white p-3 text-brand-primary">
        <QRCodeSVG
          value={publicSiteUrl}
          size={size}
          fgColor="currentColor"
          bgColor="transparent"
          marginSize={0}
          title={`Código QR hacia ${publicSiteUrl}`}
        />
      </div>
      {showUrl && (
        <p className="text-caption break-all text-center text-muted-foreground">
          {publicSiteUrl}
        </p>
      )}
    </div>
  )
}
