import { useEffect, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import { BoardBotTrigger } from './BoardBotTrigger'
import { botSceneForPath } from './botScenes'
import { TriegmaBotChat } from './TriegmaBotChat'
import { useTriegmaBot } from './TriegmaBotContext'
import { useAppNavAnchor } from './useAppNavAnchor'
import './global-triegma-bot.css'

/** Persistent hang + chat — hidden on home; hangs from live navbar elsewhere */
export function GlobalTriegmaBot() {
  const { open, toggleChat, closeChat } = useTriegmaBot()
  const location = useLocation()
  const onHome = location.pathname === '/'
  const navBottom = useAppNavAnchor()
  const scene = useMemo(() => botSceneForPath(location.pathname), [location.pathname])
  const onBoard = location.pathname.startsWith('/board')

  useEffect(() => {
    document.documentElement.style.setProperty('--bot-nav-bottom', `${navBottom}px`)
  }, [navBottom])

  // No hanging bot on the landing page (story lives in walkthrough reels)
  if (onHome) {
    if (!open) return null
    // If chat was open and user navigates home, allow closing via panel only
    return (
      <div className="global-triegma-bot global-triegma-bot--open">
        <div className="global-triegma-bot__panel" style={{ top: navBottom }}>
          <TriegmaBotChat
            open={open}
            onClose={closeChat}
            intro={scene.intro}
            starters={scene.starters}
            sceneKey="/"
          />
        </div>
      </div>
    )
  }

  return (
    <div
      className={`global-triegma-bot${open ? ' global-triegma-bot--open' : ''}${
        onBoard ? ' global-triegma-bot--board' : ''
      }`}
    >
      <div className="global-triegma-bot__hang" style={{ top: navBottom }}>
        <BoardBotTrigger open={open} onClick={toggleChat} greets={scene.greets} />
      </div>
      <div className="global-triegma-bot__panel" style={{ top: navBottom }} aria-hidden={!open}>
        <TriegmaBotChat
          open={open}
          onClose={closeChat}
          intro={scene.intro}
          starters={scene.starters}
          sceneKey={onBoard ? 'board' : location.pathname}
        />
      </div>
    </div>
  )
}
