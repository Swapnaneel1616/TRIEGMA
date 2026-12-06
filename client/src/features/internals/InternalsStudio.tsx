import { Component, type ErrorInfo, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import type { ArchitectureNodeData } from '@triegma/shared'
import { Button } from '@/components/ui/Button'
import { InternalsFlow } from './InternalsFlow'
import './internals-studio.css'

type Props = {
  nodeLabel: string
  data: ArchitectureNodeData
  onChange: (next: ArchitectureNodeData) => void
  onExit: () => void
}

class StudioErrorBoundary extends Component<
  { onExit: () => void; children: ReactNode },
  { error: string | null }
> {
  state = { error: null as string | null }

  static getDerivedStateFromError(error: Error) {
    return { error: error.message || 'Something went wrong inside the studio' }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('InternalsStudio crash', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <div className="internals-studio internals-studio--error">
          <header className="internals-studio__top" data-app-nav>
            <strong>Couldn’t open inside view</strong>
            <Button size="sm" onClick={this.props.onExit}>
              Back to board
            </Button>
          </header>
          <p className="internals-studio__error-msg">{this.state.error}</p>
        </div>
      )
    }
    return this.props.children
  }
}

export function InternalsStudio({ nodeLabel, data, onChange, onExit }: Props) {
  const reduceMotion = useReducedMotion()
  const serviceCount = data.internals?.services?.length ?? 0

  return (
    <StudioErrorBoundary onExit={onExit}>
      <motion.div
        className="internals-studio"
        initial={reduceMotion ? false : { opacity: 0, scale: 0.92, y: 28 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96, y: 16 }}
        transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
      >
        <header className="internals-studio__top" data-app-nav>
          <div className="internals-studio__crumbs">
            <button type="button" className="internals-studio__back" onClick={onExit}>
              ← Board
            </button>
            <span className="internals-studio__sep">/</span>
            <strong>{nodeLabel}</strong>
            <span className="internals-studio__pill">Inside · playground</span>
          </div>
          <div className="internals-studio__meta">
            <span>
              {serviceCount} microservice{serviceCount === 1 ? '' : 's'}
            </span>
            <Button variant="ghost" size="sm" onClick={onExit}>
              Exit
            </Button>
          </div>
        </header>

        <div className="internals-studio__body internals-studio__body--flow">
          <aside className="internals-studio__rail">
            <p className="internals-studio__rail-title">Codebase flow</p>
            <p className="internals-studio__rail-copy">
              Services talk on a live canvas. Open one for folders · files · classes.
            </p>
            <ul className="internals-studio__tips">
              <li>Connect with HTTP / async / SQL</li>
              <li>
                <strong>Open codebase</strong> for structure flow
              </li>
            </ul>
          </aside>

          <section className="internals-studio__main internals-studio__main--flow">
            <InternalsFlow data={data} onChange={onChange} />
          </section>
        </div>
      </motion.div>
    </StudioErrorBoundary>
  )
}
