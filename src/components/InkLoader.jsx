import React from 'react'
import styles from './InkLoader.module.css'

export default function InkLoader({ visible, text = '盘古' }) {
  if (!visible) return null

  return (
    <div className={styles['ink-loader-overlay']} role="status" aria-live="polite" aria-label="加载中">
      <div className={styles['ink-loader']}>
        <div className={styles['ink-core']} />
        <div className={`${styles['ink-ripple']} ${styles['ink-ripple-1']}`} />
        <div className={`${styles['ink-ripple']} ${styles['ink-ripple-2']}`} />
        <div className={`${styles['ink-ripple']} ${styles['ink-ripple-3']}`} />
        <div className={`${styles['ink-ripple']} ${styles['ink-ripple-4']}`} />
        <span className={styles['ink-loader-text']}>{text}</span>
      </div>
    </div>
  )
}
