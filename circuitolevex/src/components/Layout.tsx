import { CalendarDays, Ellipsis, Handshake, House, Medal, MessageSquareText, Phone, Settings, Target, Trophy, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { useContent } from '@/lib/content'
import { ContactModal } from './Contact'
import { SectionLoader } from './SectionLoader'
import { cx, Instagram, Logo, Modal } from './ui'

export const SECTIONS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Inicio', icon: House },
  { to: '/objetivos', label: 'Objetivos', icon: Target },
  { to: '/torneos', label: 'Torneos', icon: CalendarDays },
  { to: '/master-finals', label: 'Master Finals', icon: Trophy },
  { to: '/ranking', label: 'Ranking', icon: Medal },
  { to: '/resenas', label: 'Reseñas', icon: MessageSquareText },
  { to: '/patrocinadores', label: 'Patrocinadores', icon: Handshake },
  { to: '/contacto', label: 'Contacto', icon: Phone },
  { to: '/ajustes', label: 'Ajustes', icon: Settings },
]
const BAR = ['/', '/torneos', '/ranking']
const LEGAL = [['/aviso-legal', 'Aviso legal'], ['/privacidad', 'Privacidad'], ['/cookies', 'Cookies']]

export function Layout() {
  const { pathname } = useLocation()
  const action = useNavigationType()
  const { t, s } = useContent()
  const [more, setMore] = useState(false)
  const [contact, setContact] = useState(false)
  useEffect(() => { setMore(false); if (action !== 'POP') window.scrollTo(0, 0) }, [pathname, action])
  const inMore = !BAR.some((b) => (b === '/' ? pathname === '/' : pathname.startsWith(b)))

  return (
    <div className="flex min-h-dvh flex-col pb-[calc(68px+env(safe-area-inset-bottom))] lg:pb-0">
      <a href="#contenido" className="sr-only z-50 rounded-full bg-lime px-5 py-3 font-bold text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Saltar al contenido</a>
      <header className="glass sticky top-0 z-40 border-b border-line pt-[env(safe-area-inset-top)]">
        <div className="page flex h-16 items-center justify-between gap-4 lg:h-[76px]">
          <Link to="/" aria-label="CIRCUITOLEVEX, ir al inicio" className="flex min-h-11 shrink-0 items-center"><Logo className="h-12 lg:h-14" /></Link>
          <nav aria-label="Principal" className="hidden lg:block">
            <ul className="flex items-center">
              {SECTIONS.map((x) => (
                <li key={x.to}><NavLink to={x.to} end={x.to === '/'} className={({ isActive }) =>
                  cx('flex min-h-11 items-center whitespace-nowrap rounded-full px-2.5 text-[13px] font-semibold transition-colors xl:px-3.5 xl:text-sm', isActive ? 'bg-lime text-black' : 'text-muted hover:text-white')}>{x.label}</NavLink></li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <SectionLoader />
      <main id="contenido" key={pathname} className="enter flex-1 pb-20"><Outlet /></main>

      <footer className="border-t border-line bg-[#0a0a0a]">
        <div className="page grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo className="h-20" />
            <p className="mt-3 text-muted">{t('hero.eslogan')}</p>
            {s.instagram_url && <a href={s.instagram_url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold hover:text-lime"><Instagram className="size-5 text-lime" />{s.instagram_handle}</a>}
          </div>
          <nav aria-label="Secciones"><ul className="grid grid-cols-2 gap-x-4 md:grid-cols-1 xl:grid-cols-2">
            {SECTIONS.slice(1, 7).map((x) => <li key={x.to}><Link to={x.to} className="flex min-h-11 items-center text-sm text-muted hover:text-white">{x.label}</Link></li>)}
          </ul></nav>
          <nav aria-label="Legal y contacto"><ul>
            <li><button type="button" onClick={() => setContact(true)} className="flex min-h-11 items-center text-sm font-semibold text-white hover:text-lime">Contáctanos</button></li>
            {LEGAL.map(([to, l]) => <li key={to}><Link to={to} className="flex min-h-11 items-center text-sm text-muted hover:text-white">{l}</Link></li>)}
          </ul></nav>
        </div>
      </footer>

      <nav aria-label="Principal" className="glass fixed inset-x-0 bottom-0 z-40 border-t border-line pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="mx-auto grid h-[68px] max-w-lg grid-cols-4">
          {SECTIONS.filter((x) => BAR.includes(x.to)).map((x) => (
            <li key={x.to}><NavLink to={x.to} end={x.to === '/'} className={({ isActive }) => cx('flex h-full flex-col items-center justify-center gap-1 text-xs font-semibold', isActive ? 'text-lime' : 'text-muted')}>
              <x.icon className="size-6" aria-hidden />{x.label}</NavLink></li>
          ))}
          <li><button type="button" onClick={() => setMore(true)} aria-haspopup="dialog" className={cx('flex h-full w-full flex-col items-center justify-center gap-1 text-xs font-semibold', inMore ? 'text-lime' : 'text-muted')}>
            <Ellipsis className="size-6" aria-hidden />Más</button></li>
        </ul>
      </nav>

      <Modal open={more} onClose={() => setMore(false)} title="Más secciones">
        <ul className="grid grid-cols-2 gap-3">
          {SECTIONS.filter((x) => !BAR.includes(x.to)).map((x) => (
            <li key={x.to}><Link to={x.to} onClick={() => setMore(false)} aria-current={pathname === x.to ? 'page' : undefined}
              className="flex min-h-24 flex-col justify-between rounded-card border border-line bg-black/30 p-4 font-semibold aria-[current=page]:border-lime"><x.icon className="size-6 text-lime" aria-hidden />{x.label}</Link></li>
          ))}
        </ul>
        <ul className="mt-5 flex flex-wrap gap-x-5">{LEGAL.map(([to, l]) => <li key={to}><Link to={to} onClick={() => setMore(false)} className="flex min-h-11 items-center text-sm text-muted">{l}</Link></li>)}</ul>
      </Modal>
      <ContactModal open={contact} onClose={() => setContact(false)} />
    </div>
  )
}
