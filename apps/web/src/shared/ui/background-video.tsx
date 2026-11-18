import * as React from 'react'

import { cn } from '@/shared/lib/utils'

type BackgroundVideoProps = Omit<React.ComponentProps<'video'>, 'src' | 'children'> & {
  webmSrc: string
  mp4Src: string
}

/**
 * Silent, decorative, full-cover video. WebM is preferred; MP4 is the fallback.
 */
function BackgroundVideo({ webmSrc, mp4Src, className, ...props }: BackgroundVideoProps) {
  return (
    <video
      data-slot="background-video"
      muted
      playsInline
      aria-hidden="true"
      className={cn('absolute inset-0 h-full w-full object-cover', className)}
      {...props}
    >
      <source src={webmSrc} type="video/webm" />
      <source src={mp4Src} type="video/mp4" />
    </video>
  )
}

export { BackgroundVideo }
