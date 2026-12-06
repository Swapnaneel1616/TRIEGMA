import { useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'motion/react'
import { TriegmaLogo } from '@/components/triegma-logo/TriegmaLogo'
import { TriegmaBotLogo } from '@/components/triegma-bot-logo/TriegmaBotLogo'
import { HangingIcons } from '@/components/hanging-icons/HangingIcons'
import { Button } from '@/components/ui/Button'
import { DEMO_DEFINITIONS } from '@/features/demos/demos'
import { WalkReel } from '@/features/home/WalkReel'
import { PILLARS, PROBLEM, WALK_SECTIONS } from '@/features/home/walkthrough'
import { ThemeToggle } from '@/features/theme/ThemeToggle'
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
      <header className="home__nav" data-app-nav>
        <TriegmaLogo variant="compact" loop={false} />
        <div className="home__nav-actions">
          <ThemeToggle />
          <button type="button" className="home__nav-link" onClick={() => navigate('/workspaces')}>
            Workspaces
          </button>
          <Button size="sm" onClick={() => navigate('/workspaces')}>
            Enter Triegma
          </Button>
        </div>
      </header>

      {/* 1 — Hero: brand first */}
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
            System design that stays alive — board, versions, and the codebase inside.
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
                document.getElementById('see-it')?.scrollIntoView({ behavior: 'smooth' })
              }
            >
              Watch the reels
            </button>
          </motion.div>
        </div>

        <p className="home-hero__foot">v1 · No account required</p>
      </section>

      {/* TriegmaBot mark — logo reveal */}
      <section className="home-section home-section--bot" id="triegmabot">
        <div className="home-section__inner home-section__inner--bot">
          <TriegmaBotLogo variant="full" loop interactive />
          <p className="home-bot-note">Hover · poke · it looks at you</p>
        </div>
      </section>

      {/* 2 — Opening product reel (visual first) */}
      <section className="home-section home-section--reel" id="see-it">
        <div className="home-section__inner home-section__inner--wide">
          <p className="home-kicker">See it move</p>
          <h2>Edges that flow. Boards that evolve.</h2>
          <p className="home-lead home-lead--tight">
            Short loops — like a product walkthrough, not a wall of steps.
          </p>
          <WalkReel kind="board" />
        </div>
      </section>

      {/* 3 — Problem (one short section) */}
      <section className="home-section home-section--problem" id="problem">
        <div className="home-section__inner home-section__inner--narrow">
          <p className="home-kicker">Why</p>
          <h2>{PROBLEM.title}</h2>
          <p className="home-lead">{PROBLEM.body}</p>
        </div>
      </section>

      {/* 4 — Pillars as compact strip, not cards dump */}
      <section className="home-section home-section--pillars" id="pillars">
        <div className="home-section__inner">
          <div className="home-pillar-strip">
            {PILLARS.map((p) => (
              <div key={p.name} className="home-pillar-strip__item">
                <strong>{p.name}</strong>
                <span>{p.text}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5 — One section per capability (Eraser-style divide) */}
      {WALK_SECTIONS.map((section, i) => {
        const visualLeft = section.visualFirst !== false
        return (
          <section
            key={section.id}
            id={section.id}
            className={`home-section home-feature${i % 2 === 1 ? ' home-feature--alt' : ''}`}
          >
            <div
              className={`home-section__inner home-feature__grid${
                visualLeft ? '' : ' home-feature__grid--flip'
              }`}
            >
              <div className="home-feature__visual">
                <WalkReel kind={section.reel} />
              </div>
              <div className="home-feature__copy">
                <p className="home-kicker">{section.kicker}</p>
                <h2>{section.title}</h2>
                <p className="home-lead home-lead--tight">{section.line}</p>
                <button
                  type="button"
                  className="home-feature__link"
                  onClick={() => navigate('/workspaces')}
                >
                  Try it →
                </button>
              </div>
            </div>
          </section>
        )
      })}

      {/* 6 — Demos alone */}
      <section className="home-section" id="demos">
        <div className="home-section__inner">
          <p className="home-kicker">Demo boards</p>
          <h2>Pick a problem. Steal the graph.</h2>
          <p className="home-lead home-lead--tight">
            Local · Dockerized · Cloud — plus LLD when you Go inside.
          </p>

          <div className="home-demos">
            {DEMO_DEFINITIONS.map((demo) => (
              <button
                key={demo.key}
                type="button"
                className="home-demo home-demo--compact"
                onClick={() => openDemo(demo.key)}
              >
                <span className="home-demo__chip">DEMO</span>
                <h3>{demo.name}</h3>
                <p>{demo.description}</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 7 — Close */}
      <section className="home-section home-section--end">
        <div className="home-section__inner home-section__inner--end">
          <h2>Blank board or a demo</h2>
          <p className="home-lead">New workspaces start empty. Demos are optional.</p>
          <div className="home-hero__cta">
            <Button onClick={() => navigate('/workspaces')}>Go to workspaces</Button>
            <Button variant="ghost" onClick={() => openDemo('url-shortener')}>
              Open URL Shortener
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
