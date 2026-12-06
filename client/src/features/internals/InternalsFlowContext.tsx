import { createContext, useContext, type ReactNode } from 'react'

type InternalsFlowContextValue = {
  openCodebase: (serviceId: string) => void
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
