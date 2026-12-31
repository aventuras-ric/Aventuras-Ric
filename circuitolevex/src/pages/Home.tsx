import { ArrowRight, CalendarDays, ClipboardPen, MessageCircle, Network, Trophy, UsersRound, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { TournamentCard } from '@/components/TournamentCard'
import { btn, cx, Empty, Photo, Query, Reveal, SectionTitle, Skeleton } from '@/components/ui'
import { useTournaments } from '@/lib/api'
import { useMeta } from '@/lib/app'
import { useClubPhoto, useContent } from '@/lib/content'
import type { Tournament } from '@/lib/domain'

const More = ({ to, children }: { to: string; children: string }) => <Link to={to} className="group flex min-h-11 shrink-0 items-center gap-2 text-sm font-bold text-lime">{children}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></Link>

function Hero() {
  const { t } = useContent()
  return (
    <section className="relative -mt-[calc(4rem+env(safe-area-inset-top))] flex min-h-dvh flex-col justify-end overflow-hidden lg:-mt-20 lg:min-h-dvh">
      {/* La foto ocupa la parte alta en móvil y el lado derecho en escritorio, para no tapar al jugador */}
      <div className="absolute inset-x-0 top-0 h-[68%] overflow-hidden lg:left-[30%] lg:h-full">
        <Photo src={t('hero.imagen')} alt="" eager sizes="(max-width:1024px) 100vw, 70vw" className="hero-img size-full object-[56%_0%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/35 via-40% to-transparent lg:bg-gradient-to-r lg:from-bg lg:via-transparent" />
        <div className="absolute inset-x-0 bottom-0 hidden h-1/2 bg-gradient-to-t from-bg to-transparent lg:block" />
      </div>
      <div className="page relative pb-[calc(116px+env(safe-area-inset-bottom))] pt-28 lg:pb-20">
        <div aria-hidden className="hatch hero-item mb-5 h-3.5 w-28 text-lime" />
        <h1 className="hero-item max-w-[11ch] text-[clamp(4.2rem,20.5vw,10.5rem)] leading-[.82]" style={{ '--d': '110ms' } as never}><span className="sr-only">CIRCUITOLEVEX. </span>{t('hero.eslogan')}</h1>
        <div className="hero-item mt-8 flex flex-wrap items-center gap-3" style={{ '--d': '220ms' } as never}>
          <Link to="/torneos" className={btn('primary', 'group min-h-14 px-8 text-base')}>{t('hero.boton')}<ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden /></Link>
          <Link to="/ranking" className={btn('ghost', 'min-h-14 px-7 text-base')}>Ranking</Link>
        </div>
      </div>
    </section>
  )
}

function Active({ all }: { all: Tournament[] }) {
  const photo = useClubPhoto()
  // Primero los que admiten inscripción; después, el resto de los que no han terminado
  const list = all.filter((t) => t.status !== 'finalizado').sort((a, b) => Number(b.status === 'abierta') - Number(a.status === 'abierta')).slice(0, 5)
  if (!list.length) return <Empty icon={CalendarDays} title="Próximamente">Estamos preparando los próximos torneos.</Empty>
  return (
    <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain px-4 pb-3 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-4">
      {list.map((t, i) => (
        <li key={t.id} className={cx('w-[84vw] max-w-[380px] shrink-0 snap-center md:w-auto md:max-w-none', i === 0 && 'md:col-span-2 lg:row-span-2')}>
          <Reveal delay={i * 70} className="h-full"><TournamentCard t={t} photo={photo(t, all.indexOf(t))} big={i === 0} className={i ? undefined : 'max-md:!min-h-[400px] lg:!min-h-full'} /></Reveal></li>))}
    </ul>
  )
}

export function Home() {
  const { t, s } = useContent()
  const ts = useTournaments()
  useMeta('', 'Circuito de torneos de pádel: consulta los torneos, inscribe a tu pareja y sigue los cuadros y el ranking.')
  const open = ts.data?.find((x) => x.status === 'abierta')
  const quick: [string, string, LucideIcon][] = [
    ['Inscribirse', open ? `/torneos/${open.id}?ver=inscripcion` : '/torneos', ClipboardPen], ['Cuadros', open ? `/torneos/${open.id}?ver=cuadro` : '/torneos', Network], ['Jugadores', '/jugadores', UsersRound], ['Contacto', '/contacto', MessageCircle]]
  return (
    <>
      <Hero />
      <nav aria-label="Accesos rápidos" className="border-y border-line bg-deep"><ul className="page grid grid-cols-4 !px-0 md:!px-8">
        {quick.map(([label, to, Icon]) => <li key={label} className="border-l border-line first:border-l-0"><Link to={to} className="group flex min-h-24 flex-col items-center justify-center gap-2 px-1 text-center text-xs font-semibold transition-colors hover:bg-white/[.04] md:min-h-20 md:flex-row md:gap-3 md:text-base"><Icon className="size-6 text-lime transition-transform group-hover:-translate-y-0.5" strokeWidth={1.75} aria-hidden />{label}</Link></li>)}
      </ul></nav>

      <section className="page pt-16 md:pt-24"><SectionTitle action={<More to="/torneos">Ver torneos</More>}>Torneos activos</SectionTitle>
          <Query q={ts} skeleton={<Skeleton rows={2} className="h-72" />}>{(all) => <Active all={all} />}</Query></section>

      {/* La marca a pleno color: una sola vez en toda la página */}
      <Link to="/master-finals" className="group relative -mb-20 mt-20 block overflow-hidden bg-lime text-black md:mt-28 lg:-mb-28">
        <div aria-hidden className="hatch slant absolute inset-y-0 right-0 w-1/2 text-black/12 transition-transform duration-700 group-hover:-translate-x-6" />
        <Reveal className="page relative py-14 md:py-24">
          <Trophy className="size-10 md:size-14" strokeWidth={1.75} aria-hidden />
          <h2 className="mt-5 text-[clamp(4rem,17vw,11rem)] leading-[.84]">{t('finals.titulo')}</h2>
          <p className="mt-6 max-w-2xl text-lg font-semibold leading-snug md:text-2xl">{t('finals.texto')}</p>
          <span className="mt-8 inline-flex min-h-12 items-center gap-3 rounded-full bg-black px-6 font-bold text-white">{s.events_count} {t('finals.1.titulo').toLowerCase()}<ArrowRight className="size-5 text-lime transition-transform group-hover:translate-x-1" aria-hidden />{s.qualified_pairs} {t('finals.3.titulo').toLowerCase()}</span>
        </Reveal>
      </Link>
    </>
  )
}
