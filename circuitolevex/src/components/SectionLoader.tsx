import { useIsFetching } from '@tanstack/react-query'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { queryClient } from '@/lib/api'
import { Button, Logo } from './ui'

/**
 * Animación breve al cambiar de sección. Deja libre la navegación, dura al menos 0,3 s y
 * sigue visible hasta que llegan los datos. A los 10 s ofrece reintentar.
 */
export function SectionLoader() {
  const { pathname } = useLocation()
  const first = useRef(true)
  const [phase, setPhase] = useState<'off' | 'on' | 'out' | 'fail'>('off')
  const [min, setMin] = useState(false)
  const pending = useIsFetching({ predicate: (q) => q.state.status === 'pending' && !q.meta?.silent })

  const start = () => { setMin(false); setPhase('on') }
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return }
    start()
  }, [pathname])
  useEffect(() => {
    if (phase === 'on') {
      const a = setTimeout(() => setMin(true), 300), b = setTimeout(() => setPhase('fail'), 10_000)
      return () => { clearTimeout(a); clearTimeout(b) }
    }
    if (phase === 'out') { const t = setTimeout(() => setPhase('off'), 180); return () => clearTimeout(t) }
  }, [phase, pathname])
  useEffect(() => { if ((phase === 'on' && min && !pending) || (phase === 'fail' && !pending)) setPhase('out') }, [phase, min, pending])

  if (phase === 'off') return null
  return (
    <div role="status" aria-label="Cargando"
      className="lv-load fixed inset-x-0 bottom-[calc(68px+env(safe-area-inset-bottom))] top-[calc(64px+env(safe-area-inset-top))] z-30 bg-bg transition-opacity duration-150 lg:bottom-0 lg:top-[76px]"
      style={{ opacity: phase === 'out' ? 0 : 1, pointerEvents: phase === 'out' ? 'none' : undefined }}>
      <Logo className="h-24" />
      {phase === 'fail'
        ? <div role="alert" className="px-6"><p className="mb-5 text-muted">Está tardando más de lo normal. Revisa tu conexión.</p>
            <Button onClick={() => { start(); queryClient.resetQueries({ predicate: (q) => q.state.status !== 'success' }) }}>Reintentar</Button></div>
        : <div className="lv-court" aria-hidden><div className="lv-ball" /><div className="lv-shadow" /></div>}
    </div>
  )
}
