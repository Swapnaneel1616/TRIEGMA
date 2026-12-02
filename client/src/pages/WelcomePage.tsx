import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { TriegmaLogo } from '@/components/triegma-logo/TriegmaLogo'
import { HangingIcons } from '@/components/hanging-icons/HangingIcons'
import { Button } from '@/components/ui/Button'
import { DEMO_DEFINITIONS } from '@/features/demos/demos'
import { PILLARS, PROBLEM, WALKTHROUGH } from '@/features/home/walkthrough'
import { openDemoWorkspace } from '@/lib/storage/workspaces'
import './welcome-page.css'

export function WelcomePage() {
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()

  const openDemo = (key: string) => {
    const demo = openDemoWorkspace(key)
    if (demo) navigate(`/board/${demo.id}`)
  }

  return (
    <main className="home">
      <header className="home__nav">
        <TriegmaLogo variant="compact" loop={false} />
        <div className="home__nav-actions">
          <button type="button" className="home__nav-link" onClick={() => navigate('/workspaces')}>
            Workspaces
          </button>
          <Button size="sm" onClick={() => navigate('/workspaces')}>
            Enter Triegma
          </Button>
        </div>
      </header>

      <section className="home-hero">
        <HangingIcons />
        <div className="home-hero__glow home-hero__glow--a" />
        <div className="home-hero__glow home-hero__glow--b" />

        <div className="home-hero__content">
          <TriegmaLogo variant="mark" loop className="home-hero__mark" />

          <motion.h1
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 1.1, ease: [0.22, 1, 0.36, 1] }}
          >
            Triegma
          </motion.h1>

          <motion.p
            className="home-hero__tagline"
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 1.25 }}
          >
            Draw · Develop · Deploy
          </motion.p>

          <motion.p
            className="home-hero__support"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, delay: 1.4 }}
          >
            The system design playground where architectures stay alive — versions, microservices,
            and tradeoffs in one board.
          </motion.p>

          <motion.div
            className="home-hero__cta"
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 1.55 }}
          >
            <Button onClick={() => navigate('/workspaces')}>Enter Triegma</Button>
            <button
              type="button"
              className="home-hero__ghost"
              onClick={() =>
                document.getElementById('walkthrough')?.scrollIntoView({ behavior: 'smooth' })
              }
            >
              See walkthrough
            </button>
          </motion.div>
        </div>

        <p className="home-hero__foot">v1 · No account required</p>
      </section>

      <section className="home-section home-section--problem" id="problem">
        <div className="home-section__inner">
          <p className="home-kicker">Why Triegma</p>
          <h2>{PROBLEM.title}</h2>
          <p className="home-lead">{PROBLEM.body}</p>
          <ul className="home-problem-list">
            {PROBLEM.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="home-section" id="pillars">
        <div className="home-section__inner">
          <p className="home-kicker">What it is</p>
          <h2>Three modes, one playground</h2>
          <div className="home-pillars">
            {PILLARS.map((p) => (
              <article key={p.name} className="home-pillar">
                <h3>{p.name}</h3>
                <p>{p.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section home-section--walk" id="walkthrough">
        <div className="home-section__inner">
          <p className="home-kicker">Complete walkthrough</p>
          <h2>From home to a designed API</h2>
          <p className="home-lead">
            Follow these steps once — after that, demos and blank workspaces use the same muscle
            memory.
          </p>
          <ol className="home-steps">
            {WALKTHROUGH.map((s) => (
              <li key={s.step} className="home-step">
                <span className="home-step__num">{s.step}</span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="home-section" id="demos">
        <div className="home-section__inner">
          <p className="home-kicker">Demo workspaces</p>
          <h2>Practice on real system-design problems</h2>
          <p className="home-lead">
            Each demo opens with Local → Dockerized → Cloud versions already seeded. Open one, switch
            versions, then Design your way inside the API.
          </p>

          <div className="home-demos">
            {DEMO_DEFINITIONS.map((demo, i) => (
              <article key={demo.key} className="home-demo">
                <header className="home-demo__head">
                  <span className="home-demo__index">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{demo.name}</h3>
                </header>
                <p className="home-demo__problem">
                  <strong>Problem.</strong> {demo.problem}
                </p>
                <p className="home-demo__teaches">
                  <strong>You practice.</strong> {demo.teaches}
                </p>
                <p className="home-demo__meta">
                  Versions: {demo.versions.map((v) => v.name).join(' · ')}
                </p>
                <Button size="sm" onClick={() => openDemo(demo.key)}>
                  Open demo
                </Button>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-section home-section--end">
        <div className="home-section__inner home-section__inner--end">
          <h2>Ready to draw</h2>
          <p className="home-lead">
            Start blank or steal a demo graph. Your boards stay in this browser until the server
            lands.
          </p>
          <div className="home-hero__cta">
            <Button onClick={() => navigate('/workspaces')}>Go to workspaces</Button>
            <Button variant="ghost" onClick={() => openDemo('ecommerce')}>
              Try E-commerce Checkout
            </Button>
          </div>
        </div>
      </section>

      <footer className="home-footer">
        <span>Triegma</span>
        <span>Draw · Develop · Deploy</span>
      </footer>
    </main>
  )
}
