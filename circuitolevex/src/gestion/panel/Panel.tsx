import { CalendarDays, ClipboardList, ExternalLink, FileText, Handshake, LayoutDashboard, LogOut, Medal, Menu, MessageSquareText, Network, Settings, Trophy, Wallet, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { cx, Logo, Modal } from '@/components/ui'
import { listenSignals, queryClient } from '@/lib/api'
import { refreshTopic, UiProvider, useAllReviews, useRegistrations, useUi } from './kit'
import { Brackets } from './Brackets'
import { Contents } from './Contents'
import { Finance } from './Finance'
import { Config, Overview, Reviews, SponsorsAdmin } from './misc'
import { Finals, RankingAdmin } from './Ranking'
import { Registrations } from './Registrations'
import { TournamentsAdmin } from './Tournaments'

const MENU: { to: string; label: string; icon: LucideIcon; page: React.ComponentType }[] = [
  { to: '', label: 'Resumen', icon: LayoutDashboard, page: Overview },
  { to: 'inscripciones', label: 'Inscripciones', icon: ClipboardList, page: Registrations },
  { to: 'torneos', label: 'Torneos', icon: CalendarDays, page: TournamentsAdmin },
  { to: 'cuadros', label: 'Cuadros', icon: Network, page: Brackets },
  { to: 'ranking', label: 'Ranking', icon: Medal, page: RankingAdmin },
  { to: 'finals', label: 'Master Finals', icon: Trophy, page: Finals },
  { to: 'finanzas', label: 'Finanzas', icon: Wallet, page: Finance },
  { to: 'contenidos', label: 'Textos e imágenes', icon: FileText, page: Contents },
  { to: 'resenas', label: 'Reseñas', icon: MessageSquareText, page: Reviews },
  { to: 'patrocinadores', label: 'Patrocinadores', icon: Handshake, page: SponsorsAdmin },
  { to: 'configuracion', label: 'Configuración', icon: Settings, page: Config },
]

function Frame({ onLeave }: { onLeave: () => void }) {
  const { pathname } = useLocation()
  const { confirm } = useUi()
  const [open, setOpen] = useState(false)
  const fresh = useRegistrations().data?.filter((r) => !r.seen_at).length ?? 0
  const waiting = useAllReviews().data?.filter((r) => !r.approved).length ?? 0
  useEffect(() => { setOpen(false); scrollTo(0, 0) }, [pathname])
  useEffect(() => listenSignals('staff_signals', refreshTopic, () => queryClient.invalidateQueries({ queryKey: ['staff'] })), [])
  const badge = (n: number) => n > 0 && <span className="ml-auto rounded-full bg-lime px-2.5 py-0.5 text-xs font-extrabold text-black" aria-label={`${n} sin revisar`}>{n}</span>
  const nav = (
    <nav aria-label="Panel"><ul className="space-y-1">
      {MENU.map((m) => <li key={m.to}><NavLink to={m.to ? `/gestion/${m.to}` : '/gestion'} end={!m.to} onClick={() => setOpen(false)} className={({ isActive }) => cx('flex min-h-11 items-center gap-3 rounded-2xl px-4 text-[15px] font-semibold', isActive ? 'bg-white/10 text-lime' : 'text-muted hover:text-white')}>
        <m.icon className="size-5 shrink-0" aria-hidden />{m.label}{m.to === 'inscripciones' && badge(fresh)}{m.to === 'resenas' && badge(waiting)}</NavLink></li>)}
      <li className="border-t border-line pt-2"><Link to="/" className="flex min-h-11 items-center gap-3 rounded-2xl px-4 text-[15px] font-semibold text-muted hover:text-white"><ExternalLink className="size-5" aria-hidden />Ver la web</Link></li>
      <li><button type="button" onClick={async () => { setOpen(false); if (await confirm({ title: 'Cerrar sesión', text: 'Tendrás que volver a introducir tu contraseña para entrar.', action: 'Cerrar sesión' })) onLeave() }} className="flex min-h-11 w-full items-center gap-3 rounded-2xl px-4 text-[15px] font-semibold text-muted hover:text-white"><LogOut className="size-5" aria-hidden />Cerrar sesión</button></li>
    </ul></nav>
  )
  const current = MENU.find((m) => pathname.replace(/^\/gestion\/?/, '').split('/')[0] === m.to)
  return (
    <div className="lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-dvh overflow-y-auto border-r border-line bg-[#141414] p-4 lg:block"><Logo className="mb-6 ml-4 mt-2 h-16" />{nav}</aside>
      <header className="glass sticky top-0 z-40 flex min-h-16 items-center justify-between border-b border-line px-4 pt-[env(safe-area-inset-top)] lg:hidden">
        <span className="text-lg font-extrabold">{current?.label ?? 'Panel'}</span>
        <button type="button" onClick={() => setOpen(true)} className="flex min-h-11 items-center gap-2 rounded-full border border-line px-4 font-semibold"><Menu className="size-5" aria-hidden />Menú{badge(fresh + waiting)}</button>
      </header>
      <Modal open={open} onClose={() => setOpen(false)} title="Menú">{nav}</Modal>
      <main key={current?.to} className="enter mx-auto w-full min-w-0 max-w-[1180px] px-4 pb-24 pt-6 md:px-8 lg:pt-10">
        <Routes>{MENU.map((m) => <Route key={m.to} index={!m.to} path={m.to || undefined} element={<m.page />} />)}<Route path="*" element={<Overview />} /></Routes>
      </main>
    </div>
  )
}
export default function Panel({ onLeave }: { onLeave: () => void }) { return <UiProvider><Frame onLeave={onLeave} /></UiProvider> }
