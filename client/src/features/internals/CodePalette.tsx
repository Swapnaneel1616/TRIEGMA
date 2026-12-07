import { useEffect, useState } from 'react'
import type { MicroserviceDef } from '@triegma/shared'
import { Button } from '@/components/ui/Button'
import { flattenTreePreview, type CodeUnitKind, type StagedCodeUnit } from './treeOps'
import './code-palette.css'

export const CODE_DND_MIME = 'application/x-triegma-code'

type Props = {
  service: MicroserviceDef
  onPlaceRoot: (unit: StagedCodeUnit) => void
}

const KINDS: Array<{ kind: CodeUnitKind; label: string; hint: string }> = [
  { kind: 'folder', label: 'Folder', hint: 'Package / directory' },
  { kind: 'file', label: 'File', hint: 'Drop onto a folder' },
  { kind: 'class', label: 'Class', hint: 'Owned by the service' },
]

export function CodePalette({ service, onPlaceRoot }: Props) {
  const [kind, setKind] = useState<CodeUnitKind>('folder')
  const [name, setName] = useState('')
  const [staged, setStaged] = useState<StagedCodeUnit | null>(null)
  const preview = flattenTreePreview(service.tree)
  const structureKey = `${service.classes.join('|')}::${preview.map((p) => p.id).join('|')}`

  useEffect(() => {
    setStaged(null)
  }, [structureKey])

  const stage = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    setStaged({ kind, name: trimmed })
    setName('')
  }

  return (
    <div className="code-palette">
      <p className="internals-flow__nav-label">Components</p>
      <div className="code-palette__kinds">
        {KINDS.map((k) => (
          <button
            key={k.kind}
            type="button"
            className={`code-palette__kind${kind === k.kind ? ' code-palette__kind--active' : ''}`}
            onClick={() => setKind(k.kind)}
            title={k.hint}
          >
            <strong>{k.label}</strong>
            <span>{k.hint}</span>
          </button>
        ))}
      </div>

      <form
        className="code-palette__name"
        onSubmit={(e) => {
          e.preventDefault()
          stage()
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={
            kind === 'folder'
              ? 'Folder name…'
              : kind === 'file'
                ? 'File name…'
                : 'Class name…'
          }
          aria-label="Component name"
        />
        <Button size="sm" type="submit" disabled={!name.trim()}>
          Stage
        </Button>
      </form>

      {staged ? (
        <div className="code-palette__staged">
          <p className="code-palette__staged-label">Drag onto canvas</p>
          <div
            className={`code-palette__chip code-palette__chip--${staged.kind}`}
            draggable
            onDragStart={(e) => {
              const payload = JSON.stringify(staged)
              e.dataTransfer.setData(CODE_DND_MIME, payload)
              e.dataTransfer.setData('text/plain', payload)
              e.dataTransfer.effectAllowed = 'copy'
            }}
          >
            <span className="code-palette__chip-kind">{staged.kind}</span>
            <strong>{staged.name}</strong>
          </div>
          <div className="code-palette__staged-actions">
            <Button
              size="sm"
              type="button"
              onClick={() => {
                onPlaceRoot(staged)
                setStaged(null)
              }}
            >
              Add to root
            </Button>
            <Button size="sm" variant="ghost" type="button" onClick={() => setStaged(null)}>
              Clear
            </Button>
          </div>
          <p className="internals-flow__nav-hint">
            {staged.kind === 'file'
              ? 'Drag onto a folder to nest it, or Add to root.'
              : staged.kind === 'folder'
                ? 'Drag onto root or a folder, or Add to root.'
                : 'Add to root attaches the class to this service.'}
          </p>
        </div>
      ) : (
        <p className="internals-flow__nav-hint">
          Pick Folder / File / Class, name it, Stage, then drag onto the canvas.
        </p>
      )}

      <div className="code-palette__tree">
        <p className="internals-flow__nav-label">Folders &amp; files</p>
        {preview.length === 0 && service.classes.length === 0 ? (
          <p className="code-palette__empty">Nothing yet — stage a component to start.</p>
        ) : (
          <ul className="code-palette__tree-list">
            {service.classes.map((cls) => (
              <li key={`cls-${cls}`} className="code-palette__tree-item code-palette__tree-item--class">
                <span>CLASS</span>
                <strong>{cls}</strong>
              </li>
            ))}
            {preview.map((item) => (
              <li
                key={item.id}
                className={`code-palette__tree-item code-palette__tree-item--${item.type}`}
                style={{ paddingLeft: `${0.55 + item.depth * 0.75}rem` }}
              >
                <span>{item.type === 'folder' ? 'DIR' : 'FILE'}</span>
                <strong>{item.name}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export function readStagedFromDataTransfer(dt: DataTransfer): StagedCodeUnit | null {
  const raw = dt.getData(CODE_DND_MIME) || dt.getData('text/plain')
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as StagedCodeUnit
    if (!parsed?.kind || !parsed?.name) return null
    if (parsed.kind !== 'folder' && parsed.kind !== 'file' && parsed.kind !== 'class') return null
    return { kind: parsed.kind, name: String(parsed.name) }
  } catch {
    return null
  }
}
