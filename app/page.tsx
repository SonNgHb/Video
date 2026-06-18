'use client'

import { useCallback, useEffect, useState } from 'react'
import { Video, ScanTrigger } from '@/lib/videoUtils'

import AppHeader from '@/components/layout/AppHeader'
import AppToolbar from '@/components/layout/AppToolbar'
import VideoGrid from '@/components/video/VideoGrid'
import VideoPlayerModal from '@/components/video/VideoPlayerModal'
import DeleteConfirmModal from '@/components/video/DeleteConfirmModal'
import RenameVideoModal from '@/components/video/RenameVideoModal'
import BarcodeListener from '@/components/scanner/BarcodeListener'
import Decorate from "@/components/decorate";

export default function HomePage() {
  const [videos, setVideos] = useState<Video[]>([])
  const [search, setSearch] = useState('')
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null)
  const [renameTarget, setRenameTarget] = useState<Video | null>(null)
  const [renaming, setRenaming] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Video | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [scanTrigger, setScanTrigger] = useState<ScanTrigger | null>(null)
  const [scanBanner, setScanBanner] = useState<string | null>(null)

  const loadVideos = useCallback(async () => {
    const data = await window.electron.getVideos()
    setVideos(data)
  }, [])

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { loadVideos().then() }, [loadVideos])

  const handleImport = async () => {
    try {
      const result = await window.electron.importVideo()

      if (!result) return

      if (!result.success) {
        alert(result.message || 'Import video lỗi')
        return
      }
      if (result) loadVideos()
    } catch (err) {
      alert('Lỗi: ' + (err instanceof Error ? err.message : String(err)))
    }
  }

  const handleDelete = async (deleteFile: boolean) => {
    if (!deleteTarget) return
    setDeleting(true)
    await window.electron.deleteVideo(deleteTarget.id, deleteFile)
    setDeleting(false)
    setDeleteTarget(null)
    loadVideos()
  }

  const handleRename = async (title: string) => {
    if (!renameTarget) return

    setRenaming(true)
    const result = await window.electron.renameVideo(renameTarget.id, title)
    setRenaming(false)

    if (!result.success) {
      alert(result.error || 'Rename video failed')
      return
    }

    setRenameTarget(null)
    loadVideos().then()
  }

  /** Called by BarcodeListener when a barcode is scanned */
  const handleBarcodeScan = useCallback((orderCode: string) => {
    // Show notification banner for 3 seconds
    setScanBanner(orderCode)
    const t = setTimeout(() => setScanBanner(null), 3000)

    // Trigger camera auto-open + auto-record
    setScanTrigger({ orderCode, triggerId: Date.now() })

    return () => clearTimeout(t)
  }, [])

  const filtered = videos.filter(v =>
    v.title.toLowerCase().includes(search.toLowerCase()) ||
    v.code.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg,#08080f 0%,#0f0820 100%)',
        color: '#fff',
        fontFamily: 'var(--font-geist-sans,system-ui,sans-serif)',
      }}
    >
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: scale(0.97); } to { opacity: 1; transform: scale(1); } }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }
        @keyframes slideDown { from { opacity: 0; transform: translateX(-50%) translateY(-12px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.12); border-radius: 3px; }
      `}</style>
      <Decorate>
        {/* ── Barcode scanner listener (invisible) ── */}
        <BarcodeListener onScan={handleBarcodeScan} />

        {/* ── Scan notification banner ── */}
        {scanBanner && (
            <div
                style={{
                  position: 'fixed', top: 72, left: '50%',
                  transform: 'translateX(-50%)',
                  zIndex: 300,
                  background: 'linear-gradient(135deg,#065f46,#047857)',
                  border: '1px solid rgba(16,185,129,0.4)',
                  borderRadius: 14,
                  padding: '12px 24px',
                  display: 'flex', alignItems: 'center', gap: 12,
                  boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
                  animation: 'slideDown 0.2s ease',
                }}
            >
              {/* Barcode icon */}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="2">
                <path d="M3 5v14M7 5v14M11 5v14M15 5v14M19 5v14" />
                <path d="M3 9h4M7 9h8M3 15h8M15 15h6" opacity="0.5" />
              </svg>
              <div>
                <div style={{ color: '#6ee7b7', fontSize: 11, fontWeight: 600, marginBottom: 2 }}>
                  MÃ VẬN ĐƠN ĐÃ QUÉT
                </div>
                <div style={{ color: '#fff', fontSize: 15, fontWeight: 800, letterSpacing: 1 }}>
                  {scanBanner}
                </div>
              </div>
              <div
                  style={{
                    marginLeft: 8,
                    background: 'rgba(16,185,129,0.2)',
                    borderRadius: 8, padding: '4px 10px',
                    color: '#34d399', fontSize: 11, fontWeight: 600,
                  }}
              >
                📹 Đang mở camera...
              </div>
            </div>
        )}

        <AppHeader search={search} onSearchChange={setSearch} />

        <AppToolbar
            videoCount={filtered.length}
            onImport={handleImport}
            onCameraSaved={loadVideos}
            scanTrigger={scanTrigger}
        />

        <main style={{ padding: '28px 32px' }}>
          <VideoGrid
              videos={filtered}
              search={search}
              onPlay={setSelectedVideo}
              onRename={setRenameTarget}
              onDelete={setDeleteTarget}
          />
        </main>

        <VideoPlayerModal
            video={selectedVideo}
            onClose={() => setSelectedVideo(null)}
        />

        <RenameVideoModal
            key={renameTarget?.id ?? 'rename-video-modal'}
            video={renameTarget}
            saving={renaming}
            onConfirm={handleRename}
            onCancel={() => {
              setRenameTarget(null)
              setRenaming(false)
            }}
        />

        <DeleteConfirmModal
            video={deleteTarget}
            deleting={deleting}
            onConfirmWithFile={() => handleDelete(true)}
            onConfirmKeepFile={() => handleDelete(false)}
            onCancel={() => setDeleteTarget(null)}
        />
      </Decorate>
    </div>
  )
}
