import { type KeyboardEvent, useRef } from 'react'

import { cn } from '@/shared/lib/utils'

import { type SceneId, scenes } from '../model/scenes'

type SceneSwitcherProps = {
  activeScene: SceneId
  onSceneChange: (id: SceneId) => void
  className?: string
}

/** Segmented control to switch between project camera views. */
export function SceneSwitcher({ activeScene, onSceneChange, className }: SceneSwitcherProps) {
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (step === 0) return
    event.preventDefault()
    const currentIndex = scenes.findIndex((scene) => scene.id === activeScene)
    const nextIndex = (currentIndex + step + scenes.length) % scenes.length
    onSceneChange(scenes[nextIndex].id)
    optionRefs.current[nextIndex]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label="Cambiar vista"
      onKeyDown={handleKeyDown}
      className={cn(
        'glass flex gap-1 rounded-md p-1',
        className,
      )}
    >
      {scenes.map(({ id, label }, index) => {
        const isActive = id === activeScene
        return (
          <button
            key={id}
            ref={(element) => {
              optionRefs.current[index] = element
            }}
            type="button"
            role="radio"
            aria-checked={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onSceneChange(id)}
            className={cn(
              'h-10 rounded-sm px-3 text-sm sm:px-5 font-medium text-secondary-foreground transition-colors outline-none',
              'focus-visible:ring-[3px] focus-visible:ring-ring/50',
              isActive
                ? 'bg-primary text-primary-foreground shadow-xs'
                : 'opacity-70 hover:bg-white/50 hover:opacity-100',
            )}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
