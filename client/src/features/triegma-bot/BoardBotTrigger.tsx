import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import './board-bot.css'

type Props = {
  open: boolean
  onClick: () => void
  greets?: string[]
  /** Long intro shown instead of cycling pills (home / workspaces click) */
  pinnedMessage?: string
  /** Fired after the pinned intro fades out once */
  onPinnedDone?: () => void
  ariaLabel?: string
}

const DEFAULT_GREETS = ['Hey!', 'Poke me', 'Ask away']

/** Hold readable → slow fade → dismiss */
const PINNED_HOLD_MS = 5200
const PINNED_FADE_MS = 3200
const PINNED_TOTAL_MS = PINNED_HOLD_MS + PINNED_FADE_MS

/** Hangs from the live navbar — sways, blinks, greets from the antenna */
export function BoardBotTrigger({
  open,
  onClick,
  greets = DEFAULT_GREETS,
  pinnedMessage,
  onPinnedDone,
  ariaLabel,
}: Props) {
  const reduce = useReducedMotion()
  const [greetIdx, setGreetIdx] = useState(0)
  const [pinnedFading, setPinnedFading] = useState(false)
  const lines = greets.length ? greets : DEFAULT_GREETS
  const showCycle = !open && !pinnedMessage
  const showPinned = Boolean(pinnedMessage) && !open

  useEffect(() => {
    setGreetIdx(0)
  }, [lines.join('|')])

  useEffect(() => {
    if (!showCycle || reduce) return
    const t = window.setInterval(() => {
      setGreetIdx((i) => (i + 1) % lines.length)
    }, 4200)
    return () => window.clearInterval(t)
  }, [showCycle, reduce, lines.length])

  // Show pinned once: hold → slowly transparent → back to normal greets
  useEffect(() => {
    if (!showPinned || !pinnedMessage) {
      setPinnedFading(false)
      return
    }

    setPinnedFading(false)
    const holdMs = reduce ? 1800 : PINNED_HOLD_MS
    const fadeMs = reduce ? 400 : PINNED_FADE_MS
    const totalMs = reduce ? holdMs + fadeMs : PINNED_TOTAL_MS

    const fadeTimer = window.setTimeout(() => setPinnedFading(true), holdMs)
    const doneTimer = window.setTimeout(() => {
      onPinnedDone?.()
      setPinnedFading(false)
    }, totalMs)

    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(doneTimer)
    }
  }, [showPinned, pinnedMessage, reduce, onPinnedDone])

  return (
    <div
      className={`board-bot-hang${open ? ' board-bot-hang--open' : ''}${
        pinnedMessage ? ' board-bot-hang--pinned' : ''
      }`}
    >
      <div className="board-bot-hang__rope" aria-hidden />

      <motion.div
        className="board-bot-hang__sway"
        animate={reduce || open ? { rotate: 0 } : { rotate: [-5.5, 5.5, -5.5] }}
        transition={
          open
            ? { duration: 0.35 }
            : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }
        }
        style={{ transformOrigin: '50% 0%' }}
      >
        <AnimatePresence mode="wait">
          {showPinned ? (
            <motion.div
              key={`pinned-${pinnedMessage}`}
              className="board-bot-hang__greet board-bot-hang__greet--pinned"
              initial={reduce ? false : { opacity: 0, y: -6, scale: 0.94 }}
              animate={{
                opacity: pinnedFading ? 0 : 1,
                y: pinnedFading ? 4 : 0,
                scale: pinnedFading ? 0.97 : 1,
              }}
              exit={{ opacity: 0, y: 4, scale: 0.95 }}
              transition={
                pinnedFading
                  ? { duration: reduce ? 0.4 : PINNED_FADE_MS / 1000, ease: 'easeOut' }
                  : { duration: 0.32 }
              }
            >
              <span className="board-bot-hang__greet-string" aria-hidden />
              <span className="board-bot-hang__greet-pill board-bot-hang__greet-pill--wide">
                {pinnedMessage}
              </span>
            </motion.div>
          ) : showCycle ? (
            <motion.div
              key={lines[greetIdx % lines.length]}
              className="board-bot-hang__greet"
              initial={reduce ? false : { opacity: 0, y: -6, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.95 }}
              transition={{ duration: 0.28 }}
            >
              <span className="board-bot-hang__greet-string" aria-hidden />
              <span className="board-bot-hang__greet-pill">
                {lines[greetIdx % lines.length]}
              </span>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <button
          type="button"
          className="board-bot-hang__btn"
          onClick={onClick}
          aria-label={ariaLabel ?? (open ? 'Close TriegmaBot chat' : 'Open TriegmaBot chat')}
          aria-pressed={open}
          title="TriegmaBot"
        >
          <motion.svg
            className="board-bot-hang__svg"
            viewBox="0 0 140 140"
            fill="none"
            aria-hidden
          >
            <motion.g
              animate={reduce || open ? { rotate: 0 } : { rotate: [-12, 12, -12] }}
              transition={{ duration: 1.25, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: '70px 28px' }}
            >
              <path
                d="M70 42 V18"
                className="board-bot-hang__stroke"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <circle cx="70" cy="12" r="8" className="board-bot-hang__fill" />
              <motion.circle
                cx="70"
                cy="12"
                r="3.2"
                className="board-bot-hang__pulse"
                animate={
                  reduce ? undefined : { scale: [1, 1.55, 1], opacity: [1, 0.4, 1] }
                }
                transition={{ duration: 1.05, repeat: Infinity, ease: 'easeInOut' }}
                style={{ transformOrigin: '70px 12px' }}
              />
            </motion.g>

            <circle cx="28" cy="72" r="7" className="board-bot-hang__fill" />
            <circle cx="112" cy="72" r="7" className="board-bot-hang__fill" />
            <path
              d="M35 72 H42"
              className="board-bot-hang__stroke"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M98 72 H105"
              className="board-bot-hang__stroke"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            <rect x="38" y="40" width="64" height="72" rx="22" className="board-bot-hang__head" />
            <rect x="46" y="52" width="48" height="40" rx="12" className="board-bot-hang__face" />

            <ellipse cx="58" cy="70" rx="6.5" ry="6.5" className="board-bot-hang__eye" />
            <circle cx="58" cy="70" r="2.8" className="board-bot-hang__pupil" />
            <circle cx="56.5" cy="68.5" r="1.1" className="board-bot-hang__glint" />

            <motion.ellipse
              cx="82"
              cy="70"
              rx="6.5"
              className="board-bot-hang__eye"
              animate={reduce ? { ry: 6.5 } : { ry: [6.5, 6.5, 0.7, 6.5, 6.5] }}
              transition={{
                duration: 3.1,
                repeat: Infinity,
                times: [0, 0.7, 0.76, 0.82, 1],
                ease: 'easeInOut',
              }}
            />
            <motion.circle
              cx="82"
              cy="70"
              r="2.8"
              className="board-bot-hang__pupil"
              animate={
                reduce ? undefined : { scaleY: [1, 1, 0.05, 1, 1], opacity: [1, 1, 0, 1, 1] }
              }
              transition={{
                duration: 3.1,
                repeat: Infinity,
                times: [0, 0.7, 0.76, 0.82, 1],
              }}
              style={{ transformOrigin: '82px 70px' }}
            />

            <path
              d="M60 84 Q70 89 80 84"
              className="board-bot-hang__stroke"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </motion.svg>
        </button>
      </motion.div>
    </div>
  )
}
