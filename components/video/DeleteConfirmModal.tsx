'use client'

import { Video } from '@/lib/videoUtils'

interface Props {
  video: Video | null
  deleting: boolean
  onConfirmWithFile: () => void
  onConfirmKeepFile: () => void
  onCancel: () => void
}

export default function DeleteConfirmModal({
  video,
  deleting,
  onConfirmWithFile,
  onConfirmKeepFile,
  onCancel,
}: Props) {
  if (!video) return null

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(0,0,0,0.75)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div
        style={{
          background: '#0d0d1a',
          border: '1px solid rgba(239,68,68,0.25)',
          borderRadius: 18, padding: '28px 32px',
          width: 400, boxShadow: '0 32px 80px rgba(0,0,0,0.7)',
        }}
      >
        {/* Icon */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
          <div
            style={{
              width: 52, height: 52, borderRadius: '50%',
              background: 'rgba(239,68,68,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#f87171" strokeWidth="2">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
              <path d="M10 11v6M14 11v6" />
              <path d="M9 6V4h6v2" />
            </svg>
          </div>
        </div>

        {/* Title */}
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          <div style={{ color: '#fff', fontWeight: 700, fontSize: 16, marginBottom: 6 }}>Xóa video?</div>
          <div style={{ color: '#9ca3af', fontSize: 13, lineHeight: 1.5 }}>
            <strong style={{ color: '#e5e7eb' }}>{video.title}</strong>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 24 }}>
          <button
            id="btn-delete-file-and-record"
            disabled={deleting}
            onClick={onConfirmWithFile}
            style={{
              background: '#ef4444', color: '#fff', border: 'none',
              borderRadius: 10, padding: '11px', cursor: deleting ? 'not-allowed' : 'pointer',
              fontSize: 13, fontWeight: 600, opacity: deleting ? 0.6 : 1,
            }}
          >
            {deleting ? 'Đang xóa...' : 'Xóa cả file trên đĩa'}
          </button>

          <button
            id="btn-delete-record-only"
            disabled={deleting}
            onClick={onConfirmKeepFile}
            style={{
              background: 'rgba(255,255,255,0.07)', color: '#d1d5db',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 10, padding: '11px', cursor: deleting ? 'not-allowed' : 'pointer',
              fontSize: 13, fontWeight: 600, opacity: deleting ? 0.6 : 1,
            }}
          >
            Chỉ xóa khỏi danh sách (giữ file)
          </button>

          <button
            id="btn-delete-cancel"
            onClick={onCancel}
            disabled={deleting}
            style={{
              background: 'none', color: '#6b7280', border: 'none',
              cursor: 'pointer', fontSize: 13, padding: '8px',
            }}
          >
            Hủy
          </button>
        </div>
      </div>
    </div>
  )
}
