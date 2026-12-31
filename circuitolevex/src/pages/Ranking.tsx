import { ArrowDown, ArrowUp, ChevronRight, Medal, Minus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Podium } from '@/components/Podium'
import { Avatar, Chips, Counter, cx, Empty, Field, PageHead, Query, Reveal, Skeleton } from '@/components/ui'
import { useBrackets, useRanking, useTournaments } from '@/lib/api'
import { useMeta } from '@/lib/app'
import { useContent } from '@/lib/content'
import { CATEGORIES, catLabel, playerKey, playerPath, type Brackets, type Category, type Gender, type RankingRow } from '@/lib/domain'

const TONE = ['text-gold', 'text-silver', 'text-bronze']

function Trend({ r }: { r: RankingRow }) {
  if (!r.has_history) return null
  if (r.is_new) return <span className="whitespace-nowrap text-[11px] font-bold tracking-tight text-lime">Nuevo</span>
  const n = r.change ?? 0, Icon = n > 0 ? ArrowUp : n < 0 ? ArrowDown : Minus
  return <span className={cx('inline-flex items-center gap-0.5 text-xs font-bold', n > 0 ? 'text-lime' : n < 0 ? 'text-danger' : 'text-muted')}><Icon className="size-3.5" aria-hidden />{n !== 0 && Math.abs(n)}<span className="sr-only">{n > 0 ? ' puestos ganados' : n < 0 ? ' puestos perdidos' : 'Sin cambios'}</span></span>
}

const Row = ({ position, name, to, wins, losses, value, unit, trend, delay }: { position: number; name: string; to: string; wins: number; losses: number; value: number; unit: string; trend?: React.ReactNode; delay: number }) => (
  <Reveal as="li" delay={delay}><Link to={to} className="group flex min-h-[76px] items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[.05] md:gap-5 md:px-7">
    <span className="w-10 shrink-0 md:w-14"><span className={cx('num block text-3xl md:text-4xl', TONE[position - 1] ?? 'text-[#c4c4c4]')}>{position}</span>{trend}</span>
    <Avatar name={name} size="size-11 text-base max-[379px]:hidden" />
    <span className="min-w-0 flex-1"><span className="block font-bold leading-snug md:text-lg">{name}</span><span className="mt-0.5 block text-xs text-muted md:hidden">{wins} V · {losses} D</span></span>
    <span className="hidden w-32 text-sm text-muted md:block"><strong className="num text-2xl text-white">{wins}</strong> V <strong className="num ml-2 text-2xl text-white">{losses}</strong> D</span>
    <span className="shrink-0 text-right"><span className="num block text-3xl md:text-4xl"><Counter value={value} /></span><span className="text-[11px] text-muted">{unit}</span></span>
    <ChevronRight className="size-5 shrink-0 text-[#777] transition group-hover:translate-x-1 group-hover:text-lime max-md:hidden" aria-hidden />
  </Link></Reveal>
)

/** Victorias y derrotas de cada jugador en el cuadro publicado de un torneo. */
function tournamentTable(b: Brackets[Category]) {
  const rows = new Map<string, { key: string; name: string; wins: number; losses: number }>()
  for (const m of b?.matches ?? []) if (!m.is_bye && m.pair1 && m.pair2) for (const side of [1, 2] as const) for (const name of side === 1 ? m.pair1 : m.pair2) {
    const key = playerKey(name), r = rows.get(key) ?? { key, name, wins: 0, losses: 0 }
    if (m.winner) r[m.winner === side ? 'wins' : 'losses']++
    rows.set(key, r)
  }
  return [...rows.values()].sort((a, b) => b.wins - a.wins || a.losses - b.losses || a.name.localeCompare(b.name, 'es'))
}

function ByTournament({ id, cat }: { id: string; cat: Category }) {
  const q = useBrackets(id)
  return <Query q={q} skeleton={<Skeleton rows={6} />}>{(data) => {
    const rows = tournamentTable(data[cat])
    let place = 0
    return rows.length ? <ol className="card divide-y divide-line overflow-hidden">{rows.map((r, i) => {
      if (!i || rows[i - 1].wins !== r.wins || rows[i - 1].losses !== r.losses) place = i + 1
      return <Row key={r.key} position={place} name={r.name} to={playerPath(r.key)} wins={r.wins} losses={r.losses} value={r.wins} unit={r.wins === 1 ? 'victoria' : 'victorias'} delay={Math.min(i, 8) * 40} />
    })}</ol> : <Empty icon={Medal} title="Próximamente">Todavía no hay cuadro publicado de {catLabel(cat)} en este torneo.</Empty>
  }}</Query>
}

function Season({ cat }: { cat: Category }) {
  const { t } = useContent()
  const q = useRanking(cat)
  return <Query q={q} skeleton={<Skeleton rows={6} />}>{(rows) => rows.length ? <>
    {rows.length >= 3 && <div className="mb-5"><Podium rows={rows} /></div>}
    <ol className="card divide-y divide-line overflow-hidden">{rows.map((r, i) => <Row key={r.key} position={r.position} name={r.name} to={playerPath(r.key)} wins={r.wins} losses={r.losses} value={r.points} unit="puntos" trend={<Trend r={r} />} delay={Math.min(i, 8) * 40} />)}</ol>
    <p className="mt-4 text-sm text-muted">V: victorias. D: derrotas. Se cuentan los partidos de los cuadros publicados.</p>
  </> : <Empty icon={Medal} title="La temporada está por escribirse">{t('ranking.vacio')}</Empty>}</Query>
}

export function Ranking() {
  const { t, s } = useContent()
  const [gender, setGender] = useState<Gender>('masculino')
  const [cat, setCat] = useState<Category>('masculino_diamante')
  const [event, setEvent] = useState('')
  const ts = useTournaments().data
  useMeta('Ranking', t('ranking.texto'))
  const levels = useMemo(() => CATEGORIES.filter((c) => c.gender === gender), [gender])
  const pickGender = (g: Gender) => {
    setGender(g)
    const same = `${g}_${cat.split('_')[1]}`
    setCat((CATEGORIES.find((c) => c.id === same) ?? CATEGORIES.find((c) => c.gender === g)!).id)
  }
  return <>
    <PageHead title={t('ranking.titulo')} text={t('ranking.texto')} image={t('ranking.imagen')} />
    <div className="page max-w-5xl">
      <div className="mb-10 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-end">
        <div className="space-y-3">
          <Chips label="Género" value={gender} onChange={pickGender} options={[{ id: 'masculino', label: 'Masculino' }, { id: 'femenino', label: 'Femenino' }]} />
          <Chips label="Categoría" value={cat} onChange={setCat} options={levels.map((c) => ({ id: c.id, label: c.level }))} />
        </div>
        <Field label="Competición"><select value={event} onChange={(e) => setEvent(e.target.value)}><option value="">Temporada {s.season}</option>{ts?.map((x) => <option key={x.id} value={x.id}>{x.club}</option>)}</select></Field>
      </div>
      <h2 className="mb-5 text-5xl md:text-6xl" aria-live="polite">{catLabel(cat)}</h2>
      <div key={cat + event} className="enter">{event ? <ByTournament id={event} cat={cat} /> : <Season cat={cat} />}</div>
    </div>
  </>
}
