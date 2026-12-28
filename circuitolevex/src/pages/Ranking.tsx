import { Medal } from 'lucide-react'
import { useState } from 'react'
import { Chips, Counter, cx, Empty, PageHead, Query, Reveal } from '@/components/ui'
import { useRanking } from '@/lib/api'
import { useMeta } from '@/lib/app'
import { useContent } from '@/lib/content'
import { CATEGORIES, catLabel, type Category, type Gender } from '@/lib/domain'

const PODIUM = ['text-[#FFD54A]', 'text-[#D3D8DE]', 'text-[#E09A5F]']

export function Ranking() {
  const { t } = useContent()
  const [gender, setGender] = useState<Gender>('masculino')
  const [cat, setCat] = useState<Category>('masculino_diamante')
  const q = useRanking(cat)
  useMeta('Ranking', t('ranking.texto'))
  const levels = CATEGORIES.filter((c) => c.gender === gender)
  const pickGender = (g: Gender) => {
    setGender(g)
    const same = `${g}_${cat.split('_')[1]}`
    setCat((CATEGORIES.find((c) => c.id === same) ?? CATEGORIES.find((c) => c.gender === g)!).id)
  }
  return (
    <div className="page max-w-4xl">
      <PageHead title={t('ranking.titulo')} text={t('ranking.texto')} />
      <div className="mb-7 space-y-3">
        <Chips label="Género" value={gender} onChange={pickGender} options={[{ id: 'masculino', label: 'Masculino' }, { id: 'femenino', label: 'Femenino' }]} />
        <Chips label="Categoría" value={cat} onChange={setCat} options={levels.map((c) => ({ id: c.id, label: c.level }))} />
      </div>
      <h2 className="mb-4 text-2xl" aria-live="polite">{catLabel(cat)}</h2>
      <Query q={q}>{(rows) => rows.length ? (
        <div key={cat} className="card px-5 md:px-8">
          <div className="flex justify-between border-b border-line py-3 text-sm text-muted" aria-hidden><span>Jugador</span><span>Puntos</span></div>
          <ol className="divide-y divide-line">
            {rows.map((r, i) => (
              <Reveal as="li" key={r.name} delay={Math.min(i, 10) * 40} className="flex min-h-16 items-center gap-4 py-3">
                <span className={cx('w-11 shrink-0 text-2xl font-extrabold tabular-nums', PODIUM[r.position - 1] ?? 'text-muted')}>{r.position}</span>
                <span className={cx('min-w-0 flex-1 font-semibold leading-snug', r.position <= 3 && 'text-lg', PODIUM[r.position - 1])}>{r.name}</span>
                <span className="shrink-0 text-lg font-extrabold"><Counter value={r.points} /><span className="sr-only"> puntos</span></span>
              </Reveal>
            ))}
          </ol>
        </div>) : <Empty key={cat} icon={Medal} title="La temporada está por escribirse">{t('ranking.vacio')}</Empty>}</Query>
    </div>
  )
}
