import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import './TriegmaBotLogo.css'

type TriegmaBotLogoProps = {
  variant?: 'mark' | 'compact' | 'full'
  /** keep idle blink / antenna loop */
  loop?: boolean
  className?: string
  interactive?: boolean
}

type Mood = 'idle' | 'happy' | 'wink' | 'think' | 'excited'

const QUIPS: Record<Mood, string> = {
  idle: 'Poke me',
  happy: 'Hey architect!',
  wink: 'Got a graph?',
  think: 'Hmm… edges…',
  excited: "Let's ship it!",
}

const MOOD_CYCLE: Mood[] = ['happy', 'wink', 'think', 'excited']

export function TriegmaBotLogo({
  variant = 'compact',
  loop = true,
  className = '',
  interactive = true,
}: TriegmaBotLogoProps) {
  const reduceMotion = useReducedMotion()
  const animate = !reduceMotion
  const rootRef = useRef<HTMLDivElement>(null)
  const [mood, setMood] = useState<Mood>('idle')
  const [hover, setHover] = useState(false)
  const [blink, setBlink] = useState(false)
  const [look, setLook] = useState({ x: 0, y: 0 })
  const [quip, setQuip] = useState<string | null>(null)
  const pokeRef = useRef(0)

  // Idle blink
  useEffect(() => {
    if (!animate || !loop) return
    let alive = true
    let timer: number
    const schedule = () => {
      timer = window.setTimeout(() => {
        if (!alive) return
        setBlink(true)
        window.setTimeout(() => alive && setBlink(false), 120)
        schedule()
      }, 2800 + Math.random() * 2200)
    }
    schedule()
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [animate, loop])

  // Clear temporary mood
  useEffect(() => {
    if (mood === 'idle') return
    const t = window.setTimeout(() => {
      setMood('idle')
      setQuip(null)
    }, 1600)
    return () => window.clearTimeout(t)
  }, [mood])

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!interactive || !rootRef.current || reduceMotion) return
      const rect = rootRef.current.getBoundingClientRect()
      const cx = rect.left + rect.width / 2
      const cy = rect.top + rect.height * 0.42
      const dx = (e.clientX - cx) / (rect.width / 2)
      const dy = (e.clientY - cy) / (rect.height / 2)
      setLook({
        x: Math.max(-1, Math.min(1, dx)) * 3.2,
        y: Math.max(-1, Math.min(1, dy)) * 2.4,
      })
    },
    [interactive, reduceMotion],
  )

  const onPointerLeave = () => {
    setHover(false)
    setLook({ x: 0, y: 0 })
    if (mood === 'idle') setQuip(null)
  }

  const onPoke = () => {
    if (!interactive) return
    const next = MOOD_CYCLE[pokeRef.current % MOOD_CYCLE.length]
    pokeRef.current += 1
    setMood(next)
    setQuip(QUIPS[next])
  }

  const eyeOpen = blink || mood === 'wink' ? 0.12 : 1
  const leftEyeOpen = mood === 'wink' ? 0.08 : eyeOpen
  const smileWide = hover || mood === 'happy' || mood === 'excited'
  const think = mood === 'think'
  const excited = mood === 'excited'

  return (
    <div
      ref={rootRef}
      className={`triegmabot-logo triegmabot-logo--${variant}${
        interactive ? ' triegmabot-logo--interactive' : ''
      }${hover ? ' is-hover' : ''} ${className}`.trim()}
      role={interactive ? 'button' : 'img'}
      tabIndex={interactive ? 0 : undefined}
      aria-label="TriegmaBot — poke to say hi"
      onPointerMove={onPointerMove}
      onPointerEnter={() => {
        setHover(true)
        if (mood === 'idle') setQuip(QUIPS.idle)
      }}
      onPointerLeave={onPointerLeave}
      onClick={onPoke}
      onKeyDown={(e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onPoke()
        }
      }}
    >
      <div className="triegmabot-logo__stage">
        <AnimatePresence>
          {quip && interactive ? (
            <motion.div
              key={quip}
              className="triegmabot-logo__bubble"
              initial={animate ? { opacity: 0, y: 8, scale: 0.9 } : false}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.95 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {quip}
            </motion.div>
          ) : null}
        </AnimatePresence>

        <motion.div
          className="triegmabot-logo__body-wrap"
          animate={
            animate
              ? excited
                ? { rotate: [0, -6, 6, -3, 0], y: [0, -6, 0] }
                : hover
                  ? { y: -3 }
                  : { y: [0, -2, 0] }
              : undefined
          }
          transition={
            excited
              ? { duration: 0.55 }
              : hover
                ? { type: 'spring', stiffness: 400, damping: 18 }
                : { duration: 3.2, repeat: loop ? Infinity : 0, ease: 'easeInOut' }
          }
        >
          <svg
            className="triegmabot-logo__mark"
            viewBox="0 0 140 140"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden
          >
            {/* Antenna — circuit node on a stalk */}
            <motion.g
              animate={
                animate
                  ? think
                    ? { rotate: [-8, 8, -8] }
                    : hover
                      ? { rotate: [-4, 4, -4] }
                      : { rotate: 0 }
                  : undefined
              }
              transition={
                think || hover
                  ? { duration: think ? 1.1 : 1.6, repeat: Infinity, ease: 'easeInOut' }
                  : { duration: 0.3 }
              }
              style={{ transformOrigin: '70px 28px' }}
            >
              <path
                d="M70 42 V18"
                className="triegmabot-logo__ant-stem"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <circle cx="70" cy="12" r="8" className="triegmabot-logo__ant-node" />
              <motion.circle
                cx="70"
                cy="12"
                r="3.2"
                className="triegmabot-logo__ant-pulse"
                animate={animate && loop ? { scale: [1, 1.45, 1], opacity: [0.9, 0.35, 0.9] } : undefined}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformOrigin: '70px 12px' }}
              />
            </motion.g>

            {/* Side ear-nodes (Draw / Deploy vibe) */}
            <circle cx="28" cy="72" r="7" className="triegmabot-logo__ear" />
            <circle cx="112" cy="72" r="7" className="triegmabot-logo__ear" />
            <path
              d="M35 72 H42"
              className="triegmabot-logo__ear-link"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M98 72 H105"
              className="triegmabot-logo__ear-link"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            {/* Head */}
            <rect
              x="38"
              y="40"
              width="64"
              height="72"
              rx="22"
              className="triegmabot-logo__head"
            />

            {/* Face screen */}
            <rect
              x="46"
              y="52"
              width="48"
              height="40"
              rx="12"
              className="triegmabot-logo__face"
            />

            {/* Eyes */}
            <g className="triegmabot-logo__eyes">
              <motion.ellipse
                cx={58}
                cy={70}
                rx={6.5}
                ry={6.5 * leftEyeOpen}
                className="triegmabot-logo__eye-white"
              />
              <motion.ellipse
                cx={82}
                cy={70}
                rx={6.5}
                ry={6.5 * eyeOpen}
                className="triegmabot-logo__eye-white"
              />
              {!blink && mood !== 'wink' && (
                <>
                  <motion.circle
                    cx={58 + look.x}
                    cy={70 + look.y}
                    r={mood === 'excited' ? 3.4 : 2.8}
                    className="triegmabot-logo__pupil"
                  />
                  <motion.circle
                    cx={82 + look.x}
                    cy={70 + look.y}
                    r={mood === 'excited' ? 3.4 : 2.8}
                    className="triegmabot-logo__pupil"
                  />
                  <circle
                    cx={56.5 + look.x}
                    cy={68.5 + look.y}
                    r={1.1}
                    className="triegmabot-logo__glint"
                  />
                  <circle
                    cx={80.5 + look.x}
                    cy={68.5 + look.y}
                    r={1.1}
                    className="triegmabot-logo__glint"
                  />
                </>
              )}
              {mood === 'wink' && (
                <path
                  d="M52 70 Q58 74 64 70"
                  className="triegmabot-logo__wink"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              )}
            </g>

            {/* Mouth */}
            {think ? (
              <circle cx="70" cy="84" r="2.2" className="triegmabot-logo__mouth-dot" />
            ) : (
              <motion.path
                d={
                  smileWide
                    ? 'M58 82 Q70 92 82 82'
                    : 'M60 84 Q70 88 80 84'
                }
                className="triegmabot-logo__mouth"
                strokeWidth="2.6"
                strokeLinecap="round"
                animate={{ d: smileWide ? 'M58 82 Q70 92 82 82' : 'M60 84 Q70 88 80 84' }}
                transition={{ type: 'spring', stiffness: 280, damping: 18 }}
              />
            )}

            {/* Cheek blush when happy */}
            {(mood === 'happy' || mood === 'excited' || hover) && (
              <>
                <ellipse cx="52" cy="78" rx="4" ry="2.2" className="triegmabot-logo__blush" />
                <ellipse cx="88" cy="78" rx="4" ry="2.2" className="triegmabot-logo__blush" />
              </>
            )}

            {/* Thinking dots */}
            {think && (
              <motion.g
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="triegmabot-logo__think-dots"
              >
                <motion.circle
                  cx="100"
                  cy="44"
                  r="2"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1, repeat: Infinity, delay: 0 }}
                />
                <motion.circle
                  cx="108"
                  cy="38"
                  r="2.4"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1, repeat: Infinity, delay: 0.2 }}
                />
                <motion.circle
                  cx="116"
                  cy="32"
                  r="2.8"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ duration: 1, repeat: Infinity, delay: 0.4 }}
                />
              </motion.g>
            )}
          </svg>
        </motion.div>
      </div>

      {variant !== 'mark' && (
        <div className="triegmabot-logo__text">
          <p className="triegmabot-logo__wordmark">
            TRIEGMA<span className="triegmabot-logo__bot">BOT</span>
          </p>
          {variant === 'full' && (
            <p className="triegmabot-logo__tagline">Architecture coach</p>
          )}
        </div>
      )}
    </div>
  )
}

export default TriegmaBotLogo
