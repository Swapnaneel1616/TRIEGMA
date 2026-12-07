import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'motion/react'
import { TriegmaLogo } from '@/components/triegma-logo/TriegmaLogo'
import { Button } from '@/components/ui/Button'
import { ThemeToggle } from '@/features/theme/ThemeToggle'
import { NewWorkspaceModal } from '@/features/workspaces/NewWorkspaceModal'
import { DEMO_DEFINITIONS } from '@/features/demos/demos'
import {
  createWorkspace,
  formatRelative,
  listDemoWorkspaces,
  listUserWorkspaces,
  openDemoWorkspace,
} from '@/lib/storage/workspaces'
import './workspaces-page.css'

function demoCopy(key?: string) {
  return DEMO_DEFINITIONS.find((d) => d.key === key)
}

export function WorkspacesPage() {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [tick, setTick] = useState(0)
  const workspaces = useMemo(() => listUserWorkspaces(), [tick])
  const demos = useMemo(() => listDemoWorkspaces(), [tick])

  return (
    <main className="workspaces-page">
      <div className="workspaces-page__glow" />
      <header className="workspaces-page__top" data-app-nav>
        <Link to="/" className="workspaces-page__brand">
          <TriegmaLogo variant="compact" loop={false} />
        </Link>
        <div className="workspaces-page__top-actions">
          <ThemeToggle compact />
          <Button size="sm" onClick={() => setOpen(true)}>
            New workspace
          </Button>
        </div>
      </header>

      <section className="workspaces-page__body">
        <header className="workspaces-page__section-head">
          <div>
            <h1>Workspaces</h1>
            <p>Your system design boards</p>
          </div>
        </header>

        {workspaces.length === 0 ? (
          <div className="workspaces-page__empty workspaces-page__empty--compact">
            <strong>No workspaces yet</strong>
            <span>Create a board, or open a Demo Board below</span>
            <Button onClick={() => setOpen(true)}>New workspace</Button>
          </div>
        ) : (
          <div className="workspaces-page__grid">
            {workspaces.map((ws, i) => (
              <motion.button
                key={ws.id}
                type="button"
                className="ws-card"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04, duration: 0.3 }}
                onClick={() => navigate(`/board/${ws.id}`)}
              >
                <span className="ws-card__chip">BOARD</span>
                <h3>{ws.name}</h3>
                <p>{ws.description || 'No description'}</p>
                <span className="ws-card__meta">
                  {ws.versions.length} version{ws.versions.length === 1 ? '' : 's'} · Updated{' '}
                  {formatRelative(ws.updatedAt)}
                </span>
              </motion.button>
            ))}
          </div>
        )}

        <header className="workspaces-page__section-head workspaces-page__section-head--demos">
          <div>
            <h2>Demo Boards</h2>
            <p>
              Local → Dockerized → Cloud across Go, Python, Nest, Spring, and agentic boards —
              ready LLD when you Go inside
            </p>
          </div>
        </header>

        <div className="workspaces-page__grid">
          {demos.map((ws, i) => {
            const copy = demoCopy(ws.demoKey)
            return (
              <motion.button
                key={ws.id}
                type="button"
                className="ws-card ws-card--demo"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 + i * 0.03, duration: 0.3 }}
                onClick={() => {
                  const demo = openDemoWorkspace(ws.demoKey ?? '')
                  if (demo) navigate(`/board/${demo.id}`)
                }}
              >
                <div className="ws-card__chips">
                  <span className="ws-card__chip ws-card__chip--demo">DEMO</span>
                  {copy?.stackLabel ? (
                    <span
                      className={`ws-card__chip ws-card__chip--stack ws-card__chip--stack-${copy.stack}`}
                    >
                      {copy.stackLabel}
                    </span>
                  ) : null}
                </div>
                <h3>{ws.name}</h3>
                <p>{copy?.problem ?? ws.description}</p>
                <span className="ws-card__meta">
                  {copy?.teaches
                    ? `Practice: ${copy.teaches}`
                    : ws.versions.map((v) => v.name).join(' · ')}
                </span>
              </motion.button>
            )
          })}
        </div>
      </section>

      {open && (
        <NewWorkspaceModal
          onClose={() => setOpen(false)}
          onCreate={(name, description) => {
            const ws = createWorkspace(name, description)
            setTick((t) => t + 1)
            setOpen(false)
            navigate(`/board/${ws.id}`)
          }}
        />
      )}
    </main>
  )
}
