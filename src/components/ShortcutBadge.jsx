import React from 'react'
import { useKeyboardShortcutContext } from './KeyboardShortcutProvider'

export default function ShortcutBadge({ keyLabel, position = 'top-right' }) {
  const { isCmdPressed } = useKeyboardShortcutContext()

  if (!isCmdPressed) return null

  return (
    <kbd className={`shortcut-badge shortcut-badge-${position}`}>
      {keyLabel}
    </kbd>
  )
}
