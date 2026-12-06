import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Button } from '@/components/ui/Button'
import { TriegmaBotLogo } from '@/components/triegma-bot-logo/TriegmaBotLogo'
import './triegma-bot-chat.css'

type Msg = { id: string; role: 'bot' | 'user'; text: string }

const FALLBACK_REPLIES = [
  "I'm with you on every page. Real AI coaching lands soon!",
  'Open Workspaces to create a board or try a demo.',
  'On a board: switch versions, add services, or Go inside an API.',
]

type Props = {
  open: boolean
  onClose: () => void
  intro: string
  starters: string[]
  sceneKey: string
}

function replyFor(userText: string, sceneKey: string): string {
  const t = userText.toLowerCase()
  if (sceneKey === '/' || sceneKey === '') {
    if (t.includes('workspace') || t.includes('enter') || t.includes('create') || t.includes('board')) {
      return 'Hit Enter Triegma or Workspaces, then New workspace — or open a Demo Board. I’ll meet you there.'
    }
    if (t.includes('triegma')) {
      return 'Triegma is Draw · Develop · Deploy — design boards that stay alive across Local → Cloud.'
    }
  }
  if (sceneKey === '/workspaces') {
    if (t.includes('demo')) {
      return 'Demo boards already have Local → Docker → Cloud. Click one to open the playground.'
    }
    if (t.includes('blank') || t.includes('new')) {
      return 'Use New workspace for a blank board — no demo auto-loads. Build your own graph.'
    }
  }
  if (sceneKey === 'board') {
    if (t.includes('inside') || t.includes('api')) {
      return 'Select a backend API and tap Go inside (or double-click) for the microservice playground.'
    }
    if (t.includes('cloud') || t.includes('local') || t.includes('version')) {
      return 'Use the Version bar: Local → Dockerized → Cloud. Add your own version anytime.'
    }
  }
  return FALLBACK_REPLIES[Math.floor(Math.random() * FALLBACK_REPLIES.length)]
}

export function TriegmaBotChat({ open, onClose, intro, starters, sceneKey }: Props) {
  const [input, setInput] = useState('')
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 'hi', role: 'bot', text: intro }])
  const [typing, setTyping] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const lastScene = useRef(sceneKey)

  // Refresh intro when scene changes (keep history unless scene jumps)
  useEffect(() => {
    if (lastScene.current === sceneKey) return
    lastScene.current = sceneKey
    setMsgs([{ id: crypto.randomUUID(), role: 'bot', text: intro }])
  }, [sceneKey, intro])

  useEffect(() => {
    if (!open) return
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [msgs, typing, open])

  // When opening chat, ensure latest intro is visible as first beat if empty
  useEffect(() => {
    if (!open) return
    setMsgs((prev) => {
      if (prev.length === 1 && prev[0].role === 'bot') {
        return [{ ...prev[0], text: intro }]
      }
      return prev
    })
  }, [open, intro])

  const pushBot = (text: string) => {
    setTyping(true)
    window.setTimeout(() => {
      setTyping(false)
      setMsgs((m) => [...m, { id: crypto.randomUUID(), role: 'bot', text }])
    }, 550 + Math.random() * 450)
  }

  const send = (text: string) => {
    const trimmed = text.trim()
    if (!trimmed || typing) return
    setMsgs((m) => [...m, { id: crypto.randomUUID(), role: 'user', text: trimmed }])
    setInput('')
    pushBot(replyFor(trimmed, sceneKey))
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.aside
          className="bot-chat"
          initial={{ x: 28, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 20, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          aria-label="TriegmaBot chat"
        >
          <header className="bot-chat__head">
            <TriegmaBotLogo variant="compact" loop interactive />
            <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close chat">
              Close
            </Button>
          </header>

          <div className="bot-chat__msgs" ref={listRef}>
            {msgs.map((m) => (
              <div key={m.id} className={`bot-chat__bubble bot-chat__bubble--${m.role}`}>
                {m.text}
              </div>
            ))}
            {typing ? (
              <div className="bot-chat__bubble bot-chat__bubble--bot bot-chat__bubble--typing">
                <span />
                <span />
                <span />
              </div>
            ) : null}
          </div>

          <div className="bot-chat__starters">
            {starters.map((s) => (
              <button key={s} type="button" className="bot-chat__chip" onClick={() => send(s)}>
                {s}
              </button>
            ))}
          </div>

          <form
            className="bot-chat__composer"
            onSubmit={(e) => {
              e.preventDefault()
              send(input)
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask TriegmaBot…"
              aria-label="Message TriegmaBot"
              disabled={typing}
            />
            <Button size="sm" type="submit" disabled={typing || !input.trim()}>
              Send
            </Button>
          </form>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  )
}
