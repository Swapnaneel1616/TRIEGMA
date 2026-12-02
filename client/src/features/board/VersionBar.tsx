import { useState } from 'react'
import type { Workspace, WorkspaceVersion } from '@triegma/shared'
import { Button } from '@/components/ui/Button'
import './version-bar.css'

type Props = {
  workspace: Workspace
  onSelect: (versionId: string) => void
  onAdd: (name: string) => void
  onRename: (versionId: string, name: string) => void
}

export function VersionBar({ workspace, onSelect, onAdd, onRename }: Props) {
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')

  const active = workspace.versions.find((v) => v.id === workspace.activeVersionId)

  const startEdit = (v: WorkspaceVersion) => {
    setEditingId(v.id)
    setEditName(v.name)
  }

  return (
    <div className="version-bar">
      <div className="version-bar__row">
        <label className="version-bar__label" htmlFor="version-select">
          Version
        </label>
        <select
          id="version-select"
          className="version-bar__select"
          value={workspace.activeVersionId}
          onChange={(e) => onSelect(e.target.value)}
        >
          {workspace.versions.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setAdding(true)
            setNewName(`Version ${workspace.versions.length + 1}`)
          }}
        >
          + Version
        </Button>
        {active && (
          <button
            type="button"
            className="version-bar__rename"
            onClick={() => startEdit(active)}
            title="Rename active version"
          >
            Rename
          </button>
        )}
      </div>

      {active?.description ? (
        <p className="version-bar__desc">{active.description}</p>
      ) : null}

      {adding && (
        <form
          className="version-bar__form"
          onSubmit={(e) => {
            e.preventDefault()
            onAdd(newName.trim() || `Version ${workspace.versions.length + 1}`)
            setAdding(false)
            setNewName('')
          }}
        >
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="e.g. Dockerized, GoogleVersion"
            autoFocus
          />
          <Button size="sm" type="submit">
            Create
          </Button>
          <Button
            size="sm"
            variant="ghost"
            type="button"
            onClick={() => setAdding(false)}
          >
            Cancel
          </Button>
        </form>
      )}

      {editingId && (
        <form
          className="version-bar__form"
          onSubmit={(e) => {
            e.preventDefault()
            onRename(editingId, editName.trim() || 'Untitled')
            setEditingId(null)
          }}
        >
          <input
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            placeholder="Version name"
            autoFocus
          />
          <Button size="sm" type="submit">
            Save name
          </Button>
          <Button
            size="sm"
            variant="ghost"
            type="button"
            onClick={() => setEditingId(null)}
          >
            Cancel
          </Button>
        </form>
      )}
    </div>
  )
}
