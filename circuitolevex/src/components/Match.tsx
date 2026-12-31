import { ChevronRight, Clock } from 'lucide-react'
import { Link } from 'react-router-dom'
import { catLabel, dateText, hour, parseSets, stageName, type FeedMatch } from '@/lib/domain'
import { cx } from './ui'

/** Marcador: una fila por pareja y un dígito por set, como en una retransmisión. */
export function Scoreboard({ pair1, pair2, winner, score, bye, animate, compact }: {
  pair1: [string, string] | null; pair2: [string, string] | null; winner: 1 | 2 | null; score: string; bye?: boolean; animate?: boolean; compact?: boolean
}) {
  const sets = parseSets(score)
  const row = (side: 1 | 2) => {
    const pair = side === 1 ? pair1 : pair2, won = winner === side
    return (
      <div className={cx('relative flex items-center gap-3 pl-4 pr-3', compact ? 'min-h-[54px] py-1.5' : 'min-h-16 py-2.5')}>
        {won && <span aria-hidden className="hatch-fine absolute inset-y-2 left-0 w-1.5 rounded-r-full bg-lime text-black/30" />}
        {pair
          ? <div key={pair.join()} className={cx('min-w-0 flex-1 leading-snug', compact ? 'text-[13px]' : 'text-[15px]', animate && 'advance', won ? 'font-bold text-white' : winner ? 'text-[#9c9c9c]' : 'font-medium text-white')}>
              <p className="truncate" title={pair[0]}>{pair[0]}</p><p className="truncate" title={pair[1]}>{pair[1]}</p>{won && <span className="sr-only">Ganador</span>}</div>
          : <p className="flex-1 text-sm text-[#8f8f8f]">{bye ? 'BYE' : 'Por decidir'}</p>}
        {sets && <div className="flex shrink-0 gap-1">{sets.map((s, i) => {
          const mine = Number(s[side - 1]), other = Number(s[2 - side])
          return <span key={i} className={cx('num grid place-items-center rounded-lg !leading-none', compact ? 'h-8 w-7 text-xl' : 'h-10 w-9 text-[26px]', mine > other ? (won ? 'bg-lime text-black' : 'bg-white/14 text-white') : 'text-[#9c9c9c]')}>{s[side - 1]}</span>
        })}</div>}
      </div>
    )
  }
  return <div>{row(1)}<div className="mx-4 border-t border-line" />{row(2)}{score && !sets && <p className="num mx-4 mb-3 mt-1 text-xl text-lime">{score}</p>}</div>
}

/** Tarjeta de partido con su torneo, categoría y ronda. Lleva al cuadro. */
export function MatchCard({ m, className }: { m: FeedMatch; className?: string }) {
  return (
    <Link to={`/torneos/${m.tournament_id}?ver=cuadro&categoria=${m.category}`} className={cx('card card-hover group block h-full overflow-hidden', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-line bg-white/[.03] px-4 py-2.5 text-xs text-muted">
        <span className="min-w-0 truncate font-semibold"><span className="text-white">{catLabel(m.category)}</span> · {stageName(m)}</span>
        {m.winner ? <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 font-bold text-white">Finalizado</span>
          : <span className="inline-flex shrink-0 items-center gap-1.5 font-bold text-lime"><Clock className="size-3.5" aria-hidden />{m.time ? hour(m.time) : 'Por confirmar'}</span>}
      </div>
      <Scoreboard pair1={m.pair1} pair2={m.pair2} winner={m.winner} score={m.score} />
      <div className="flex items-center justify-between gap-3 px-4 pb-3.5 pt-1 text-xs text-muted"><span className="truncate">{m.club} · {m.event_date ? dateText(m.event_date, false) : 'Fecha por confirmar'}</span><ChevronRight className="size-4 shrink-0 text-lime transition-transform group-hover:translate-x-1" aria-hidden /></div>
    </Link>
  )
}
