import type { CSSProperties } from 'react'
import { useEffect, useState } from 'react'

const statusColors: Record<string, string> = {
  NEW: '#4778a8',
  IN_PROGRESS: '#a46d1b',
  DONE: '#278260',
  CANCELLED: '#78838a',
  LOW: '#78838a',
  MEDIUM: '#4778a8',
  HIGH: '#a46d1b',
  CRITICAL: '#b94747',
}

type Toast = { id: number; message: string; tone: 'success' | 'error' }
const toastEvent = 'taskflow:toast'
let toastSequence = 0

export function notify(message: string, tone: Toast['tone'] = 'success') {
  window.dispatchEvent(new CustomEvent<Toast>(toastEvent, { detail: { id: ++toastSequence, message, tone } }))
}

export function ToastRegion() {
  const [toasts, setToasts] = useState<Toast[]>([])
  useEffect(() => {
    const handleToast = (event: Event) => {
      const toast = (event as CustomEvent<Toast>).detail
      setToasts((current) => [...current, toast])
      window.setTimeout(() => setToasts((current) => current.filter((item) => item.id !== toast.id)), 3600)
    }
    window.addEventListener(toastEvent, handleToast)
    return () => window.removeEventListener(toastEvent, handleToast)
  }, [])

  return <div className="toast-region" aria-live="polite">{toasts.map((toast) => <div key={toast.id} className={`toast toast--${toast.tone}`} role={toast.tone === 'error' ? 'alert' : 'status'}>{toast.message}</div>)}</div>
}

export function StatusBadge({ value, label }: { value: string; label: string }) {
  return <span className="status-badge" style={{ '--badge-color': statusColors[value] ?? '#65727c' } as CSSProperties}>{label}</span>
}
