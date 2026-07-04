import React, { createContext, useContext, useState, useEffect } from 'react'

const ShortcutContext = createContext({ isCmdPressed: false })

export function KeyboardShortcutProvider({ children }) {
  const [isCmdPressed, setIsCmdPressed] = useState(false)

  useEffect(() => {
    const onDown = (e) => {
      if (e.metaKey || e.ctrlKey) {
        setIsCmdPressed(true)
      }
    }
    const onUp = (e) => {
      if (!e.metaKey && !e.ctrlKey) {
        setIsCmdPressed(false)
      }
    }
    const onBlur = () => setIsCmdPressed(false)

    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  return (
    <ShortcutContext.Provider value={{ isCmdPressed }}>
      {children}
    </ShortcutContext.Provider>
  )
}

export function useKeyboardShortcutContext() {
  return useContext(ShortcutContext)
}
