import { createContext, useContext, type ReactNode } from 'react'
import type { ArchitectureNodeData } from '@triegma/shared'

export type BoardCallbacksValue = {
  updateNodeData: (nodeId: string, data: ArchitectureNodeData) => void
  goInside: (nodeId: string) => void
}

const BoardCallbacksContext = createContext<BoardCallbacksValue | null>(null)

export function BoardCallbacksProvider({
  value,
  children,
}: {
  value: BoardCallbacksValue
  children: ReactNode
}) {
  return (
    <BoardCallbacksContext.Provider value={value}>{children}</BoardCallbacksContext.Provider>
  )
}

export function useBoardCallbacks() {
  const ctx = useContext(BoardCallbacksContext)
  if (!ctx) throw new Error('useBoardCallbacks must be used within BoardCallbacksProvider')
  return ctx
}
