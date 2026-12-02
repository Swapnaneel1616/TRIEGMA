import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import './new-workspace-modal.css'

type Props = {
  onClose: () => void
  onCreate: (name: string, description: string) => void
}

export function NewWorkspaceModal({ onClose, onCreate }: Props) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')

  return (
    <Modal title="New workspace" onClose={onClose}>
      <form
        className="new-ws-form"
        onSubmit={(e) => {
          e.preventDefault()
          onCreate(name, description)
        }}
      >
        <label className="new-ws-form__field">
          <span>Name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="UberClone"
            autoFocus
          />
        </label>
        <label className="new-ws-form__field">
          <span>Description</span>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Clone of Uber — rides, matching, payments"
            rows={4}
          />
        </label>
        <div className="new-ws-form__actions">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={!name.trim()}>
            Create board
          </Button>
        </div>
      </form>
    </Modal>
  )
}
