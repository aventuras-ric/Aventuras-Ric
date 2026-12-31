import { CalendarDays, Ellipsis, Handshake, House, Medal, MessageSquareText, Phone, Settings, Target, Trophy, UsersRound, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router-dom'
import { useContent } from '@/lib/content'
import { ContactModal } from './Contact'
import { SectionLoader } from './SectionLoader'
import { cx, Instagram, Logo, Modal } from './ui'

export const SECTIONS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: '/', label: 'Inicio', icon: House },
  { to: '/torneos', label: 'Torneos', icon: CalendarDays },
  { to: '/ranking', label: 'Ranking', icon: Medal },
  { to: '/jugadores', label: 'Jugadores', icon: UsersRound },
  { to: '/master-finals', label: 'Master Finals', icon: Trophy },
  { to: '/objetivos', label: 'Objetivos', icon: Target },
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
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => { setMore(false); if (action !== 'POP') window.scrollTo(0, 0) }, [pathname, action])
  useEffect(() => { const f = () => setScrolled(window.scrollY > 24); f(); addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f) }, [])
  const inMore = !BAR.some((b) => (b === '/' ? pathname === '/' : pathname.startsWith(b)))
  const dock = 'relative flex h-full w-full flex-col items-center justify-center gap-1 rounded-[22px] text-[11px] font-semibold transition-colors'

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#contenido" className="sr-only z-[60] rounded-full bg-lime px-5 py-3 font-bold text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Saltar al contenido</a>
      {/* La cabecera flota sobre la foto y se vuelve sólida al bajar */}
      <header className={cx('sticky top-0 z-40 border-b pt-[env(safe-area-inset-top)] transition-colors duration-300', scrolled ? 'glass !bg-[#121212]/88 border-line' : 'border-transparent bg-gradient-to-b from-black/70 to-transparent')}>
        <div className="page flex h-16 items-center justify-between gap-4 lg:h-20">
          <Link to="/" aria-label="CIRCUITOLEVEX, ir al inicio" className="flex min-h-11 shrink-0 items-center"><Logo className="h-12 lg:h-14" /></Link>
          <nav aria-label="Principal" className="hidden lg:block">
            <ul className="flex items-center xl:gap-2">
              {SECTIONS.map((x) => (
                <li key={x.to}><NavLink to={x.to} end={x.to === '/'} className={({ isActive }) =>
                  cx('group relative flex min-h-11 items-center whitespace-nowrap px-[7px] font-display text-base font-bold uppercase tracking-wide transition-colors xl:px-2.5 xl:text-lg', isActive ? 'text-white' : 'text-[#c4c4c4] hover:text-white')}>
                  {({ isActive }) => <>{x.label}<span aria-hidden className={cx('hatch-fine absolute inset-x-[7px] bottom-1 h-1.5 origin-left text-lime transition-transform duration-300', isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100')} /></>}</NavLink></li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <SectionLoader />
      <main id="contenido" key={pathname} className="enter -mt-[calc(4rem+env(safe-area-inset-top))] flex-1 pb-20 pt-[calc(4rem+env(safe-area-inset-top))] lg:-mt-20 lg:pb-28 lg:pt-20"><Outlet /></main>

      <footer className="relative overflow-hidden border-t border-line bg-deep pb-[calc(104px+env(safe-area-inset-bottom))] lg:pb-0">
        <div aria-hidden className="hatch h-3 text-white/8" />
        <div className="page grid gap-10 py-14 md:grid-cols-[1.5fr_1.2fr_.8fr]">
          <div>
            <Logo className="h-24" />
            <p className="display mt-6 max-w-xs text-3xl">{t('hero.eslogan')}</p>
            {s.instagram_url && <a href={s.instagram_url} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-11 items-center gap-2 font-semibold transition-colors hover:text-lime"><Instagram className="size-5 text-lime" />{s.instagram_handle}</a>}
          </div>
          <nav aria-label="Secciones"><ul className="grid grid-cols-2 gap-x-4">
            {SECTIONS.slice(1, 9).map((x) => <li key={x.to}><Link to={x.to} className="flex min-h-11 items-center text-sm text-muted transition-colors hover:text-white">{x.label}</Link></li>)}
          </ul></nav>
          <nav aria-label="Legal y contacto"><ul>
            <li><button type="button" onClick={() => setContact(true)} className="flex min-h-11 items-center text-sm font-semibold text-white transition-colors hover:text-lime">Contáctanos</button></li>
            {LEGAL.map(([to, l]) => <li key={to}><Link to={to} className="flex min-h-11 items-center text-sm text-muted transition-colors hover:text-white">{l}</Link></li>)}
          </ul></nav>
        </div>
      </footer>

      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
        <ul className="glass mx-auto grid h-[68px] max-w-md grid-cols-4 gap-1 rounded-[28px] border border-white/12 p-1.5 shadow-[0_18px_40px_-10px_#000]">
          {SECTIONS.filter((x) => BAR.includes(x.to)).map((x) => (
            <li key={x.to}><NavLink to={x.to} end={x.to === '/'} className={({ isActive }) => cx(dock, isActive ? 'bg-lime text-black' : 'text-[#c4c4c4]')}>
              <x.icon className="size-[22px]" aria-hidden />{x.label}</NavLink></li>
          ))}
          <li><button type="button" onClick={() => setMore(true)} aria-haspopup="dialog" className={cx(dock, inMore ? 'bg-lime text-black' : 'text-[#c4c4c4]')}><Ellipsis className="size-[22px]" aria-hidden />Más</button></li>
        </ul>
      </nav>

      <Modal open={more} onClose={() => setMore(false)} title="Más secciones">
        <ul className="divide-y divide-line border-y border-line">
          {SECTIONS.filter((x) => !BAR.includes(x.to)).map((x) => (
            <li key={x.to}><Link to={x.to} onClick={() => setMore(false)} aria-current={pathname === x.to ? 'page' : undefined} className="group flex min-h-[60px] items-center gap-4 font-display text-2xl font-bold uppercase leading-none aria-[current=page]:text-lime">
              <x.icon className="size-6 text-lime" strokeWidth={1.75} aria-hidden />{x.label}<span aria-hidden className="hatch-fine ml-auto h-2.5 w-8 text-white/20 transition-colors group-hover:text-lime group-aria-[current=page]:text-lime" /></Link></li>
          ))}
        </ul>
        <ul className="mt-4 flex flex-wrap gap-x-5">{LEGAL.map(([to, l]) => <li key={to}><Link to={to} onClick={() => setMore(false)} className="flex min-h-11 items-center text-sm text-muted">{l}</Link></li>)}</ul>
      </Modal>
      <ContactModal open={contact} onClose={() => setContact(false)} />
    </div>
  )
}
