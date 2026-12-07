import { useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { BoardBotTrigger } from './BoardBotTrigger'
import {
  botSceneForPath,
  isBoardPath,
  isHangIntroOnlyPath,
  isHomePath,
} from './botScenes'
import { TriegmaBotChat } from './TriegmaBotChat'
import { useTriegmaBot } from './TriegmaBotContext'
import { useAppNavAnchor } from './useAppNavAnchor'
import './global-triegma-bot.css'

/**
 * Global hang + chat:
 * - Home / Workspaces: hang only; click shows long intro once, then fades back to greets
 * - Board: hang opens chat; hang hides while chat is open
 * - Leaving a board closes chat at every level
 */
export function GlobalTriegmaBot() {
  const { open, toggleChat, closeChat } = useTriegmaBot()
  const location = useLocation()
  const navBottom = useAppNavAnchor()
  const scene = useMemo(() => botSceneForPath(location.pathname), [location.pathname])
  const onHome = isHomePath(location.pathname)
  const onBoard = isBoardPath(location.pathname)
  const hangIntroOnly = isHangIntroOnlyPath(location.pathname)
  const [hangIntroOpen, setHangIntroOpen] = useState(false)

  useEffect(() => {
    document.documentElement.style.setProperty('--bot-nav-bottom', `${navBottom}px`)
  }, [navBottom])

  // Close chat whenever we leave a board (exit workspace playground / Go inside)
  useEffect(() => {
    if (!onBoard && open) closeChat()
  }, [onBoard, location.pathname, open, closeChat])

  // Reset pinned intro when leaving hang-only routes (or switching between them)
  useEffect(() => {
    setHangIntroOpen(false)
  }, [location.pathname])

  // Never keep chat open off-board (also blocks the workspaces flash)
  useEffect(() => {
    if (hangIntroOnly && open) closeChat()
  }, [hangIntroOnly, open, closeChat])

  const dismissHangIntro = useCallback(() => {
    setHangIntroOpen(false)
  }, [])

  const onHangClick = () => {
    if (hangIntroOnly) {
      setHangIntroOpen((v) => !v)
      return
    }
    toggleChat()
  }

  // While chat is open on a board, hang is gone (lives in chat header instead)
  const showHang = hangIntroOnly || !open

  return (
    <div
      className={`global-triegma-bot${open ? ' global-triegma-bot--open' : ''}${
        onBoard ? ' global-triegma-bot--board' : ''
      }${onHome ? ' global-triegma-bot--home' : ''}${
        hangIntroOnly ? ' global-triegma-bot--hang-intro' : ''
      }`}
    >
      {showHang ? (
        <div className="global-triegma-bot__hang" style={{ top: navBottom }}>
          <BoardBotTrigger
            open={false}
            onClick={onHangClick}
            greets={scene.greets}
            pinnedMessage={
              hangIntroOnly && hangIntroOpen
                ? scene.hangIntro ?? scene.intro
                : undefined
            }
            onPinnedDone={hangIntroOnly ? dismissHangIntro : undefined}
            ariaLabel={
              hangIntroOnly
                ? 'TriegmaBot introduction'
                : open
                  ? 'Close TriegmaBot chat'
                  : 'Open TriegmaBot chat'
            }
          />
        </div>
      ) : null}

      {onBoard ? (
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
            sceneKey="board"
          />
        </div>
      ) : null}
    </div>
  )
}
