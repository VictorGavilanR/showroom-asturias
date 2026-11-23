import { Moon, Sun } from 'lucide-react'

import { Button } from '@/shared/ui'

type NightModeToggleProps = {
  isNight: boolean
  onToggle: () => void
  /** E.g. while the day/night transition plays. */
  disabled?: boolean
  className?: string
}

export function NightModeToggle({ isNight, onToggle, disabled, className }: NightModeToggleProps) {
  const label = isNight ? 'Ver de día' : 'Ver de noche'

  return (
    <Button
      variant="glass"
      size="icon-xl"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={isNight}
      aria-label={label}
      title={label}
      className={className}
    >
      {isNight ? <Sun /> : <Moon />}
    </Button>
  )
}
