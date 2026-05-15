// Shared types & helpers for Video Vault

export interface Video {
  id: string
  code: string
  title: string
  path: string
  createdAt: string
}

/** Triggered when barcode scanner detects an order code */
export interface ScanTrigger {
  orderCode: string
  /** Unique ID to detect re-trigger with same code */
  triggerId: number
}

/** Convert Windows/Unix local path → Electron local-file:// URL (with proper encoding) */
export function toLocalUrl(filePath: string): string {
  const normalized = filePath.replace(/\\/g, '/')
  // const withSlash = normalized.startsWith('/') ? normalized : '/' + normalized
  // encodeURI encodes spaces → %20 but keeps : / intact
  // return `local-file:///${encodeURI(withSlash)}`
  return encodeURI(`file:///${normalized}`)
}

/** Format seconds → MM:SS */
export function formatTime(s: number): string {
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}
