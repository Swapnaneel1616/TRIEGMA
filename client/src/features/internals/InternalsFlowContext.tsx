import { createContext, useContext, type ReactNode } from 'react'
import type { InternalsEdgeKind } from '@triegma/shared'

type InternalsFlowContextValue = {
  openCodebase: (serviceId: string) => void
  requestDeleteService: (serviceId: string, name: string) => void
  changeEdgeKind: (edgeId: string, kind: InternalsEdgeKind) => void
}

const InternalsFlowContext = createContext<InternalsFlowContextValue | null>(null)

export function InternalsFlowProvider({
  value,
  children,
}: {
  value: InternalsFlowContextValue
  children: ReactNode
}) {
  return (
    <InternalsFlowContext.Provider value={value}>{children}</InternalsFlowContext.Provider>
  )
}

export function useInternalsFlow() {
  const ctx = useContext(InternalsFlowContext)
  if (!ctx) throw new Error('useInternalsFlow must be used within InternalsFlowProvider')
  return ctx
}
