'use client'

import { useEffect, useRef } from 'react'

interface Props {
  /** Called when a barcode is successfully scanned */
  onScan: (code: string) => void
  /** Minimum number of characters to consider a valid barcode (default: 4) */
  minLength?: number
  /** Max ms between keystrokes to be considered a scanner (default: 80) */
  maxDelay?: number
}

/**
 * Invisible component that listens for barcode scanner input.
 * Barcode scanners type characters very fast (< 80ms each) then send Enter.
 * Human typing is much slower (> 150ms), so we can reliably distinguish them.
 */
export default function BarcodeListener({ onScan, minLength = 4, maxDelay = 80 }: Props) {
  const bufferRef = useRef('')
  const lastKeyTimeRef = useRef(0)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const now = Date.now()
      const elapsed = now - lastKeyTimeRef.current
      lastKeyTimeRef.current = now

      // Reset buffer if typing is too slow (human typing)
      if (elapsed > maxDelay && bufferRef.current.length > 0) {
        bufferRef.current = ''
      }

      if (e.key === 'Enter') {
        const code = bufferRef.current.trim()
        bufferRef.current = ''
        if (code.length >= minLength) {
          onScan(code)
        }
        return
      }

      // Accumulate printable characters only
      if (e.key.length === 1) {
        bufferRef.current += e.key
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onScan, minLength, maxDelay])

  return null
}
