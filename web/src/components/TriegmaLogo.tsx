import { motion, useReducedMotion } from 'motion/react'
import './TriegmaLogo.css'

type TriegmaLogoProps = {
  /** full = splash lockup; mark = icon only; compact = mark + wordmark */
  variant?: 'full' | 'compact' | 'mark'
  /** replay loop after intro (deploy pulse) */
  loop?: boolean
  className?: string
}

const INK = 'currentColor'

/** Triangle circuit with gaps at nodes — matches still frame */
const SIDES = [
  // top → bottom-right (bowed out)
  'M 68 28 Q 92 48 84 78',
  // bottom-right → bottom-left
  'M 78 90 Q 60 102 42 90',
  // bottom-left → top
  'M 36 78 Q 28 48 52 28',
]

const NODES = [
  { cx: 60, cy: 22, label: 'Draw' },
  { cx: 90, cy: 88, label: 'Develop' },
  { cx: 30, cy: 88, label: 'Deploy' },
]

const PULSE_PATH =
  'M 60 22 Q 92 48 90 88 Q 60 102 30 88 Q 28 48 60 22'

export function TriegmaLogo({
  variant = 'full',
  loop = true,
  className = '',
}: TriegmaLogoProps) {
  const reduceMotion = useReducedMotion()
  const animate = !reduceMotion

  return (
    <div
      className={`triegma-logo triegma-logo--${variant} ${className}`.trim()}
      role="img"
      aria-label="Triegma — Draw, Develop, Deploy"
    >
      <svg
        className="triegma-logo__mark"
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden
      >
        {/* Draw: sides stroke on */}
        {SIDES.map((d, i) => (
          <motion.path
            key={i}
            d={d}
            stroke={INK}
            strokeWidth={7}
            strokeLinecap="round"
            initial={animate ? { pathLength: 0, opacity: 0.9 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{
              pathLength: {
                duration: 0.7,
                delay: 0.15 + i * 0.28,
                ease: [0.22, 1, 0.36, 1],
              },
              opacity: { duration: 0.2, delay: 0.15 + i * 0.28 },
            }}
          />
        ))}

        {/* Develop: nodes appear */}
        {NODES.map((n, i) => (
          <motion.circle
            key={n.label}
            cx={n.cx}
            cy={n.cy}
            r={7.5}
            fill={INK}
            initial={animate ? { scale: 0, opacity: 0 } : false}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              type: 'spring',
              stiffness: 380,
              damping: 22,
              delay: 1.05 + i * 0.12,
            }}
            style={{ transformOrigin: `${n.cx}px ${n.cy}px` }}
          />
        ))}

        {/* Deploy: dash pulse travels the circuit */}
        {animate && (
          <motion.path
            d={PULSE_PATH}
            stroke={INK}
            strokeWidth={3.5}
            strokeLinecap="round"
            fill="none"
            strokeDasharray="14 260"
            initial={{ strokeDashoffset: 0, opacity: 0 }}
            animate={{
              strokeDashoffset: -274,
              opacity: [0, 0.85, 0.85, 0],
            }}
            transition={{
              strokeDashoffset: {
                duration: 2.2,
                delay: 1.7,
                ease: 'easeInOut',
                repeat: loop ? Infinity : 0,
                repeatDelay: 1.4,
              },
              opacity: {
                duration: 2.2,
                delay: 1.7,
                times: [0, 0.12, 0.82, 1],
                repeat: loop ? Infinity : 0,
                repeatDelay: 1.4,
              },
            }}
          />
        )}
      </svg>

      {variant !== 'mark' && (
        <div className="triegma-logo__text">
          <motion.p
            className="triegma-logo__wordmark"
            initial={animate ? { opacity: 0, y: 10 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 1.35, ease: [0.22, 1, 0.36, 1] }}
          >
            TRIEGMΛ
          </motion.p>

          {variant === 'full' && (
            <motion.p
              className="triegma-logo__tagline"
              initial={animate ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 1.55, ease: [0.22, 1, 0.36, 1] }}
            >
              <span>Draw</span>
              <span className="triegma-logo__dot" aria-hidden>
                ·
              </span>
              <span>Develop</span>
              <span className="triegma-logo__dot" aria-hidden>
                ·
              </span>
              <span>Deploy</span>
            </motion.p>
          )}
        </div>
      )}
    </div>
  )
}

export default TriegmaLogo
