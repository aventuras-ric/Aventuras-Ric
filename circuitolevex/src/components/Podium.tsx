import { Link } from 'react-router-dom'
import { playerPath, type Leader } from '@/lib/domain'
import { Avatar, Counter, cx } from './ui'

const TONE = ['text-gold', 'text-silver', 'text-bronze']
const EDGE = ['border-gold/60', 'border-silver/35', 'border-bronze/40']

/** Tres primeras posiciones. En móvil, la primera ocupa todo el ancho. */
export function Podium({ rows }: { rows: Leader[] }) {
  return (
    <ol className="grid grid-cols-2 gap-3 md:grid-cols-3 md:items-end md:gap-4">
      {rows.slice(0, 3).map((r, i) => (
        <li key={r.key} className={cx(i === 0 && 'col-span-2 md:order-2 md:col-span-1', i === 1 && 'md:order-1', i === 2 && 'md:order-3')}>
          <Link to={playerPath(r.key)} className={cx('card card-hover relative flex h-full flex-col overflow-hidden p-5', EDGE[i], i === 0 ? 'md:min-h-[340px] md:p-7' : 'md:min-h-[270px]')}>
            <span aria-hidden className={cx('hatch fade-l absolute inset-y-0 right-0 w-3/5 opacity-15', TONE[i])} />
            <span className={cx('num relative', TONE[i], i === 0 ? 'text-8xl md:text-9xl' : 'text-6xl md:text-7xl')}>{r.position}</span>
            <div className={cx('relative mt-auto flex gap-3 pt-6', i === 0 ? 'items-center' : 'flex-col md:flex-row md:items-center')}>
              <Avatar name={r.name} size={i === 0 ? 'size-14 text-xl' : 'size-11 text-base'} tone={cx(TONE[i], 'opacity-30')} />
              <div className="min-w-0"><p className={cx('font-bold leading-tight', i === 0 ? 'text-xl' : 'text-base')}>{r.name}</p><p className="mt-1 text-sm text-muted"><span className="num text-2xl text-white"><Counter value={r.points} /></span> puntos</p></div>
            </div>
          </Link>
        </li>
      ))}
    </ol>
  )
}
