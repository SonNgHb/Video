'use client'

import { useEffect } from 'react'
import { Video, toLocalUrl } from '@/lib/videoUtils'

interface Props {
  video: Video | null
  onClose: () => void
}

export default function VideoPlayerModal({ video, onClose }: Props) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onClose])

  if (!video) return null

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 100,
        background: 'rgba(0,0,0,0.88)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        backdropFilter: 'blur(10px)',
        animation: 'fadeIn 0.15s ease',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '88vw', maxWidth: 980,
          background: '#0d0d1a',
          borderRadius: 20, overflow: 'hidden',
          boxShadow: '0 48px 120px rgba(0,0,0,0.9)',
          border: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        {/* Header */}
        <div
          style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '14px 20px', borderBottom: '1px solid rgba(255,255,255,0.07)',
          }}
        >
          <span style={{ color: '#fff', fontWeight: 600, fontSize: 15 }}>{video.title}</span>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.1)', border: 'none', cursor: 'pointer',
              color: '#aaa', borderRadius: 8, width: 32, height: 32,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18,
            }}
          >
            ✕
          </button>
        </div>

        {/* Player */}
        <video
          src={toLocalUrl(video.path)}
          controls
          autoPlay
          style={{ width: '100%', display: 'block', maxHeight: '72vh', background: '#000' }}
        />

        {/* Footer */}
        <div style={{ padding: '10px 20px', display: 'flex', gap: 8 }}>
          <span
            style={{
              background: 'rgba(139,92,246,0.2)', color: '#c4b5fd',
              padding: '3px 10px', borderRadius: 6, fontSize: 12, fontWeight: 700,
            }}
          >
            {video.code}
          </span>
          <span style={{ color: '#555', fontSize: 12, display: 'flex', alignItems: 'center' }}>
            {video.path}
          </span>
        </div>
      </div>
    </div>
  )
}
