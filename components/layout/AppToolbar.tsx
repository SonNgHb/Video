'use client'

import CameraRecorder from '@/components/camera/CameraRecorder'
import { ScanTrigger } from '@/lib/videoUtils'

interface Props {
  videoCount: number
  onImport: () => void
  onCameraSaved: () => void
  scanTrigger?: ScanTrigger | null
}

export default function AppToolbar({ videoCount, onImport, onCameraSaved, scanTrigger }: Props) {
  const openDataFolder = async () => {
    if (!window.electron) {
      alert('Lỗi: Không tìm thấy kết nối Electron. Bạn đang chạy trên trình duyệt?')
      return
    }
    try {
      await window.electron.openDataFolder()
    } catch (err) {
      alert('Không thể mở thư mục dữ liệu: ' + (err instanceof Error ? err.message : String(err)))
    }
  }

  return (
    <div
      style={{
        padding: '20px 32px',
        display: 'flex', alignItems: 'center', gap: 12,
        borderBottom: '1px solid rgba(255,255,255,0.04)',
      }}
    >
      {/* Import button */}
      <button
        id="btn-import-video"
        onClick={onImport}
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: 'rgba(255,255,255,0.08)',
          color: '#fff', border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 10, padding: '9px 18px',
          cursor: 'pointer', fontSize: 13, fontWeight: 600,
          transition: 'background 0.15s',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
        Import Video
      </button>

      <button
        id="btn-open-data-folder"
        onClick={openDataFolder}
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: 'rgba(255,255,255,0.08)',
          color: '#fff', border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 10, padding: '9px 18px',
          cursor: 'pointer', fontSize: 13, fontWeight: 600,
          transition: 'background 0.15s',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M3 7h18" />
          <path d="M9 3h6" />
          <path d="M6 7l-3 4v6a2 2 0 002 2h14a2 2 0 002-2v-6l-3-4" />
        </svg>
        Mở thư mục dữ liệu
      </button>

      <CameraRecorder onSaved={onCameraSaved} scanTrigger={scanTrigger} />

      <span style={{ marginLeft: 'auto', color: '#6b7280', fontSize: 13 }}>
        {videoCount} video{videoCount !== 1 ? 's' : ''}
      </span>
    </div>
  )
}
