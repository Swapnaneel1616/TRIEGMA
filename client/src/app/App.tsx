import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { GlobalTriegmaBot } from '@/features/triegma-bot/GlobalTriegmaBot'
import { TriegmaBotProvider } from '@/features/triegma-bot/TriegmaBotContext'
import { WelcomePage } from '@/pages/WelcomePage'
import { WorkspacesPage } from '@/pages/WorkspacesPage'
import { BoardPage } from '@/pages/BoardPage'

function AnimatedRoutes() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname.startsWith('/board') ? '/board' : location.pathname}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        style={{ minHeight: '100svh' }}
      >
        <Routes location={location}>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/workspaces" element={<WorkspacesPage />} />
          <Route path="/board/:id" element={<BoardPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.div>
    </AnimatePresence>
  )
}

export default function App() {
  return (
    <TriegmaBotProvider>
      <AnimatedRoutes />
      <GlobalTriegmaBot />
    </TriegmaBotProvider>
  )
}
