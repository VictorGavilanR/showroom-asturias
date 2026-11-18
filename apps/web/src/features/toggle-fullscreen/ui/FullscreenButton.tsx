import { Maximize, Minimize } from 'lucide-react'

import { useFullscreen } from '@/shared/lib/fullscreen'
import { Button } from '@/shared/ui'

type FullscreenButtonProps = {
  className?: string
}

export function FullscreenButton({ className }: FullscreenButtonProps) {
  const { isSupported, isFullscreen, toggle } = useFullscreen()

  if (!isSupported) return null

  const label = isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'

  return (
    <Button
      variant="glass"
      size="icon-xl"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={className}
    >
      {isFullscreen ? <Minimize /> : <Maximize />}
    </Button>
  )
}
