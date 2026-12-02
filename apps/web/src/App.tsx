import { motion, useReducedMotion } from 'motion/react'
import { TriegmaLogo } from './components/TriegmaLogo'
import { HangingIcons } from './components/HangingIcons'
import './App.css'

function App() {
  const reduceMotion = useReducedMotion()

  return (
    <main className="welcome">
      <HangingIcons />

      <div className="welcome__glow welcome__glow--a" />
      <div className="welcome__glow welcome__glow--b" />

      <section className="welcome__center">
        <TriegmaLogo variant="mark" loop className="welcome__mark" />

        <motion.h1
          className="welcome__title"
          initial={reduceMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 1.2, ease: [0.22, 1, 0.36, 1] }}
        >
          Welcome to Triegma
        </motion.h1>

        <motion.p
          className="welcome__tagline"
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1.35, ease: [0.22, 1, 0.36, 1] }}
        >
          Draw · Develop · Deploy
        </motion.p>

        <motion.p
          className="welcome__support"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, delay: 1.5 }}
        >
          System design playground for backend architects
        </motion.p>

        <motion.button
          type="button"
          className="welcome__cta"
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 1.65, ease: [0.22, 1, 0.36, 1] }}
          whileHover={reduceMotion ? undefined : { scale: 1.03 }}
          whileTap={reduceMotion ? undefined : { scale: 0.98 }}
        >
          Enter Triegma
        </motion.button>
      </section>

      <p className="welcome__foot">v1 · No account required</p>
    </main>
  )
}

export default App
