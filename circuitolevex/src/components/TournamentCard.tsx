import { ArrowUpRight, CalendarDays, MapPin, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { dateText, priceText, STATUS, type Status, type Tournament } from '@/lib/domain'
import { cx, Occupancy, Photo } from './ui'

export const StatusTag = ({ status, className }: { status: Status; className?: string }) => (
  <span className={cx('inline-flex min-h-8 items-center gap-2 rounded-full px-3 text-xs font-bold', status === 'abierta' ? 'bg-lime text-black' : 'border border-white/20 bg-black/70 text-white', className)}>
    <span aria-hidden className={cx('size-1.5 rounded-full', status === 'abierta' ? 'live bg-black text-black' : status === 'finalizado' ? 'bg-[#888]' : 'bg-white')} />{STATUS[status]}</span>
)
export const pairsText = (n: number) => `${n} ${n === 1 ? 'pareja inscrita' : 'parejas inscritas'}`

/** Cartel de torneo. `big` lo muestra como protagonista. */
export function TournamentCard({ t, photo, big, className }: { t: Tournament; photo: string; big?: boolean; className?: string }) {
  const left = t.categories.reduce((n, c) => n + c.places_left, 0)
  return (
    <Link to={`/torneos/${t.id}`} className={cx('card-hover group relative flex h-full flex-col justify-end overflow-hidden rounded-card border border-line bg-card', big ? 'min-h-[460px] lg:min-h-[560px]' : 'min-h-[400px]', className)}>
      <Photo src={photo} alt="" sizes={big ? '(max-width:1024px) 100vw, 60vw' : '(max-width:767px) 100vw, (max-width:1024px) 50vw, 25vw'} className="absolute inset-0 size-full" />
      <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/75 via-35% to-deep/10" />
      <StatusTag status={t.status} className="absolute left-4 top-4" />
      <span aria-hidden className="absolute right-4 top-4 grid size-10 place-items-center rounded-full border border-white/20 bg-black/50 transition-colors duration-300 group-hover:border-lime group-hover:bg-lime group-hover:text-black"><ArrowUpRight className="size-5" /></span>
      <div className={cx('relative p-5', big && 'md:p-8')}>
        <h3 className={big ? 'text-[clamp(2.6rem,6vw,4.75rem)]' : 'text-[2rem]'}>{t.club}</h3>
        <ul className={cx('mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[#d6d6d6]', big ? 'text-base' : 'text-[13px]')}>
          <li className="flex items-center gap-1.5"><CalendarDays className="size-4 shrink-0 text-lime" aria-hidden />{t.event_date ? dateText(t.event_date, false) : 'Fecha por confirmar'}</li>
          {t.province && <li className="flex items-center gap-1.5"><MapPin className="size-4 shrink-0 text-lime" aria-hidden />{t.province}</li>}
        </ul>
        <div className="mt-4 border-t border-white/15 pt-4">
          <div className="mb-2.5 flex items-center justify-between gap-3 text-[13px]"><span className="flex items-center gap-1.5 font-semibold"><UsersRound className="size-4 text-lime" aria-hidden />{pairsText(t.pairs)}</span><span className="text-muted">{t.categories.length} {t.categories.length === 1 ? 'categoría' : 'categorías'}</span></div>
          <Occupancy pairs={t.pairs} left={left} />
          <p className={cx('num mt-4', big ? 'text-3xl' : 'text-2xl')}>{priceText(t)}</p>
        </div>
      </div>
    </Link>
  )
}
