'use client'

import { useCallback, useEffect, useRef } from 'react'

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
  const timeoutRef = useRef<number | null>(null)

  const flushBuffer = useCallback(() => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current)
      timeoutRef.current = null
    }

    const code = bufferRef.current.trim()
    bufferRef.current = ''
    if (code.length >= minLength) {
      onScan(code)
    }
  }, [minLength, onScan])

  useEffect(() => {
    const scheduleFlush = () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current)
      }
      if (bufferRef.current.length >= minLength) {
        timeoutRef.current = window.setTimeout(flushBuffer, maxDelay * 3)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const now = Date.now()
      const elapsed = now - lastKeyTimeRef.current
      lastKeyTimeRef.current = now

      if (e.key === 'Enter' || e.key === 'Tab') {
        flushBuffer()
        return
      }

      if (e.key.length === 1) {
        if (elapsed > maxDelay && bufferRef.current.length > 0) {
          // If characters arrive too slowly, assume human typing and restart buffer.
          bufferRef.current = ''
        }
        bufferRef.current += e.key
        scheduleFlush()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current)
      }
    }
  }, [flushBuffer, maxDelay])

  return null
}
