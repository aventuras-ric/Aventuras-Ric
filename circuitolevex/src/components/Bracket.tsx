import { Clock, List, Network, Trophy } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { hour, roundName, type Match } from '@/lib/domain'
import { Scoreboard } from './Match'
import { Button, Chips, cx } from './ui'

const Tie = ({ m, final, animate }: { m: Match; final?: boolean; animate: boolean }) => (
  <div className={cx('card w-full overflow-hidden', final && 'border-lime/60', m.is_bye && 'opacity-70')}>
    <div className="flex items-center justify-between border-b border-line bg-white/[.03] px-4 py-2 text-xs text-muted">
      <span className="font-semibold">{final ? 'Final' : `Partido ${m.slot + 1}`}</span>
      {m.is_bye ? <span>Pasa directamente</span> : <span className="inline-flex items-center gap-1.5"><Clock className="size-3.5 text-lime" aria-hidden />{m.time ? hour(m.time) : 'Hora por confirmar'}</span>}
    </div>
    <Scoreboard compact pair1={m.pair1} pair2={m.pair2} winner={m.winner} score={m.score} bye={m.is_bye} animate={animate} />
  </div>
)

/**
 * Cuadro eliminatorio. En móvil se consulta ronda a ronda y se puede abrir entero;
 * en pantallas grandes se ve siempre el árbol completo, que se desplaza en su contenedor.
 */
export function BracketTree({ size, matches }: { size: number; matches: Match[] }) {
  const rounds = useMemo(() => Array.from({ length: Math.log2(size) }, (_, i) => matches.filter((m) => m.round === i + 1).sort((a, b) => a.slot - b.slot)), [size, matches])
  const names = rounds.map((r) => roundName(r.length))
  const firstOpen = rounds.findIndex((r) => r.some((m) => !m.winner))
  const [picked, setPicked] = useState<string>()
  const [full, setFull] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const active = picked ?? String(firstOpen < 0 ? rounds.length - 1 : firstOpen)
  const go = (v: string) => {
    setPicked(v)
    const el = scroller.current, col = el?.querySelectorAll<HTMLElement>('[data-round]')[Number(v)]
    if (el && col) el.scrollTo({ left: col.offsetLeft - 24, behavior: 'smooth' })
  }
  const final = rounds.at(-1)?.[0]
  const champion = final?.winner === 1 ? final.pair1 : final?.winner === 2 ? final.pair2 : null
  return (
    <div>
      {champion && (
        <div key={champion.join()} className="enter relative mb-8 overflow-hidden rounded-card bg-lime p-6 text-black md:p-9">
          <div aria-hidden className="hatch slant absolute inset-y-0 right-0 w-1/2 text-black/12" />
          <div className="relative flex items-center gap-5"><Trophy className="size-12 shrink-0 md:size-16" strokeWidth={1.75} aria-hidden /><div><p className="font-bold">Pareja campeona</p><p className="display mt-1 text-4xl md:text-6xl">{champion.join(' y ')}</p></div></div>
        </div>
      )}
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Chips label="Rondas" value={active} onChange={go} options={names.map((label, i) => ({ id: String(i), label }))} />
        <Button variant="ghost" className="self-start md:hidden" onClick={() => setFull(!full)} aria-pressed={full}>{full ? <List className="size-5 text-lime" aria-hidden /> : <Network className="size-5 text-lime" aria-hidden />}{full ? 'Ver por rondas' : 'Ver cuadro completo'}</Button>
      </div>
      {!full && <ol key={active} className="enter space-y-3 md:hidden">{rounds[Number(active)].map((m) => <li key={m.slot}><Tie m={m} final={Number(active) === rounds.length - 1} animate={Number(active) > 0} /></li>)}</ol>}
      <div ref={scroller} role="region" aria-label="Cuadro del torneo, desplázate para ver todas las rondas" tabIndex={0} className={cx('overflow-x-auto overscroll-x-contain rounded-card border border-line bg-deep p-4 md:p-6', !full && 'max-md:hidden')}>
        <div className="flex w-max gap-10">
          {rounds.map((ms, r) => (
            <section key={r} data-round className="flex w-[272px] flex-col">
              <h3 className="mb-4 flex items-center gap-3 text-2xl">{names[r]}<span aria-hidden className="hatch-fine h-2 flex-1 text-white/12" /></h3>
              <ol className="flex flex-1 flex-col">{ms.map((m) => <li key={m.slot} className={cx('tie', r < rounds.length - 1 && 'out', r > 0 && 'in')}><Tie m={m} final={r === rounds.length - 1} animate={r > 0} /></li>)}</ol>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
