import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { Button } from './Button'
import './modal.css'
import './confirm-dialog.css'

type Props = {
  open: boolean
  title: string
  description?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** In-app confirm — never use window.confirm */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'OK',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}: Props) {
  if (!open) return null

  return (
    <div className="ui-modal ui-confirm" role="alertdialog" aria-modal="true" aria-label={title}>
      <button type="button" className="ui-modal__backdrop" aria-label="Close" onClick={onCancel} />
      <motion.div
        className="ui-modal__panel ui-confirm__panel"
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <h2>{title}</h2>
        {description ? <div className="ui-confirm__body">{description}</div> : null}
        <div className="ui-confirm__actions">
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            size="sm"
            className={danger ? 'ui-confirm__danger' : undefined}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </motion.div>
    </div>
  )
}
