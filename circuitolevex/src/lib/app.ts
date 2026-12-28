import { useEffect, useRef } from 'react'

/* Formularios a medias: mientras haya alguno, la app no se recarga para actualizarse. */
const busy = new Set<symbol>()
let pendingReload = false
export const requestReload = () => { if (busy.size) pendingReload = true; else location.reload() }
export function useFormGuard(active: boolean) {
  useEffect(() => {
    if (!active) return
    const id = Symbol()
    busy.add(id)
    return () => { busy.delete(id); if (pendingReload && !busy.size) setTimeout(() => { if (!busy.size) location.reload() }, 1500) }
  }, [active])
}

export function useMeta(title: string, description?: string, noindex = false) {
  useEffect(() => {
    document.title = title === '' ? 'CIRCUITOLEVEX | Circuito de torneos de pádel' : `${title} | CIRCUITOLEVEX`
    const set = (sel: string, make: () => HTMLElement, value: string) => {
      let el = document.head.querySelector<HTMLElement>(sel)
      if (!el) document.head.append((el = make()))
      el.setAttribute('content', value)
    }
    if (description) {
      set('meta[name="description"]', () => Object.assign(document.createElement('meta'), { name: 'description' }), description)
      set('meta[property="og:description"]', () => document.createElement('meta'), description)
    }
    set('meta[property="og:title"]', () => document.createElement('meta'), document.title)
    if (!noindex) return
    const robots = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex, nofollow' })
    document.head.append(robots)
    return () => robots.remove()
  }, [title, description, noindex])
}

export function useInterval(fn: () => void, ms: number) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => { const t = setInterval(() => ref.current(), ms); return () => clearInterval(t) }, [ms])
}

/** Busca versiones nuevas al abrir la app y al volver a ella, y se actualiza sola. */
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return
  const hadController = !!navigator.serviceWorker.controller
  let reloading = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController && !reloading) { reloading = true; requestReload() }
  })
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((reg) => {
    const check = () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}) }
    check()
    document.addEventListener('visibilitychange', check)
  }).catch(() => {})
}
