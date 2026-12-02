import { useCallback, useRef, useState } from 'react'

export function useWallAction() {
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  const busy = useRef(false)
  const run = useCallback(async (operation: () => Promise<unknown>, success: string) => {
    if (busy.current) return false
    busy.current = true
    setPending(true)
    setMessage('')
    setError(false)
    try {
      await operation()
      setMessage(success)
      return true
    } catch (cause) {
      setError(true)
      setMessage(cause instanceof Error ? cause.message : 'The wall could not be saved.')
      return false
    } finally {
      busy.current = false
      setPending(false)
    }
  }, [])
  return { pending, message, error, run }
}
