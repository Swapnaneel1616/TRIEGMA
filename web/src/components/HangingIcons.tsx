import { useMemo } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import './HangingIcons.css'

type IconDef = {
  id: string
  src: string
  label: string
  /** invert mono brand marks for dark bg */
  mono?: boolean
}

type Slot = {
  x: number
  rope: number
  size: number
  delay: number
  sway: number
  peek?: boolean
}

type HangItem = IconDef & Slot

/** Full pool — each refresh samples a unique subset (no duplicates on screen). */
const ICON_POOL: IconDef[] = [
  { id: 'redis', src: '/welcome-icons/redis.svg', label: 'Redis', mono: true },
  { id: 'aws', src: '/welcome-icons/aws.svg', label: 'AWS' },
  { id: 'kafka', src: '/welcome-icons/kafka.svg', label: 'Kafka', mono: true },
  { id: 'azure', src: '/welcome-icons/azure.svg', label: 'Azure' },
  { id: 'docker', src: '/welcome-icons/docker.svg', label: 'Docker', mono: true },
  { id: 'kubernetes', src: '/welcome-icons/kubernetes.svg', label: 'Kubernetes', mono: true },
  { id: 'postgresql', src: '/welcome-icons/postgresql.svg', label: 'Postgres', mono: true },
  { id: 'gcp', src: '/welcome-icons/gcp.svg', label: 'GCP', mono: true },
  { id: 'cloudfront', src: '/welcome-icons/cloudfront.svg', label: 'CloudFront' },
  { id: 'springboot', src: '/welcome-icons/springboot.svg', label: 'Spring Boot', mono: true },
  { id: 'nginx', src: '/welcome-icons/nginx.svg', label: 'Nginx', mono: true },
  { id: 'elasticache', src: '/welcome-icons/elasticache.svg', label: 'ElastiCache' },
]

/** Layout slots only — icons are assigned randomly into these. */
const SLOTS: Slot[] = [
  { x: 7, rope: 88, size: 40, delay: 0.1, sway: 5 },
  { x: 16, rope: 140, size: 44, delay: 0.35, sway: 7 },
  { x: 26, rope: 64, size: 34, delay: 0.55, sway: 4, peek: true },
  { x: 74, rope: 120, size: 42, delay: 0.2, sway: 6 },
  { x: 84, rope: 72, size: 38, delay: 0.45, sway: 5 },
  { x: 92, rope: 156, size: 40, delay: 0.15, sway: 8 },
  { x: 11, rope: 210, size: 32, delay: 0.7, sway: 6 },
  { x: 88, rope: 48, size: 30, delay: 0.9, sway: 3, peek: true },
  { x: 21, rope: 48, size: 36, delay: 1.0, sway: 4, peek: true },
  { x: 79, rope: 200, size: 34, delay: 0.6, sway: 7 },
]

const HANG_COUNT = 8

function shuffle<T>(list: T[]): T[] {
  const next = [...list]
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

function pickHangingSet(): HangItem[] {
  const icons = shuffle(ICON_POOL).slice(0, Math.min(HANG_COUNT, ICON_POOL.length))
  const slots = shuffle(SLOTS).slice(0, icons.length)

  // Keep left/right balance: sort slots by x so composition stays readable
  slots.sort((a, b) => a.x - b.x)

  return icons.map((icon, i) => ({
    ...icon,
    ...slots[i],
  }))
}

export function HangingIcons() {
  const reduceMotion = useReducedMotion()
  const items = useMemo(() => pickHangingSet(), [])

  return (
    <div className="hanging" aria-hidden>
      <div className="hanging__rail" />
      {items.map((item) => (
        <motion.div
          key={item.id}
          className={`hanging__item${item.peek ? ' hanging__item--peek' : ''}`}
          style={{ left: `${item.x}%` }}
          initial={reduceMotion ? false : { opacity: 0, y: -24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 + item.delay * 0.15, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.div
            className="hanging__sway"
            animate={
              reduceMotion
                ? undefined
                : {
                    rotate: [-item.sway, item.sway, -item.sway],
                  }
            }
            transition={{
              duration: 3.2 + item.sway * 0.15,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: item.delay,
            }}
            style={{ transformOrigin: '50% 0%' }}
          >
            <span className="hanging__rope" style={{ height: item.rope }} />
            <span
              className={`hanging__badge${item.mono ? ' hanging__badge--mono' : ''}`}
              style={{ width: item.size, height: item.size }}
              title={item.label}
            >
              <img src={item.src} alt="" width={item.size * 0.62} height={item.size * 0.62} />
            </span>
          </motion.div>
        </motion.div>
      ))}
    </div>
  )
}

export default HangingIcons
