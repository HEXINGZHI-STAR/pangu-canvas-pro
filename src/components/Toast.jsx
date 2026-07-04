import React, { useState, useEffect } from 'react'
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react'
import styles from './Toast.module.css'
import clsx from 'clsx'

const TOAST_TYPES = {
  success: { icon: CheckCircle },
  error: { icon: XCircle },
  warning: { icon: AlertTriangle },
  info: { icon: Info },
}

export function useToast() {
  const [toasts, setToasts] = useState([])

  const addToast = (message, type = 'info', duration = 3000) => {
    const id = Date.now() + Math.random()
    setToasts(prev => [...prev, { id, message, type, duration }])
  }

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }

  const toast = {
    success: (msg, dur) => addToast(msg, 'success', dur),
    error: (msg, dur) => addToast(msg, 'error', dur),
    warning: (msg, dur) => addToast(msg, 'warning', dur),
    info: (msg, dur) => addToast(msg, 'info', dur),
  }

  return { toasts, removeToast, toast }
}

export function ToastContainer({ toasts, onRemove }) {
  if (!toasts || toasts.length === 0) return null

  return (
    <div className={styles['toast-container']}>
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onRemove={onRemove} />
      ))}
    </div>
  )
}

function ToastItem({ toast, onRemove }) {
  const { id, message, type, duration } = toast
  const config = TOAST_TYPES[type] || TOAST_TYPES.info
  const Icon = config.icon

  useEffect(() => {
    if (duration > 0) {
      const timer = setTimeout(() => onRemove(id), duration)
      return () => clearTimeout(timer)
    }
  }, [id, duration, onRemove])

  return (
    <div
      className={clsx(styles['toast-item'], styles[`toast-${type}`])}
      role="status"
      aria-live="polite"
    >
      <Icon size={16} />
      <span className={styles['toast-message']}>{message}</span>
      <button className={styles['toast-close']} onClick={() => onRemove(id)} aria-label="关闭通知">
        <X size={14} />
      </button>
    </div>
  )
}
