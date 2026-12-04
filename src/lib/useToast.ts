import { useState, useCallback, useRef } from 'react'

export function useToast() {
  const [toast, setToast] = useState('')
  const timer = useRef<any>(null)
  const show = useCallback((msg: string) => {
    setToast(msg)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(''), 2000)
  }, [])
  return { toast, show }
}
