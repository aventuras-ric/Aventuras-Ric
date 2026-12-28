import { CalendarDays, MapPin, Search, SearchX } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Chips, cx, Empty, PageHead, Photo, Query, Reveal } from '@/components/ui'
import { useTournaments } from '@/lib/api'
import { useMeta } from '@/lib/app'
import { useClubPhoto, useContent } from '@/lib/content'
import { dateText, norm, priceText, STATUS, type Status, type Tournament } from '@/lib/domain'

const FILTERS = [{ id: 'todos', label: 'Todos' }, { id: 'abierta', label: 'Inscripción abierta' }, { id: 'proximos', label: 'Próximos' }, { id: 'pasados', label: 'Pasados' }] as const
type Filter = (typeof FILTERS)[number]['id']
const match: Record<Filter, (t: Tournament) => boolean> = {
  todos: () => true, abierta: (t) => t.status === 'abierta', proximos: (t) => t.status !== 'finalizado', pasados: (t) => t.status === 'finalizado',
}

export const StatusTag = ({ status, className }: { status: Status; className?: string }) => (
  <span className={cx('inline-flex items-center rounded-full px-3 py-1.5 text-xs font-bold', status === 'abierta' ? 'bg-lime text-black' : 'border border-white/25 bg-black/75 text-white', className)}>{STATUS[status]}</span>
)

export function Tournaments() {
  const { t } = useContent()
  const photo = useClubPhoto()
  const q = useTournaments()
  const [text, setText] = useState('')
  const [filter, setFilter] = useState<Filter>('todos')
  useMeta('Torneos', t('torneos.texto'))
  return (
    <div className="page">
      <PageHead title={t('torneos.titulo')} text={t('torneos.texto')} />
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <Chips label="Filtrar torneos" value={filter} onChange={setFilter} options={[...FILTERS]} />
        <div className="relative lg:w-80">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" aria-label="Buscar por nombre o provincia" placeholder="Nombre o provincia" value={text} onChange={(e) => setText(e.target.value)} className="input !rounded-full !pl-12" />
        </div>
      </div>
      <Query q={q}>{(all) => {
        const list = all.filter((x) => match[filter](x) && norm(`${x.club} ${x.province}`).includes(norm(text.trim())))
        if (!all.length) return <Empty icon={CalendarDays} title="Próximamente">Estamos preparando los próximos torneos.</Empty>
        return <>
          <p className="sr-only" role="status">{list.length} {list.length === 1 ? 'torneo' : 'torneos'}</p>
          {list.length ? (
            <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
              {list.map((x, i) => (
                <Reveal as="li" key={x.id} delay={(i % 4) * 70}>
                  <Link to={`/torneos/${x.id}`} className="card card-hover flex h-full flex-col overflow-hidden">
                    <div className="relative"><Photo src={photo(x, all.indexOf(x))} alt="" sizes="(max-width:767px) 100vw, (max-width:1024px) 50vw, 25vw" className="aspect-[16/10] w-full" />
                      <div className="absolute inset-0 bg-gradient-to-t from-card to-transparent to-45%" /><StatusTag status={x.status} className="absolute left-4 top-4" /></div>
                    <div className="flex flex-1 flex-col p-5 pt-2">
                      <h2 className="text-lg">{x.club}</h2>
                      {x.province && <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted"><MapPin className="size-3.5" aria-hidden />{x.province}</p>}
                      <div className="mt-auto space-y-2 pt-5 text-sm">
                        <p className="flex items-center gap-2 text-muted"><CalendarDays className="size-4 shrink-0 text-lime" aria-hidden />{x.event_date ? dateText(x.event_date, false) : 'Fecha por confirmar'}</p>
                        <p className="font-bold text-lime">{priceText(x)}</p>
                      </div>
                    </div>
                  </Link>
                </Reveal>))}
            </ul>) : <Empty icon={SearchX} title="Sin resultados">No hay torneos que coincidan con tu búsqueda.</Empty>}
        </>
      }}</Query>
    </div>
  )
}
