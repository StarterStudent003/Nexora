import { useEffect, useState } from 'react'
export default function usePersisted<T>(key: string, initial: T) {
  const [value, set] = useState<T>(() => {
    try { const s = localStorage.getItem('nexora.' + key); return s ? JSON.parse(s) as T : initial } catch { return initial }
  })
  useEffect(() => { try { localStorage.setItem('nexora.' + key, JSON.stringify(value)) } catch { /* storage blocked */ } }, [key, value])
  return [value, set] as const
}
