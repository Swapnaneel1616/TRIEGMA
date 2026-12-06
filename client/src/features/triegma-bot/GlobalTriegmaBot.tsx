import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { BoardBotTrigger } from './BoardBotTrigger'
import { botSceneForPath, isBoardPath, isHomePath } from './botScenes'
import { TriegmaBotChat } from './TriegmaBotChat'
import { useTriegmaBot } from './TriegmaBotContext'
import { useAppNavAnchor } from './useAppNavAnchor'
import './global-triegma-bot.css'

/**
 * Global hang + chat:
 * - Home: hang only; click shows intro (no chat)
 * - Workspaces / board: hang opens chat; hang hides while chat is open
 * - Leaving a board closes chat at every level
 */
export function GlobalTriegmaBot() {
  const { open, toggleChat, closeChat } = useTriegmaBot()
  const location = useLocation()
  const navBottom = useAppNavAnchor()
  const scene = useMemo(() => botSceneForPath(location.pathname), [location.pathname])
  const onHome = isHomePath(location.pathname)
  const onBoard = isBoardPath(location.pathname)
  const [homeIntroOpen, setHomeIntroOpen] = useState(false)

  useEffect(() => {
    document.documentElement.style.setProperty('--bot-nav-bottom', `${navBottom}px`)
  }, [navBottom])

  // Close chat whenever we leave a board (exit workspace playground / Go inside)
  useEffect(() => {
    if (!onBoard && open) closeChat()
  }, [onBoard, location.pathname, open, closeChat])

  // Reset home intro when leaving home
  useEffect(() => {
    if (!onHome) setHomeIntroOpen(false)
  }, [onHome])

  // Never keep chat open on home
  useEffect(() => {
    if (onHome && open) closeChat()
  }, [onHome, open, closeChat])

  const onHangClick = () => {
    if (onHome) {
      setHomeIntroOpen((v) => !v)
      return
    }
    toggleChat()
  }

  // While chat is open, hang is gone (lives in chat header instead)
  const showHang = onHome || !open

  return (
    <div
      className={`global-triegma-bot${open ? ' global-triegma-bot--open' : ''}${
        onBoard ? ' global-triegma-bot--board' : ''
      }${onHome ? ' global-triegma-bot--home' : ''}`}
    >
      {showHang ? (
        <div className="global-triegma-bot__hang" style={{ top: navBottom }}>
          <BoardBotTrigger
            open={false}
            onClick={onHangClick}
            greets={scene.greets}
            pinnedMessage={
              onHome && homeIntroOpen
                ? scene.homeIntro ?? scene.intro
                : undefined
            }
            ariaLabel={
              onHome
                ? 'TriegmaBot introduction'
                : open
                  ? 'Close TriegmaBot chat'
                  : 'Open TriegmaBot chat'
            }
          />
        </div>
      ) : null}

      {!onHome ? (
        <div
          className="global-triegma-bot__panel"
          style={{ top: navBottom }}
          aria-hidden={!open}
        >
          <TriegmaBotChat
            open={open}
            onClose={closeChat}
            intro={scene.intro}
            starters={scene.starters}
            sceneKey={onBoard ? 'board' : location.pathname}
          />
        </div>
      ) : null}
    </div>
  )
}
