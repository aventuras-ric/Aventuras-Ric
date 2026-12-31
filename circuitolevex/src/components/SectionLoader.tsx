import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { Logo } from './ui'

/** Animación breve de marca al cambiar de sección. Si los datos tardan más, cada bloque muestra su esqueleto. */
export function SectionLoader() {
  const { pathname } = useLocation()
  const first = useRef(true)
  const [phase, setPhase] = useState<'off' | 'on' | 'out'>('off')
  useLayoutEffect(() => { if (first.current) first.current = false; else setPhase('on') }, [pathname])
  useEffect(() => {
    if (phase === 'off') return
    const t = setTimeout(() => setPhase(phase === 'on' ? 'out' : 'off'), phase === 'on' ? 300 : 180)
    return () => clearTimeout(t)
  }, [phase, pathname])
  if (phase === 'off') return null
  return (
    <div role="status" aria-label="Cargando" className="lv-load fixed inset-0 z-30 bg-bg transition-opacity duration-150" style={{ opacity: phase === 'out' ? 0 : 1, pointerEvents: phase === 'out' ? 'none' : undefined }}>
      <Logo className="h-24" /><div className="lv-court" aria-hidden><div className="lv-ball" /><div className="lv-shadow" /></div>
    </div>
  )
}
