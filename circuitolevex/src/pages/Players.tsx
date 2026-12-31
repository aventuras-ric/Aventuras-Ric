import { ArrowLeft, Search, SearchX, Swords, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MatchCard } from '@/components/Match'
import { Avatar, btn, Button, Counter, cx, Empty, PageHead, Photo, Query, Reveal, SectionTitle, Skeleton } from '@/components/ui'
import { usePlayer, usePlayers } from '@/lib/api'
import { useMeta } from '@/lib/app'
import { useContent } from '@/lib/content'
import { catLabel, dateText, norm, playerPath, type PlayerProfile } from '@/lib/domain'

const PAGE = 24
export function Players() {
  const { t } = useContent()
  const q = usePlayers()
  const [text, setText] = useState('')
  const [shown, setShown] = useState(PAGE)
  useMeta('Jugadores', t('jugadores.texto'))
  return <>
    <PageHead title={t('jugadores.titulo')} text={t('jugadores.texto')} image={t('jugadores.imagen')} />
    <div className="page"><Query q={q} skeleton={<Skeleton rows={6} />}>{(all) => {
      if (!all.length) return <Empty icon={UsersRound} title="Próximamente">{t('jugadores.vacio')}</Empty>
      const list = all.filter((p) => norm(p.name).includes(norm(text.trim())))
      return <>
        <div className="relative mb-7 max-w-lg"><Search className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-lime" aria-hidden /><input type="search" aria-label="Buscar jugador" placeholder="Nombre del jugador" value={text} onChange={(e) => { setText(e.target.value); setShown(PAGE) }} className="input !rounded-full !pl-13" /></div>
        <p className="sr-only" role="status">{list.length} jugadores</p>
        {list.length ? <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{list.slice(0, shown).map((p, i) => (
          <Reveal as="li" key={p.key} delay={(i % 6) * 45}><Link to={playerPath(p.key)} className="card card-hover relative flex h-full items-center gap-4 overflow-hidden p-4">
            <Avatar name={p.name} size="size-16 text-2xl" tone="text-lime/25" />
            <span className="min-w-0 flex-1"><span className="block text-lg font-bold leading-tight">{p.name}</span><span className="mt-1 block text-xs text-muted">{p.categories.map(catLabel).join(', ')}</span><span className="mt-2 block text-xs text-muted"><strong className="num text-xl text-white">{p.wins}</strong> V <strong className="num ml-1.5 text-xl text-white">{p.losses}</strong> D</span></span>
            {p.best && <span className="text-right"><span className="num block text-4xl text-lime">{p.best.position}</span><span className="text-[11px] text-muted">ranking</span></span>}
          </Link></Reveal>))}</ul> : <Empty icon={SearchX} title="Sin resultados">Ningún jugador coincide con tu búsqueda.</Empty>}
        {list.length > shown && <div className="mt-8 text-center"><Button variant="ghost" onClick={() => setShown(shown + PAGE)}>Cargar más</Button></div>}
      </>
    }}</Query></div>
  </>
}

