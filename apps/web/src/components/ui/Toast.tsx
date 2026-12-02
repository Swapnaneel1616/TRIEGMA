import { motion } from 'motion/react'
import './toast.css'

export function Toast({ message }: { message: string }) {
  return (
    <motion.div
      className="ui-toast"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      transition={{ duration: 0.25 }}
    >
      {message}
    </motion.div>
  )
}
