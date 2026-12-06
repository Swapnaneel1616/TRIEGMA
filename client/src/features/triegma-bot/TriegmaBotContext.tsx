import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'

type TriegmaBotCtx = {
  open: boolean
  openChat: () => void
  closeChat: () => void
  toggleChat: () => void
}

const Ctx = createContext<TriegmaBotCtx | null>(null)

export function TriegmaBotProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const openChat = useCallback(() => setOpen(true), [])
  const closeChat = useCallback(() => setOpen(false), [])
  const toggleChat = useCallback(() => setOpen((v) => !v), [])

  const value = useMemo(
    () => ({ open, openChat, closeChat, toggleChat }),
    [open, openChat, closeChat, toggleChat],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useTriegmaBot() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useTriegmaBot must be used within TriegmaBotProvider')
  return ctx
}
