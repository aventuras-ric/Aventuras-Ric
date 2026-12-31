import { QueryClientProvider, useQuery } from '@tanstack/react-query'
import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Spinner } from './components/ui'
import { listenSignals, PUBLIC_RELATED, queryClient, siteQuery } from './lib/api'
import { registerServiceWorker } from './lib/app'
import { Home } from './pages/Home'
import { PlayerPage, Players } from './pages/Players'
import { Contact, Finals, Goals, Legal, NotFound, SettingsPage, Sponsors } from './pages/simple'
import { Ranking } from './pages/Ranking'
import { ReviewsPage } from './pages/Reviews'
import { Tournaments } from './pages/Tournaments'
import { TournamentPage } from './pages/Tournament'

declare global { interface Window { __splash?: { done(): void; fail(): void } } }

const Gate = lazy(() => import('./gestion/Gate'))

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { window.__splash?.done() }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-5 p-6 text-center">
        <p className="text-xl font-bold">Algo no ha ido bien</p>
        <p className="text-muted">Vuelve a cargar la página para continuar.</p>
        <button type="button" onClick={() => location.reload()} className="min-h-12 rounded-full bg-lime px-7 font-bold text-black">Reintentar</button>
      </div>
    )
  }
}

function Shell() {
  const { data, isError } = useQuery(siteQuery)
  useEffect(() => { if (data) window.__splash?.done(); else if (isError) window.__splash?.fail() }, [data, isError])
  useEffect(() => listenSignals('signals', (topic) => {
    for (const t of [topic, ...(PUBLIC_RELATED[topic] ?? [])]) queryClient.invalidateQueries({ queryKey: [t] })
  }, () => queryClient.invalidateQueries()), [])
  if (!data) return null
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="objetivos" element={<Goals />} />
        <Route path="torneos" element={<Tournaments />} />
        <Route path="torneos/:id" element={<TournamentPage />} />
        <Route path="master-finals" element={<Finals />} />
        <Route path="ranking" element={<Ranking />} />
        <Route path="jugadores" element={<Players />} />
        <Route path="jugadores/:key" element={<PlayerPage />} />
        <Route path="resenas" element={<ReviewsPage />} />
        <Route path="patrocinadores" element={<Sponsors />} />
        <Route path="contacto" element={<Contact />} />
        <Route path="ajustes" element={<SettingsPage />} />
        <Route path="aviso-legal" element={<Legal page="aviso" />} />
        <Route path="privacidad" element={<Legal page="privacidad" />} />
        <Route path="cookies" element={<Legal page="cookies" />} />
        <Route path="index.html" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
      <Route path="gestion/*" element={<Suspense fallback={<Spinner />}><Gate /></Suspense>} />
    </Routes>
  )
}

export function App() {
  useEffect(registerServiceWorker, [])
  return (
    <Boundary>
      <QueryClientProvider client={queryClient}><BrowserRouter><Shell /></BrowserRouter></QueryClientProvider>
    </Boundary>
  )
}
