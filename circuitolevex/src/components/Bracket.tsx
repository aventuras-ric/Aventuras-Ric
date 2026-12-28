import { Clock, Trophy } from 'lucide-react'
import { useMemo } from 'react'
import { hour, roundName, type Match } from '@/lib/domain'
import { cx } from './ui'

function Pair({ pair, state, bye, animate }: { pair: [string, string] | null; state: 'win' | 'lose' | 'none'; bye?: boolean; animate: boolean }) {
  return (
    <div className={cx('flex min-h-[54px] items-center gap-2 rounded-xl px-3 py-2 text-[13px] leading-snug', state === 'win' ? 'bg-lime font-bold text-black' : state === 'lose' ? 'text-[#9a9a9a]' : 'text-white')}>
      {pair
        ? <div key={pair.join()} className={cx('min-w-0 flex-1', animate && 'advance')}><p className="truncate" title={pair[0]}>{pair[0]}</p><p className="truncate" title={pair[1]}>{pair[1]}</p></div>
        : <p className="flex-1 text-[#8f8f8f]">{bye ? 'BYE' : 'Por decidir'}</p>}
      {state === 'win' && <Trophy className="size-4 shrink-0" aria-label="Ganador" />}
    </div>
  )
}

/** Árbol eliminatorio. Se desplaza dentro de su propio contenedor. */
export function BracketTree({ size, matches }: { size: number; matches: Match[] }) {
  const rounds = useMemo(() => {
    const n = Math.log2(size)
    return Array.from({ length: n }, (_, i) => matches.filter((m) => m.round === i + 1).sort((a, b) => a.slot - b.slot))
  }, [size, matches])
  const final = rounds.at(-1)?.[0]
  const champion = final?.winner === 1 ? final.pair1 : final?.winner === 2 ? final.pair2 : null
  return (
    <div>
      {champion && (
        <div key={champion.join()} className="enter mb-6 flex items-center gap-4 rounded-card border border-lime bg-card p-5 shadow-glow">
          <Trophy className="size-9 shrink-0 text-lime" aria-hidden />
          <div><p className="text-sm font-semibold text-lime">Pareja campeona</p><p className="text-lg font-extrabold leading-tight">{champion.join(' y ')}</p></div>
        </div>
      )}
      <div role="region" aria-label="Cuadro del torneo, desplázate para ver todas las rondas" tabIndex={0} className="card overflow-x-auto overscroll-x-contain !bg-[#131313] p-4 md:p-6">
        <div className="flex w-max gap-10">
          {rounds.map((ms, r) => (
            <section key={r} className="flex w-[232px] flex-col">
              <h3 className="mb-3 rounded-full border border-line py-2 text-center text-sm font-bold text-lime">{roundName(ms.length)}</h3>
              <ol className="flex flex-1 flex-col">
                {ms.map((m) => (
                  <li key={m.slot} className={cx('tie', r < rounds.length - 1 && 'out', r > 0 && 'in')}>
                    <div className={cx('w-full rounded-card border bg-card p-2', r === rounds.length - 1 ? 'border-lime/60' : 'border-line', m.is_bye && 'opacity-75')}>
                      <Pair pair={m.pair1} bye={m.is_bye} animate={r > 0} state={m.winner === 1 ? 'win' : m.winner ? 'lose' : 'none'} />
                      <div className="my-1 flex items-center justify-between gap-2 border-t border-line px-3 pt-1 text-xs text-muted">
                        {m.is_bye ? <span>Pasa directamente</span> : <>
                          <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden />{m.time ? hour(m.time) : 'Hora por confirmar'}</span>
                          {m.score && <span className="font-bold text-white">{m.score}</span>}</>}
                      </div>
                      <Pair pair={m.pair2} bye={m.is_bye} animate={r > 0} state={m.winner === 2 ? 'win' : m.winner ? 'lose' : 'none'} />
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
