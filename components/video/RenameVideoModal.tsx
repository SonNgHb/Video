'use client'

import { FormEvent, useEffect, useRef, useState } from 'react'
import { Video } from '@/lib/videoUtils'

interface Props {
  video: Video | null
  saving: boolean
  onConfirm: (title: string) => void
  onCancel: () => void
}

export default function RenameVideoModal({ video, saving, onConfirm, onCancel }: Props) {
  const [title, setTitle] = useState(video?.title ?? '')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (video) {
      requestAnimationFrame(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
      })
    }
  }, [video])

  if (!video) return null

  const canSave = title.trim().length > 0 && title.trim() !== video.title

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!canSave || saving) return
    onConfirm(title.trim())
  }

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(0,0,0,0.75)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        backdropFilter: 'blur(8px)',
      }}
      onClick={onCancel}
    >
      <form
        onSubmit={handleSubmit}
        onClick={event => event.stopPropagation()}
        style={{
          background: '#0d0d1a',
          border: '1px solid rgba(59,130,246,0.28)',
          borderRadius: 18, padding: '28px 32px',
          width: 420, boxShadow: '0 32px 80px rgba(0,0,0,0.7)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
          <div
            style={{
              width: 52, height: 52, borderRadius: '50%',
              background: 'rgba(59,130,246,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" strokeWidth="2">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z" />
            </svg>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div style={{ color: '#fff', fontWeight: 700, fontSize: 16, marginBottom: 6 }}>Sửa tên video</div>
          <div style={{ color: '#9ca3af', fontSize: 13, lineHeight: 1.5 }}>{video.code}</div>
        </div>

        <label style={{ display: 'block', color: '#d1d5db', fontSize: 12, fontWeight: 600, marginBottom: 8 }}>
          Tên video
        </label>
        <input
          ref={inputRef}
          value={title}
          disabled={saving}
          onChange={event => setTitle(event.target.value)}
          style={{
            width: '100%',
            boxSizing: 'border-box',
            background: 'rgba(255,255,255,0.06)',
            color: '#fff',
            border: '1px solid rgba(255,255,255,0.14)',
            borderRadius: 10,
            outline: 'none',
            padding: '12px 13px',
            fontSize: 14,
          }}
        />
        <div style={{ display: 'flex', gap: 10, marginTop: 24 }}>
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            style={{
              flex: 1,
              background: 'rgba(255,255,255,0.07)', color: '#d1d5db',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 10, padding: '11px', cursor: saving ? 'not-allowed' : 'pointer',
              fontSize: 13, fontWeight: 600, opacity: saving ? 0.6 : 1,
            }}
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={!canSave || saving}
            style={{
              flex: 1,
              background: '#2563eb', color: '#fff', border: 'none',
              borderRadius: 10, padding: '11px',
              cursor: (!canSave || saving) ? 'not-allowed' : 'pointer',
              fontSize: 13, fontWeight: 700,
              opacity: (!canSave || saving) ? 0.55 : 1,
            }}
          >
            {saving ? 'Đang lưu...' : 'Lưu'}
          </button>
        </div>
      </form>
    </div>
  )
}
