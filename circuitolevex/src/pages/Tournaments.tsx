import { CalendarDays, Search, SearchX } from 'lucide-react'
import { useState } from 'react'
import { TournamentCard } from '@/components/TournamentCard'
import { Chips, Empty, PageHead, Query, Reveal } from '@/components/ui'
import { useTournaments } from '@/lib/api'
import { useMeta } from '@/lib/app'
import { useClubPhoto, useContent } from '@/lib/content'
import { norm, type Tournament } from '@/lib/domain'

const FILTERS = [{ id: 'todos', label: 'Todos' }, { id: 'abierta', label: 'Inscripción abierta' }, { id: 'proximos', label: 'Próximos' }, { id: 'pasados', label: 'Pasados' }] as const
type Filter = (typeof FILTERS)[number]['id']
const match: Record<Filter, (t: Tournament) => boolean> = {
  todos: () => true, abierta: (t) => t.status === 'abierta', proximos: (t) => t.status !== 'finalizado', pasados: (t) => t.status === 'finalizado',
}
const grid = 'grid gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-4'

export function Tournaments() {
  const { t } = useContent()
  const photo = useClubPhoto()
  const q = useTournaments()
  const [text, setText] = useState('')
  const [filter, setFilter] = useState<Filter>('todos')
  useMeta('Torneos', t('torneos.texto'))
  return <>
    <PageHead title={t('torneos.titulo')} text={t('torneos.texto')} image="/img/club-1.webp" />
    <div className="page">
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <Chips label="Filtrar torneos" value={filter} onChange={setFilter} options={[...FILTERS]} />
        <div className="relative lg:w-96">
          <Search className="pointer-events-none absolute left-5 top-1/2 size-5 -translate-y-1/2 text-lime" aria-hidden />
          <input type="search" aria-label="Buscar por nombre o provincia" placeholder="Nombre o provincia" value={text} onChange={(e) => setText(e.target.value)} className="input !rounded-full !pl-13" />
        </div>
      </div>
      <Query q={q} skeleton={<div className={grid}>{Array.from({ length: 8 }, (_, i) => <div key={i} aria-hidden className="skeleton h-[400px]" />)}</div>}>{(all) => {
        const list = all.filter((x) => match[filter](x) && norm(`${x.club} ${x.province}`).includes(norm(text.trim())))
        if (!all.length) return <Empty icon={CalendarDays} title="Próximamente">Estamos preparando los próximos torneos.</Empty>
        return <>
          <p className="sr-only" role="status">{list.length} {list.length === 1 ? 'torneo' : 'torneos'}</p>
          {list.length ? <ul className={grid}>{list.map((x, i) => <Reveal as="li" key={x.id} delay={(i % 4) * 70}><TournamentCard t={x} photo={photo(x, all.indexOf(x))} /></Reveal>)}</ul>
            : <Empty icon={SearchX} title="Sin resultados">No hay torneos que coincidan con tu búsqueda.</Empty>}
        </>
      }}</Query>
    </div>
  </>
}
