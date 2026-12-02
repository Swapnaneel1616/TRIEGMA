import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import './modal.css'

type Props = {
  title: string
  children: ReactNode
  onClose: () => void
}

export function Modal({ title, children, onClose }: Props) {
  return (
    <div className="ui-modal" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="ui-modal__backdrop" aria-label="Close" onClick={onClose} />
      <motion.div
        className="ui-modal__panel"
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      >
        <h2>{title}</h2>
        {children}
      </motion.div>
    </div>
  )
}
