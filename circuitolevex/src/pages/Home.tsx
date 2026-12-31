import { ArrowRight, CalendarDays, ClipboardPen, Medal, MessageCircle, Network, Swords, Trophy, UsersRound, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { MatchCard } from '@/components/Match'
import { Podium } from '@/components/Podium'
import { TournamentCard } from '@/components/TournamentCard'
import { btn, Chips, Counter, cx, Empty, Photo, Query, Reveal, SectionTitle, Skeleton } from '@/components/ui'
import { useHome, useTournaments } from '@/lib/api'
import { useMeta } from '@/lib/app'
import { useClubPhoto, useContent } from '@/lib/content'
import { CATEGORIES, type Category, type HomeData, type Tournament } from '@/lib/domain'

const More = ({ to, children }: { to: string; children: string }) => <Link to={to} className="group flex min-h-11 shrink-0 items-center gap-2 text-sm font-bold text-lime">{children}<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></Link>

function Hero({ stats }: { stats: [string, number][] | null }) {
  const { t } = useContent()
  return (
    <section className="relative -mt-[calc(4rem+env(safe-area-inset-top))] flex min-h-[92dvh] flex-col justify-end overflow-hidden lg:-mt-20 lg:min-h-dvh">
      {/* La foto ocupa la parte alta en móvil y el lado derecho en escritorio, para no tapar al jugador */}
      <div className="absolute inset-x-0 top-0 h-[68%] overflow-hidden lg:left-[30%] lg:h-full">
        <Photo src={t('hero.imagen')} alt="" eager sizes="(max-width:1024px) 100vw, 70vw" className="hero-img size-full object-[56%_0%]" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/35 via-40% to-transparent lg:bg-gradient-to-r lg:from-bg lg:via-transparent" />
        <div className="absolute inset-x-0 bottom-0 hidden h-1/2 bg-gradient-to-t from-bg to-transparent lg:block" />
      </div>
      <div className="page relative pb-8 pt-28 lg:pb-12">
        <div aria-hidden className="hatch hero-item mb-5 h-3.5 w-28 text-lime" />
        <h1 className="hero-item max-w-[11ch] text-[clamp(4.2rem,20.5vw,10.5rem)] leading-[.82]" style={{ '--d': '110ms' } as never}><span className="sr-only">CIRCUITOLEVEX. </span>{t('hero.eslogan')}</h1>
        <div className="hero-item mt-8 flex flex-wrap items-center gap-3" style={{ '--d': '220ms' } as never}>
          <Link to="/torneos" className={btn('primary', 'group min-h-14 px-8 text-base')}>{t('hero.boton')}<ArrowRight className="size-5 transition-transform group-hover:translate-x-1" aria-hidden /></Link>
          <Link to="/ranking" className={btn('ghost', 'min-h-14 px-7 text-base')}>Ranking</Link>
        </div>
        <dl className="hero-item mt-10 grid min-h-[92px] grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line md:grid-cols-4" style={{ '--d': '330ms' } as never}>
          {(stats ?? [['', 0], ['', 0], ['', 0], ['', 0]]).map(([label, value], i) => (
            <div key={i} className="flex flex-col-reverse justify-end bg-[#121212]/95 p-4 md:p-5">{stats ? <><dt className="mt-1.5 text-xs text-muted md:text-sm">{label}</dt><dd className={cx('num text-4xl md:text-5xl', i === 1 && 'text-lime')}><Counter value={value as number} /></dd></> : <div className="skeleton h-14 !rounded-lg" />}</div>))}
        </dl>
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

const Feed = ({ title, list, icon, empty, text }: { title: string; list: HomeData['upcoming']; icon: LucideIcon; empty: string; text: string }) => (
  <section><SectionTitle>{title}</SectionTitle>
    {list.length ? <ul className="space-y-3">{list.slice(0, 4).map((m, i) => <Reveal as="li" key={m.id} delay={i * 70}><MatchCard m={m} /></Reveal>)}</ul> : <Empty icon={icon} title={empty}>{text}</Empty>}
  </section>
)

function Leaders({ leaders }: { leaders: HomeData['leaders'] }) {
  const cats = [...CATEGORIES].reverse().filter((c) => leaders[c.id]?.length)
  const [picked, setPicked] = useState<Category>()
  const { t } = useContent()
  const cat = cats.find((c) => c.id === picked) ?? cats[0]
  if (!cat) return <Empty icon={Medal} title="La temporada está por escribirse">{t('ranking.vacio')}</Empty>
  return <><div className="mb-5"><Chips label="Categoría" value={cat.id} onChange={setPicked} options={cats} /></div><div key={cat.id} className="enter"><Podium rows={leaders[cat.id]!} /></div></>
}

export function Home() {
  const { t, s } = useContent()
  const home = useHome(), ts = useTournaments()
  useMeta('', 'Circuito de torneos de pádel: consulta los torneos, inscribe a tu pareja y sigue los cuadros y el ranking.')
  const stats: [string, number][] | null = home.data && ts.data ? [
    ['Torneos', ts.data.length], ['Con inscripción abierta', ts.data.filter((x) => x.status === 'abierta').length], ['Parejas inscritas', home.data.pairs], ['Partidos jugados', home.data.matches_played]] : null
  const open = ts.data?.find((x) => x.status === 'abierta')
  const quick: [string, string, LucideIcon][] = [
    ['Inscribirse', open ? `/torneos/${open.id}?ver=inscripcion` : '/torneos', ClipboardPen], ['Cuadros', open ? `/torneos/${open.id}?ver=cuadro` : '/torneos', Network], ['Jugadores', '/jugadores', UsersRound], ['Contacto', '/contacto', MessageCircle]]
  return (
    <>
      <Hero stats={stats} />
      <nav aria-label="Accesos rápidos" className="border-y border-line bg-deep"><ul className="page grid grid-cols-4 !px-0 md:!px-8">
        {quick.map(([label, to, Icon]) => <li key={label} className="border-l border-line first:border-l-0"><Link to={to} className="group flex min-h-24 flex-col items-center justify-center gap-2 px-1 text-center text-xs font-semibold transition-colors hover:bg-white/[.04] md:min-h-20 md:flex-row md:gap-3 md:text-base"><Icon className="size-6 text-lime transition-transform group-hover:-translate-y-0.5" strokeWidth={1.75} aria-hidden />{label}</Link></li>)}
      </ul></nav>

      <div className="page space-y-20 pt-16 md:space-y-28 md:pt-24">
        <section><SectionTitle action={<More to="/torneos">Ver torneos</More>}>Torneos activos</SectionTitle>
          <Query q={ts} skeleton={<Skeleton rows={2} className="h-72" />}>{(all) => <Active all={all} />}</Query></section>
        <Query q={home} skeleton={<Skeleton rows={4} className="h-36" />}>{(h) => <>
          <div className="grid gap-16 lg:grid-cols-2 lg:gap-8">
            <Feed title="Próximos partidos" list={h.upcoming} icon={CalendarDays} empty="Próximamente" text="Los horarios aparecerán aquí al publicarse los cuadros." />
            <Feed title="Resultados recientes" list={h.results} icon={Swords} empty="Todo por jugar" text="Los marcadores aparecerán aquí en cuanto termine el primer partido." />
          </div>
        </>}</Query>
      </div>

      {/* La marca a pleno color: una sola vez en toda la página */}
      <Link to="/master-finals" className="group relative my-20 block overflow-hidden bg-lime text-black md:my-28">
        <div aria-hidden className="hatch slant absolute inset-y-0 right-0 w-1/2 text-black/12 transition-transform duration-700 group-hover:-translate-x-6" />
        <Reveal className="page relative py-14 md:py-24">
          <Trophy className="size-10 md:size-14" strokeWidth={1.75} aria-hidden />
          <h2 className="mt-5 text-[clamp(4rem,17vw,11rem)] leading-[.84]">{t('finals.titulo')}</h2>
          <p className="mt-6 max-w-2xl text-lg font-semibold leading-snug md:text-2xl">{t('finals.texto')}</p>
          <span className="mt-8 inline-flex min-h-12 items-center gap-3 rounded-full bg-black px-6 font-bold text-white">{s.events_count} {t('finals.1.titulo').toLowerCase()}<ArrowRight className="size-5 text-lime transition-transform group-hover:translate-x-1" aria-hidden />{s.qualified_pairs} {t('finals.3.titulo').toLowerCase()}</span>
        </Reveal>
      </Link>

      <section className="page"><SectionTitle action={<More to="/ranking">Ver ranking</More>}>{t('ranking.titulo')}</SectionTitle>
        <Query q={home} skeleton={<Skeleton rows={1} className="h-64" />}>{(h) => <Leaders leaders={h.leaders} />}</Query></section>
    </>
  )
}
