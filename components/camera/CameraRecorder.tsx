'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ScanTrigger, formatTime } from '@/lib/videoUtils'

interface Props {
  onSaved: () => void
  /** When set, auto-opens camera and auto-starts recording for the given order */
  scanTrigger?: ScanTrigger | null
}

export default function CameraRecorder({ onSaved, scanTrigger }: Props) {
  const [open, setOpen] = useState(false)
  const [recording, setRecording] = useState(false)
  const [saving, setSaving] = useState(false)
  const [seconds, setSeconds] = useState(0)

  const videoRef = useRef<HTMLVideoElement>(null)
  const mrRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const streamRef = useRef<MediaStream | null>(null)
  const pendingAutoStartRef = useRef(false)
  const currentOrderCodeRef = useRef<string | null>(null)

  const findPreferredVideoDeviceId = useCallback(async () => {
    if (!navigator?.mediaDevices?.enumerateDevices) return null
    try {
      const devices = await navigator.mediaDevices.enumerateDevices()
      const videoDevices = devices.filter(d => d.kind === 'videoinput')
      if (videoDevices.length === 0) return null

      const preferredLabel = videoDevices.find(device => /logitech|c270|webcam/i.test(device.label))
      if (preferredLabel) return preferredLabel.deviceId

      const nonBuiltin = videoDevices.find(device => !/(integrated|internal|built[- ]?in|face ?time|front|back)/i.test(device.label))
      return nonBuiltin ? nonBuiltin.deviceId : videoDevices[0].deviceId
    } catch {
      return null
    }
  }, [])

  const closeCamera = useCallback(() => {
    if (mrRef.current?.state === 'recording') mrRef.current.stop()
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
    setOpen(false)
    setRecording(false)
    setSaving(false)
    setSeconds(0)
  }, [])

  const startRec = useCallback(() => {
    if (!streamRef.current) return
    chunksRef.current = []
    const mr = new MediaRecorder(streamRef.current)
    mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data) }
    mr.onstop = async () => {
      setSaving(true)
      const orderCode = currentOrderCodeRef.current
      const blob = new Blob(chunksRef.current, { type: 'video/webm' })
      const buffer = await blob.arrayBuffer()
      // Filename = orderCode if scanned, else timestamp
      const filename = orderCode
        ? `${orderCode}-${Date.now()}.webm`
        : `recording-${Date.now()}.webm`
      await window.electron.saveRecordedVideo(buffer, filename, orderCode ?? undefined)
      currentOrderCodeRef.current = null
      setSaving(false)
      onSaved()
      closeCamera()
    }
    mr.start()
    mrRef.current = mr
    setRecording(true)
    setSeconds(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onSaved])

  const openCamera = useCallback(async (autoStart = false) => {
    setOpen(true)
    pendingAutoStartRef.current = autoStart
    try {
      const preferredDeviceId = await findPreferredVideoDeviceId()
      const stream = await navigator.mediaDevices.getUserMedia({
        video: preferredDeviceId ? { deviceId: { exact: preferredDeviceId } } : true,
        audio: true,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.play()
      }
      // Auto-start recording if triggered by scan
      if (pendingAutoStartRef.current) {
        pendingAutoStartRef.current = false
        setTimeout(() => startRec(), 600) // brief delay for camera to stabilize
      }
    } catch {
      alert('Không thể truy cập camera. Kiểm tra quyền truy cập.')
      setOpen(false)
    }
  }, [findPreferredVideoDeviceId, startRec])

  const stopRec = () => {
    mrRef.current?.stop()
    setRecording(false)
  }

  // ── Auto-trigger when barcode is scanned ──────────────────────────────────
  useEffect(() => {
    if (!scanTrigger) return
    currentOrderCodeRef.current = scanTrigger.orderCode

    if (open && streamRef.current) {
      // Camera already open → just start recording
      startRec()
    } else {
      // Open camera with auto-start flag
      openCamera(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanTrigger?.triggerId]) // only re-run when triggerId changes (new scan)

  // ── Recording timer ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!recording) return
    const id = setInterval(() => setSeconds(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [recording])

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      {/* Manual trigger button */}
      <button
        id="btn-record-camera"
        onClick={() => openCamera(false)}
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: 'linear-gradient(135deg,#7c3aed,#a855f7)',
          color: '#fff', border: 'none', borderRadius: 10,
          padding: '9px 18px', cursor: 'pointer', fontSize: 13, fontWeight: 600,
          boxShadow: '0 4px 16px rgba(124,58,237,0.4)',
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M23 7l-7 5 7 5V7z" />
          <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
        </svg>
        Quay Camera
      </button>

      {/* Camera modal */}
      {open && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 100,
            background: 'rgba(0,0,0,0.92)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            backdropFilter: 'blur(12px)',
          }}
        >
          <div
            style={{
              width: 680, background: '#0d0d1a',
              borderRadius: 20, overflow: 'hidden',
              border: '1px solid rgba(255,255,255,0.1)',
              boxShadow: '0 48px 120px rgba(0,0,0,0.9)',
            }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.07)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {recording && (
                  <span
                    style={{
                      width: 10, height: 10, borderRadius: '50%', background: '#ef4444',
                      display: 'inline-block', boxShadow: '0 0 8px #ef4444',
                      animation: 'pulse 1.2s infinite',
                    }}
                  />
                )}
                <span style={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>
                  {saving
                    ? '💾 Đang lưu...'
                    : recording
                    ? `🔴 Đang quay — ${formatTime(seconds)}`
                      // eslint-disable-next-line react-hooks/refs
                    : currentOrderCodeRef?.current
                              // eslint-disable-next-line react-hooks/refs
                    ? `📦 Chuẩn bị quay đơn ${currentOrderCodeRef.current}...`
                    : '📷 Xem trước Camera'}
                </span>
              </div>
              <button
                onClick={closeCamera}
                style={{
                  background: 'rgba(255,255,255,0.08)', border: 'none', cursor: 'pointer',
                  color: '#aaa', borderRadius: 8, width: 32, height: 32,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16,
                }}
              >
                ✕
              </button>
            </div>

            {/* Order code banner (scan mode) */}
            {/* eslint-disable-next-line react-hooks/refs */}
            {currentOrderCodeRef.current && (
              <div
                style={{
                  background: 'linear-gradient(135deg,rgba(16,185,129,0.15),rgba(5,150,105,0.1))',
                  borderBottom: '1px solid rgba(16,185,129,0.2)',
                  padding: '10px 20px',
                  display: 'flex', alignItems: 'center', gap: 10,
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2">
                  <rect x="3" y="3" width="4" height="4"/><rect x="3" y="10" width="4" height="4"/>
                  <rect x="3" y="17" width="4" height="4"/><rect x="10" y="3" width="4" height="4"/>
                  <rect x="17" y="3" width="4" height="4"/><rect x="10" y="10" width="4" height="4"/>
                  <rect x="17" y="10" width="4" height="4"/><rect x="10" y="17" width="7" height="4"/>
                </svg>
                <span style={{ color: '#10b981', fontSize: 13, fontWeight: 600 }}>
                  Mã đơn hàng:
                </span>
                <span
                  style={{
                    background: 'rgba(16,185,129,0.2)', color: '#34d399',
                    padding: '2px 10px', borderRadius: 6, fontSize: 13, fontWeight: 700,
                    letterSpacing: 1,
                  }}
                >
                  {/* eslint-disable-next-line react-hooks/refs */}
                  {currentOrderCodeRef.current}
                </span>
              </div>
            )}

            {/* Preview */}
            <div style={{ position: 'relative', background: '#000' }}>
              <video
                ref={videoRef}
                muted
                playsInline
                style={{
                  width: '100%', display: 'block', maxHeight: '50vh',
                  objectFit: 'cover', transform: 'scaleX(-1)',
                }}
              />
              {recording && (
                <div
                  style={{
                    position: 'absolute', top: 14, left: 14,
                    background: 'rgba(239,68,68,0.9)',
                    color: '#fff', borderRadius: 8,
                    padding: '4px 12px', fontSize: 13, fontWeight: 700, letterSpacing: 0.5,
                  }}
                >
                  ● REC {formatTime(seconds)}
                  {/* eslint-disable-next-line react-hooks/refs */}
                  {currentOrderCodeRef.current && (
                    <span style={{ marginLeft: 8, opacity: 0.85 }}>
                      {/* eslint-disable-next-line react-hooks/refs */}
                      #{currentOrderCodeRef.current}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Controls */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, padding: '20px 24px' }}>
              {!recording && !saving ? (
                <button
                  id="btn-start-recording"
                  onClick={startRec}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    background: '#ef4444', color: '#fff', border: 'none',
                    borderRadius: 10, padding: '11px 28px', cursor: 'pointer',
                    fontSize: 14, fontWeight: 600, boxShadow: '0 4px 16px rgba(239,68,68,0.4)',
                  }}
                >
                  ● Bắt đầu Quay
                </button>
              ) : (
                <button
                  id="btn-stop-recording"
                  onClick={stopRec}
                  disabled={saving}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    background: saving ? '#374151' : '#1f2937',
                    color: '#fff', border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: 10, padding: '11px 28px',
                    cursor: saving ? 'not-allowed' : 'pointer',
                    fontSize: 14, fontWeight: 600,
                  }}
                >
                  ■ {saving ? 'Đang lưu...' : 'Dừng & Lưu'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
