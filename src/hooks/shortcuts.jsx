import { useEffect, useState, useCallback, useRef } from 'react'
import { Keyboard, X } from 'lucide-react'

const DEFAULT_SHORTCUTS = [
  { key: 's', ctrl: true, label: '保存草稿', action: 'saveDraft' },
  { key: 'b', ctrl: true, label: '生成初稿', action: 'generateW2' },
  { key: 'p', ctrl: true, label: 'AI评审', action: 'runReview' },
  { key: 'k', ctrl: true, label: '命令面板', action: 'openSearch' },
  { key: 'e', ctrl: true, label: '导出当前章', action: 'exportChapter' },
  { key: 'E', ctrl: true, shift: true, label: '导出全书', action: 'exportBook' },
  { key: '?', shift: true, label: '快捷键帮助', action: 'showHelp' },
  { key: 'n', ctrl: true, label: '新建章节', action: 'newChapter' },
  { key: 'tab', ctrl: true, label: '切换下一标签', action: 'nextTab' },
  { key: 'escape', label: '关闭弹窗', action: 'escape' },
]

export function useShortcuts(handlers = {}) {
  const [showHelp, setShowHelp] = useState(false)
  const handlersRef = useRef(handlers)
  const showHelpRef = useRef(showHelp)

  handlersRef.current = handlers
  showHelpRef.current = showHelp

  const toggleHelp = useCallback(() => setShowHelp(v => !v), [])

  useEffect(() => {
    const handler = (e) => {
      const tag = e.target.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key !== 'Escape') return
      }

      const ctrl = e.ctrlKey || e.metaKey

      for (const sc of DEFAULT_SHORTCUTS) {
        const ctrlMatch = !!sc.ctrl === ctrl
        const shiftMatch = !!sc.shift === e.shiftKey
        const keyMatch = sc.key.toLowerCase() === e.key.toLowerCase()

        if (ctrlMatch && shiftMatch && keyMatch) {
          e.preventDefault()
          if (sc.action === 'showHelp') {
            toggleHelp()
          } else if (sc.action === 'escape') {
            if (showHelpRef.current) {
              setShowHelp(false)
            } else if (handlersRef.current[sc.action]) {
              handlersRef.current[sc.action]()
            }
          } else if (handlersRef.current[sc.action]) {
            handlersRef.current[sc.action]()
          }
          return
        }
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [toggleHelp])

  return { showHelp, setShowHelp, shortcuts: DEFAULT_SHORTCUTS }
}

const kbdStyle = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  minWidth: '24px',
  padding: '2px 8px',
  background: '#252530',
  borderRadius: '4px',
  border: '1px solid rgba(255,255,255,0.08)',
  color: '#d4a574',
  fontSize: '12px',
  fontFamily: 'monospace',
}

export function ShortcutHelp({ shortcuts, onClose }) {
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(10,10,15,0.85)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 2000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#12121a',
          borderRadius: '12px',
          width: '90%',
          maxWidth: '480px',
          maxHeight: '80vh',
          boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
          border: '1px solid rgba(255,255,255,0.05)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '20px 24px',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Keyboard size={18} style={{ color: '#d4a574' }} />
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#e8e6e1' }}>
              快捷键
            </h3>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#9a9590',
              cursor: 'pointer',
              padding: '4px',
              display: 'flex',
              alignItems: 'center',
              borderRadius: '4px',
            }}
          >
            <X size={18} />
          </button>
        </div>
        <div style={{ padding: '8px 24px', overflowY: 'auto' }}>
          {shortcuts.map((sc, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 0',
                borderBottom:
                  i < shortcuts.length - 1
                    ? '1px solid rgba(255,255,255,0.03)'
                    : 'none',
              }}
            >
              <span style={{ color: '#9a9590', fontSize: '14px' }}>
                {sc.label}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                {sc.ctrl && <kbd style={kbdStyle}>Ctrl</kbd>}
                {sc.shift && <kbd style={kbdStyle}>Shift</kbd>}
                <kbd style={kbdStyle}>
                  {sc.key === '?'
                    ? '?'
                    : sc.key === 'tab'
                    ? 'Tab'
                    : sc.key === 'escape'
                    ? 'Esc'
                    : sc.key.toUpperCase()}
                </kbd>
              </span>
            </div>
          ))}
        </div>
        <div
          style={{
            padding: '12px 24px',
            borderTop: '1px solid rgba(255,255,255,0.05)',
            textAlign: 'center',
            color: '#5c5854',
            fontSize: '12px',
          }}
        >
          按 Shift + ? 打开 / 按 Esc 关闭
        </div>
      </div>
    </div>
  )
}
