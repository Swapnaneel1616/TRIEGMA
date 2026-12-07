import { useEffect, useMemo, useState } from 'react'
import type {
  ArchitectureNodeData,
  DbEngine,
  MicroserviceAttachment,
  MicroserviceAttachmentConfig,
  MicroserviceAttachmentKind,
  MicroserviceDef,
  MicroserviceTreeItem,
  NodeInternals,
  PartitionStrategy,
  ReplicationStrategy,
} from '@triegma/shared'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { AttachmentConfigForm } from './AttachmentConfigForm'
import {
  ATTACHMENT_OPTIONS,
  attachmentSummary,
  createAttachment,
  createService,
  createTreeItem,
  emptyInternals,
} from './microserviceHelpers'

type Props = {
  data: ArchitectureNodeData
  onChange: (next: ArchitectureNodeData) => void
}

type PendingAttach = {
  kind: MicroserviceAttachmentKind
  target: 'service' | { fileId: string }
  existing?: MicroserviceAttachment
}

function updateTreeItem(
  items: MicroserviceTreeItem[],
  id: string,
  fn: (item: MicroserviceTreeItem) => MicroserviceTreeItem,
): MicroserviceTreeItem[] {
  return items.map((item) => {
    if (item.id === id) return fn(item)
    if (item.children?.length) {
      return { ...item, children: updateTreeItem(item.children, id, fn) }
    }
    return item
  })
}

function removeTreeItem(items: MicroserviceTreeItem[], id: string): MicroserviceTreeItem[] {
  return items
    .filter((item) => item.id !== id)
    .map((item) =>
      item.children ? { ...item, children: removeTreeItem(item.children, id) } : item,
    )
}

function addChildToFolder(
  items: MicroserviceTreeItem[],
  folderId: string,
  child: MicroserviceTreeItem,
): MicroserviceTreeItem[] {
  return items.map((item) => {
    if (item.id === folderId && item.type === 'folder') {
      return { ...item, children: [...(item.children ?? []), child] }
    }
    if (item.children?.length) {
      return { ...item, children: addChildToFolder(item.children, folderId, child) }
    }
    return item
  })
}

function cloneService(s: MicroserviceDef): MicroserviceDef {
  return structuredClone(s)
}

function servicesEqual(a: MicroserviceDef, b: MicroserviceDef) {
  return JSON.stringify(a) === JSON.stringify(b)
}

function AttachmentChips({
  attachments,
  onEdit,
  onRemove,
}: {
  attachments: MicroserviceAttachment[]
  onEdit: (a: MicroserviceAttachment) => void
  onRemove: (id: string) => void
}) {
  if (!attachments.length) return null
  return (
    <div className="ms-attach">
      {attachments.map((a) => (
        <span key={a.id} className="ms-attach__chip">
          <button
            type="button"
            className="ms-attach__chip-main"
            onClick={() => onEdit(a)}
            title="Edit configuration"
          >
            {attachmentSummary(a)}
          </button>
          <button
            type="button"
            aria-label={`Remove ${attachmentSummary(a)}`}
            onClick={() => onRemove(a.id)}
          >
            ✕
          </button>
        </span>
      ))}
    </div>
  )
}

