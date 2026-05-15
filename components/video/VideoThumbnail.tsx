'use client'

import { useRef } from 'react'

interface Props {
  src: string
}

export default function VideoThumbnail({ src }: Props) {
  const ref = useRef<HTMLVideoElement>(null)

  return (
    <video
      ref={ref}
      src={src}
      preload="metadata"
      muted
      playsInline
      onLoadedMetadata={() => {
        if (ref.current) ref.current.currentTime = 2
      }}
      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
    />
  )
}
