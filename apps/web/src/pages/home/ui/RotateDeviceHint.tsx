import { useEffect, useRef, useState } from 'react'
import { Smartphone } from 'lucide-react'

import { FloatingHint } from '@/shared/ui'

/** Touch devices (phones and tablets) held upright, where landscape shows the scenes better. */
const ROTATE_HINT_QUERY = '(pointer: coarse) and (orientation: portrait)'
const ROTATE_HINT_STORAGE_KEY = 'showroom:rotate-hint-shown'

function wasShownThisSession(): boolean {
  try {
    return window.sessionStorage.getItem(ROTATE_HINT_STORAGE_KEY) === '1'
  } catch {
    // Storage blocked (private mode, disabled site data): fall back to the in-memory flag.
    return false
  }
}

function markShownThisSession() {
  try {
    window.sessionStorage.setItem(ROTATE_HINT_STORAGE_KEY, '1')
  } catch {
    // Storage blocked: the in-memory flag still keeps it to once per page load.
  }
}

type RotateDeviceHintProps = {
  /** Starts watching the orientation, e.g. once the first scene is visible. */
  isEnabled: boolean
  className?: string
}

/**
 * Suggests landscape on touch devices held in portrait. Shown at most once per session
 * and hidden as soon as the device is rotated.
 */
export function RotateDeviceHint({ isEnabled, className }: RotateDeviceHintProps) {
  const [isVisible, setIsVisible] = useState(false)
  const hasShownRef = useRef(false)

  useEffect(() => {
    if (!isEnabled) return
    const query = window.matchMedia(ROTATE_HINT_QUERY)
    const sync = () => {
      if (!query.matches) {
        setIsVisible(false)
        return
      }
      if (hasShownRef.current || wasShownThisSession()) return
      hasShownRef.current = true
      markShownThisSession()
      setIsVisible(true)
    }
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [isEnabled])

  if (!isVisible) return null

  return (
    <FloatingHint
      duration={10000}
      icon={
        <Smartphone className="animate-in spin-in-90 [--tw-animation-duration:1500ms] repeat-infinite direction-alternate motion-reduce:animate-none" />
      }
      className={className}
    >
      Gira tu dispositivo para una mejor experiencia
    </FloatingHint>
  )
}