function Profile({ p }: { p: PlayerProfile }) {
  const { t } = useContent()
  const played = p.wins + p.losses
  const played_matches = p.matches.filter((m) => m.winner), next = p.matches.filter((m) => !m.winner)
  const stats: [string, number, string?][] = [['Partidos', played], ['Victorias', p.wins], ['Derrotas', p.losses], ['Efectividad', played ? Math.round((p.wins / played) * 100) : 0, '%']]
  return <>
    <header className="relative -mt-[calc(4rem+env(safe-area-inset-top))] overflow-hidden border-b border-line lg:-mt-20">
      <Photo src={t('ranking.imagen')} alt="" eager sizes="100vw" className="hero-img absolute inset-0 size-full opacity-60" />
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/75 to-bg/50" />
      <div className="page relative pb-10 pt-[calc(4.75rem+env(safe-area-inset-top))] lg:pt-28">
        <Link to="/jugadores" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold transition-colors hover:text-lime"><ArrowLeft className="size-5" aria-hidden />Jugadores</Link>
        <div className="hero-item mt-10 flex flex-col gap-6 md:mt-16 md:flex-row md:items-end md:gap-9">
          <Avatar name={p.name} size="size-28 text-5xl md:size-44 md:text-7xl" tone="text-lime/30" />
          <div className="min-w-0"><p className="font-semibold text-lime">{p.categories.map(catLabel).join(' · ')}</p><h1 className="mt-2 text-[clamp(3.2rem,13vw,8rem)] leading-[.86]">{p.name}</h1></div>
        </div>
        <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line md:grid-cols-4">{stats.map(([k, v, u], i) => <div key={k} className="flex flex-col-reverse bg-[#141414]/95 p-5"><dt className="mt-1.5 text-sm text-muted">{k}</dt><dd className={cx('num text-5xl md:text-6xl', i === 3 && 'text-lime')}>{u && !played ? '-' : <><Counter value={v} />{u}</>}</dd></div>)}</dl>
      </div>
    </header>
    <div className="page space-y-16 pt-14">
      {p.rankings.length > 0 && <section><SectionTitle>Ranking</SectionTitle><ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">{p.rankings.map((r) => <li key={r.category}><Link to="/ranking" className="card card-hover flex items-center gap-5 p-5"><span className="num text-7xl text-lime">{r.position}</span><span><span className="block font-bold">{catLabel(r.category)}</span><span className="mt-1 block text-sm text-muted">{r.points.toLocaleString('es-ES')} puntos</span></span></Link></li>)}</ul></section>}
      {next.length > 0 && <section><SectionTitle>Próximos partidos</SectionTitle><ul className="grid gap-3 lg:grid-cols-2">{next.map((m) => <li key={m.id}><MatchCard m={m} /></li>)}</ul></section>}
      <section><SectionTitle>Resultados</SectionTitle>{played_matches.length ? <ul className="grid gap-3 lg:grid-cols-2">{played_matches.map((m) => <li key={m.id}><MatchCard m={m} /></li>)}</ul> : <Empty icon={Swords} title="Todo por jugar">Todavía no hay partidos terminados.</Empty>}</section>
      {p.history.length > 0 && <section><SectionTitle>Historial</SectionTitle><ul className="card divide-y divide-line overflow-hidden">{p.history.map((h, i) => (
        <li key={i}><Link to={`/torneos/${h.tournament_id}?ver=cuadro&categoria=${h.category}`} className="grid gap-2 px-5 py-4 transition-colors hover:bg-white/[.05] md:grid-cols-[1.4fr_1fr_1fr_auto] md:items-center md:gap-5"><span><span className="block font-bold">{h.club}</span><span className="text-sm text-muted">{h.event_date ? dateText(h.event_date, false) : 'Fecha por confirmar'}</span></span><span className="text-sm">{catLabel(h.category)}</span><span className="text-sm text-muted">Pareja: <span className="font-semibold text-white">{h.partner}</span></span><span className="text-sm text-muted"><strong className="num text-2xl text-white">{h.wins}</strong> V <strong className="num ml-2 text-2xl text-white">{h.losses}</strong> D</span></Link></li>))}</ul></section>}
    </div>
  </>
}

export function PlayerPage() {
  const { key = '' } = useParams()
  const q = usePlayer(key.replaceAll('-', ' '))
  // Los perfiles de personas no se ofrecen a los buscadores
  useMeta(q.data?.name ?? 'Jugador', undefined, true)
  return <Query q={{ ...q, data: q.data === undefined ? undefined : { p: q.data } }} skeleton={<div className="page pt-8"><Skeleton rows={3} className="h-44" /></div>}>{({ p }) => p ? <Profile p={p} />
    : <div className="page pt-16"><h1 className="sr-only">Jugador</h1><Empty icon={SearchX} title="Perfil no disponible"><p>Este jugador no tiene datos publicados.</p><Link to="/jugadores" className={btn('primary', 'mt-6')}>Ver jugadores</Link></Empty></div>}</Query>
}
