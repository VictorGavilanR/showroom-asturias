import { useCallback, useSyncExternalStore } from 'react'

function subscribe(onChange: () => void) {
  document.addEventListener('fullscreenchange', onChange)
  return () => document.removeEventListener('fullscreenchange', onChange)
}

function getIsFullscreen() {
  return document.fullscreenElement !== null
}

/**
 * Exposes the browser Fullscreen API as React state.
 * `isSupported` is false where web pages cannot go fullscreen (e.g. iPhone Safari).
 */
export function useFullscreen() {
  const isFullscreen = useSyncExternalStore(subscribe, getIsFullscreen)
  const isSupported = document.fullscreenEnabled === true

  const toggle = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await document.documentElement.requestFullscreen()
      }
    } catch (error) {
      console.warn('Fullscreen request was rejected.', error)
    }
  }, [])

  return { isSupported, isFullscreen, toggle }
}