function TreeView({
  items,
  depth = 0,
  onAddChild,
  onRequestAttachment,
  onEditAttachment,
  onRemoveAttachment,
  onRename,
  onRemove,
}: {
  items: MicroserviceTreeItem[]
  depth?: number
  onAddChild: (folderId: string | null, type: 'folder' | 'file') => void
  onRequestAttachment: (fileId: string, kind: MicroserviceAttachmentKind) => void
  onEditAttachment: (fileId: string, attachment: MicroserviceAttachment) => void
  onRemoveAttachment: (fileId: string, attachmentId: string) => void
  onRename: (id: string, name: string) => void
  onRemove: (id: string) => void
}) {
  return (
    <ul className="ms-tree" style={{ paddingLeft: depth ? 12 : 0 }}>
      {items.map((item) => (
        <li key={item.id} className={`ms-tree__item ms-tree__item--${item.type}`}>
          <div className="ms-tree__row">
            <span className={`ms-tree__icon ms-tree__icon--${item.type}`} aria-hidden>
              {item.type === 'folder' ? 'dir' : 'file'}
            </span>
            <input
              className="ms-tree__name"
              value={item.name}
              onChange={(e) => onRename(item.id, e.target.value)}
            />
            {item.type === 'folder' && (
              <select
                className="ms-tree__add"
                defaultValue=""
                aria-label="Add inside folder"
                onChange={(e) => {
                  const v = e.target.value as 'folder' | 'file' | ''
                  e.target.value = ''
                  if (v === 'folder' || v === 'file') onAddChild(item.id, v)
                }}
              >
                <option value="" disabled>
                  Add…
                </option>
                <option value="folder">Add Folder</option>
                <option value="file">Add File</option>
              </select>
            )}
            {item.type === 'file' && (
              <select
                className="ms-tree__add"
                defaultValue=""
                aria-label="Add custom service"
                onChange={(e) => {
                  const v = e.target.value as MicroserviceAttachmentKind | ''
                  e.target.value = ''
                  if (v) onRequestAttachment(item.id, v)
                }}
              >
                <option value="" disabled>
                  Add custom…
                </option>
                {ATTACHMENT_OPTIONS.map((o) => (
                  <option key={o.kind} value={o.kind}>
                    {o.label}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              className="ms-tree__remove"
              aria-label={`Remove ${item.name}`}
              onClick={() => onRemove(item.id)}
            >
              ✕
            </button>
          </div>
          {item.type === 'file' && (
            <AttachmentChips
              attachments={item.attachments ?? []}
              onEdit={(a) => onEditAttachment(item.id, a)}
              onRemove={(id) => onRemoveAttachment(item.id, id)}
            />
          )}
          {item.type === 'folder' && item.children && item.children.length > 0 && (
            <TreeView
              items={item.children}
              depth={depth + 1}
              onAddChild={onAddChild}
              onRequestAttachment={onRequestAttachment}
              onEditAttachment={onEditAttachment}
              onRemoveAttachment={onRemoveAttachment}
              onRename={onRename}
              onRemove={onRemove}
            />
          )}
        </li>
      ))}
    </ul>
  )
}

function ServiceEditor({
  service,
  onSave,
  onBack,
  onDelete,
}: {
  service: MicroserviceDef
  onSave: (next: MicroserviceDef) => void
  onBack: () => void
  onDelete: () => void
}) {
  const [draft, setDraft] = useState(() => cloneService(service))
  const [classDraft, setClassDraft] = useState('')
  const [pending, setPending] = useState<PendingAttach | null>(null)
  const [savedFlash, setSavedFlash] = useState(false)
  const [confirm, setConfirm] = useState<'discard' | 'delete' | null>(null)

  useEffect(() => {
    setDraft(cloneService(service))
    setPending(null)
    setClassDraft('')
    setSavedFlash(false)
  }, [service.id])

  const dirty = useMemo(() => !servicesEqual(draft, service), [draft, service])

  const patch = (partial: Partial<MicroserviceDef>) => setDraft((d) => ({ ...d, ...partial }))

  const applyAttachment = (config: MicroserviceAttachmentConfig) => {
    if (!pending) return
    if (pending.existing) {
      const updated = { ...pending.existing, config }
      if (pending.target === 'service') {
        patch({
          attachments: (draft.attachments ?? []).map((a) =>
            a.id === updated.id ? updated : a,
          ),
        })
      } else {
        const fileId = pending.target.fileId
        patch({
          tree: updateTreeItem(draft.tree, fileId, (item) => ({
            ...item,
            attachments: (item.attachments ?? []).map((a) =>
              a.id === updated.id ? updated : a,
            ),
          })),
        })
      }
    } else {
      const created = createAttachment(pending.kind, config)
      if (pending.target === 'service') {
        patch({ attachments: [...(draft.attachments ?? []), created] })
      } else {
        const fileId = pending.target.fileId
        patch({
          tree: updateTreeItem(draft.tree, fileId, (item) => ({
            ...item,
            attachments: [...(item.attachments ?? []), created],
          })),
        })
      }
    }
    setPending(null)
  }

  const save = () => {
    onSave(draft)
    setSavedFlash(true)
    window.setTimeout(() => setSavedFlash(false), 1400)
  }

  return (
    <div className="ms-service">
      <div className="ms-service__nav">
        <button
          type="button"
          className="ms-service__back"
          onClick={() => {
            if (dirty) {
              setConfirm('discard')
              return
            }
            onBack()
          }}
        >
          ← Services
        </button>
        <div className="ms-service__nav-actions">
          {savedFlash ? <span className="ms-service__saved">Saved</span> : null}
          <Button size="sm" type="button" disabled={!dirty} onClick={save}>
            Save
          </Button>
          <button type="button" className="ms-service__delete" onClick={() => setConfirm('delete')}>
            Delete service
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirm === 'discard'}
        title="Discard changes?"
        description="You have unsaved edits on this service. Leave without saving?"
        confirmLabel="Discard"
        cancelLabel="Keep editing"
        danger
        onConfirm={() => {
          setConfirm(null)
          onBack()
        }}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        title="Delete service?"
        description={
          <>
            You are about to delete <strong>{draft.name || 'this service'}</strong>. This cannot be
            undone from here.
          </>
        }
        confirmLabel="Delete"
        cancelLabel="Keep it"
        danger
        onConfirm={() => {
          setConfirm(null)
          onDelete()
        }}
        onCancel={() => setConfirm(null)}
      />

      {pending && (
        <AttachmentConfigForm
          kind={pending.kind}
          initial={pending.existing?.config}
          confirmLabel={pending.existing ? 'Save config' : 'Add'}
          title={
            pending.existing
              ? `Edit ${ATTACHMENT_OPTIONS.find((o) => o.kind === pending.kind)?.label}`
              : undefined
          }
          onConfirm={applyAttachment}
          onCancel={() => setPending(null)}
        />
      )}

      {!pending && (
        <>
          <label className="ms-field">
            <span>Service name</span>
            <input
              value={draft.name}
              onChange={(e) => patch({ name: e.target.value })}
              placeholder="Name this service…"
            />
          </label>

          <div className="ms-tree-head">
            <div className="config-drawer__sec">Add</div>
            <select
              className="ms-tree__add"
              defaultValue=""
              aria-label="Add to service"
              onChange={(e) => {
                const v = e.target.value
                e.target.value = ''
                if (v === 'folder') {
                  patch({ tree: [...draft.tree, createTreeItem('folder', 'NewFolder')] })
                } else if (v === 'file') {
                  patch({ tree: [...draft.tree, createTreeItem('file', 'NewFile')] })
                } else if (v.startsWith('attach:')) {
                  const kind = v.slice('attach:'.length) as MicroserviceAttachmentKind
                  setPending({ kind, target: 'service' })
                }
              }}
            >
              <option value="" disabled>
                Add…
              </option>
              <option value="folder">Add Folder</option>
              <option value="file">Add File</option>
              {ATTACHMENT_OPTIONS.map((o) => (
                <option key={o.kind} value={`attach:${o.kind}`}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <div className="config-drawer__sec">Classes</div>
          <div className="ms-classes">
            {draft.classes.map((c) => (
              <span key={c} className="ms-classes__chip">
                {c}
                <button
                  type="button"
                  aria-label={`Remove ${c}`}
                  onClick={() => patch({ classes: draft.classes.filter((x) => x !== c) })}
                >
                  ✕
                </button>
              </span>
            ))}
          </div>
          <form
            className="ms-inline-form"
            onSubmit={(e) => {
              e.preventDefault()
              const name = classDraft.trim()
              if (!name || draft.classes.includes(name)) return
              patch({ classes: [...draft.classes, name] })
              setClassDraft('')
            }}
          >
            <input
              value={classDraft}
              onChange={(e) => setClassDraft(e.target.value)}
              placeholder="Class name…"
            />
            <Button size="sm" type="submit">
              Add class
            </Button>
          </form>

          <div className="config-drawer__sec">Database</div>
          <select
            className="ms-select"
            value={draft.database?.engine ?? ''}
            onChange={(e) => {
              const engine = e.target.value as DbEngine | ''
              patch({
                database: engine
                  ? {
                      engine,
                      partitioning: draft.database?.partitioning ?? 'none',
                      replication: draft.database?.replication ?? 'none',
                    }
                  : undefined,
              })
            }}
          >
            <option value="">None</option>
            <option value="postgres">Postgres</option>
            <option value="mongo">Mongo</option>
            <option value="mysql">MySQL</option>
            <option value="cassandra">Cassandra</option>
            <option value="dynamodb">DynamoDB</option>
            <option value="custom">Custom</option>
          </select>

          {draft.database && (
            <>
              <div className="config-drawer__sec">Partitioning</div>
              <select
                className="ms-select"
                value={draft.database.partitioning ?? 'none'}
                onChange={(e) =>
                  patch({
                    database: {
                      ...draft.database!,
                      partitioning: e.target.value as PartitionStrategy,
                    },
                  })
                }
              >
                <option value="none">None</option>
                <option value="hash">Hash</option>
                <option value="range">Range</option>
                <option value="list">List</option>
                <option value="geo">Geo</option>
              </select>
              <div className="config-drawer__sec">Replication</div>
              <select
                className="ms-select"
                value={draft.database.replication ?? 'none'}
                onChange={(e) =>
                  patch({
                    database: {
                      ...draft.database!,
                      replication: e.target.value as ReplicationStrategy,
                    },
                  })
                }
              >
                <option value="none">None</option>
                <option value="primary_replica">Primary–replica</option>
                <option value="multi_primary">Multi-primary</option>
                <option value="leaderless">Leaderless</option>
                <option value="quorum">Quorum</option>
              </select>
            </>
          )}

          <div className="config-drawer__sec">Service attachments</div>
          <AttachmentChips
            attachments={draft.attachments ?? []}
            onEdit={(a) => setPending({ kind: a.kind, target: 'service', existing: a })}
            onRemove={(id) =>
              patch({ attachments: (draft.attachments ?? []).filter((a) => a.id !== id) })
            }
          />
          {(draft.attachments?.length ?? 0) === 0 && (
            <p className="config-drawer__hint">Use Add… to attach rate limiter, retry, custom LB, Redis, …</p>
          )}

          <div className="config-drawer__sec">Folders & files</div>

          {draft.tree.length === 0 ? (
            <p className="config-drawer__hint">
              Use Add… above for Folder or File — they show up here. Then Save.
            </p>
          ) : (
            <TreeView
              items={draft.tree}
              onAddChild={(folderId, type) => {
                const child = createTreeItem(
                  type,
                  type === 'folder' ? 'NewFolder' : 'NewFile',
                )
                if (!folderId) {
                  patch({ tree: [...draft.tree, child] })
                  return
                }
                patch({ tree: addChildToFolder(draft.tree, folderId, child) })
              }}
              onRequestAttachment={(fileId, kind) =>
                setPending({ kind, target: { fileId } })
              }
              onEditAttachment={(fileId, attachment) =>
                setPending({ kind: attachment.kind, target: { fileId }, existing: attachment })
              }
              onRemoveAttachment={(fileId, attachmentId) =>
                patch({
                  tree: updateTreeItem(draft.tree, fileId, (item) => ({
                    ...item,
                    attachments: (item.attachments ?? []).filter((a) => a.id !== attachmentId),
                  })),
                })
              }
              onRename={(id, name) => {
                patch({
                  tree: updateTreeItem(draft.tree, id, (item) => ({ ...item, name })),
                })
              }}
              onRemove={(id) => patch({ tree: removeTreeItem(draft.tree, id) })}
            />
          )}

          <div className="ms-service__footer">
            <Button size="sm" type="button" disabled={!dirty} onClick={save}>
              Save microservice
            </Button>
            {dirty ? (
              <span className="config-drawer__hint">Unsaved changes</span>
            ) : (
              <span className="config-drawer__hint">All changes saved to the node</span>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export function MicroserviceDesigner({ data, onChange }: Props) {
  const internals: NodeInternals = data.internals ?? { designed: true, services: [] }
  const [activeServiceId, setActiveServiceId] = useState<string | null>(null)
  const [draftName, setDraftName] = useState('')
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null)

  const setInternals = (next: NodeInternals) =>
    onChange({ ...data, internals: { ...next, designed: true } })

  const active = internals.services.find((s) => s.id === activeServiceId)

  const deleteServiceById = (id: string) => {
    setInternals({
      ...internals,
      services: internals.services.filter((s) => s.id !== id),
      edges: (internals.edges ?? []).filter((e) => e.source !== id && e.target !== id),
      positions: Object.fromEntries(
        Object.entries(internals.positions ?? {}).filter(([key]) => key !== id),
      ),
    })
    if (activeServiceId === id) setActiveServiceId(null)
  }

  if (active) {
    return (
      <ServiceEditor
        service={active}
        onBack={() => setActiveServiceId(null)}
        onDelete={() => deleteServiceById(active.id)}
        onSave={(next) => {
          setInternals({
            ...internals,
            services: internals.services.map((s) => (s.id === next.id ? next : s)),
          })
        }}
      />
    )
  }

  return (
    <div className="ms-list">
      <p className="config-drawer__hint">
        Add microservices by name. Open one to add folders, files, classes, and configured custom
        attachments — then Save.
      </p>

      <form
        className="ms-inline-form"
        onSubmit={(e) => {
          e.preventDefault()
          const name = draftName.trim()
          if (!name) return
          const service = createService(name)
          setInternals({
            ...(data.internals ?? emptyInternals()),
            designed: true,
            services: [...internals.services, service],
          })
          setDraftName('')
          setActiveServiceId(service.id)
        }}
      >
        <input
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          placeholder="Name this service…"
          required
        />
        <Button size="sm" type="submit">
          Add microservice
        </Button>
      </form>

      <ul className="ms-list__items">
        {internals.services.map((s) => (
          <li key={s.id} className="ms-list__row">
            <button type="button" className="ms-list__card" onClick={() => setActiveServiceId(s.id)}>
              <strong>{s.name || 'Untitled'}</strong>
              <span>
                {s.classes.length} class{s.classes.length === 1 ? '' : 'es'}
                {s.database?.engine ? ` · ${s.database.engine}` : ''}
                {(s.attachments?.length ?? 0) > 0
                  ? ` · ${s.attachments!.length} attachment${s.attachments!.length === 1 ? '' : 's'}`
                  : ''}
              </span>
            </button>
            <button
              type="button"
              className="ms-list__trash"
              title="Delete service"
              aria-label={`Delete ${s.name || 'service'}`}
              onClick={() => setPendingDelete({ id: s.id, name: s.name || 'this service' })}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M9 3h6m-8 4h10m-9 0 1 13h6l1-13M10 11v6m4-6v6"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </li>
        ))}
      </ul>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete service?"
        description={
          pendingDelete ? (
            <>
              You are about to delete <strong>{pendingDelete.name}</strong> and its connections.
              This cannot be undone from here.
            </>
          ) : null
        }
        confirmLabel="Delete"
        cancelLabel="Keep it"
        danger
        onConfirm={() => {
          if (pendingDelete) deleteServiceById(pendingDelete.id)
          setPendingDelete(null)
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
