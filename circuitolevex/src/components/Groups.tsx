import { Clock } from 'lucide-react'
import { hour, type GroupEntry, type Match } from '@/lib/domain'
import { groupLetter, groupNumbers, signed, standings, type Standing } from '@/lib/groups'
import { cx, Reveal } from './ui'

export function StandingsTable({ rows, qualifiers }: { rows: Standing[]; qualifiers: number }) {
  return (
    <table className="w-full table-fixed text-sm">
      <thead><tr className="text-left text-xs text-muted">
        <th scope="col" className="w-8 py-2 font-semibold"><span className="sr-only">Posición</span></th><th scope="col" className="py-2 font-semibold">Pareja</th>
        <th scope="col" className="w-9 text-center font-semibold"><abbr title="Partidos jugados" className="no-underline">PJ</abbr></th>
        <th scope="col" className="w-9 text-center font-semibold"><abbr title="Partidos ganados" className="no-underline">PG</abbr></th>
        <th scope="col" className="w-12 text-center font-semibold">Sets</th><th scope="col" className="w-14 text-center font-semibold">Juegos</th>
      </tr></thead>
      <tbody>{rows.map((r, i) => (
        <tr key={r.entry.key} className="border-t border-line tabular-nums">
          <td className={cx('py-2.5 text-base font-extrabold', i < qualifiers ? 'text-lime' : 'text-muted')}>{i + 1}{i < qualifiers && <span className="sr-only"> (se clasifica)</span>}</td>
          <td className={cx('py-2.5 pr-2 leading-snug', i < qualifiers && 'font-bold')}>{r.entry.pair[0]}<br />{r.entry.pair[1]}</td>
          <td className="text-center text-muted">{r.played}</td><td className="text-center font-bold">{r.won}</td><td className="text-center text-muted">{signed(r.sets)}</td><td className="text-center text-muted">{signed(r.games)}</td>
        </tr>))}</tbody>
    </table>
  )
}

export function GroupStage({ entries, matches, qualifiers }: { entries: GroupEntry[]; matches: Match[]; qualifiers: number }) {
  return <>
    <ul className="grid items-start gap-5 lg:grid-cols-2">
      {groupNumbers(entries).map((g, i) => {
        const own = matches.filter((m) => m.round === 0 && m.group === g)
        const side = (m: Match, s: 1 | 2) => { const p = s === 1 ? m.pair1 : m.pair2; return <p className={cx('min-w-0 leading-snug', m.winner === s ? 'font-bold text-lime' : m.winner ? 'text-[#9a9a9a]' : '')}>{p?.[0]}<br />{p?.[1]}{m.winner === s && <span className="sr-only"> (ganador)</span>}</p> }
        return (
          <Reveal as="li" key={g} delay={(i % 2) * 80} className="card p-4 md:p-6">
            <h3 className="mb-2 text-2xl">Grupo <span className="text-lime">{groupLetter(g)}</span></h3>
            <StandingsTable rows={standings(entries.filter((e) => e.group === g), own)} qualifiers={qualifiers} />
            {[...new Set(own.map((m) => m.matchday))].sort((a, b) => a! - b!).map((d) => (
              <section key={d} className="mt-5"><h4 className="mb-2 text-sm font-bold text-muted">Jornada {d}</h4>
                <ul className="space-y-2">{own.filter((m) => m.matchday === d).map((m) => (
                  <li key={m.slot} className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl border border-line bg-black/25 px-3 py-2.5 text-[13px]">
                    {side(m, 1)}
                    <div className="text-center text-xs text-muted">{m.score && <p className="text-sm font-bold text-white">{m.score}</p>}<p className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden />{m.time ? hour(m.time) : 'Por confirmar'}</p></div>
                    <div className="text-right">{side(m, 2)}</div>
                  </li>))}</ul></section>))}
          </Reveal>)
      })}
    </ul>
    <p className="mt-5 text-sm text-muted">{qualifiers > 0 && `Pasan a la fase final las ${qualifiers === 1 ? 'primeras de cada grupo' : `${qualifiers} primeras parejas de cada grupo`}. `}En caso de empate a victorias cuentan el enfrentamiento directo, la diferencia de sets y la de juegos.</p>
  </>
}
