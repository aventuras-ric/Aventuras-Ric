import { Clock } from 'lucide-react'
import { hour, type GroupEntry, type Match } from '@/lib/domain'
import { groupLetter, groupNumbers, signed, standings, type Standing } from '@/lib/groups'
import { Scoreboard } from './Match'
import { cx, Reveal } from './ui'

export function StandingsTable({ rows, qualifiers }: { rows: Standing[]; qualifiers: number }) {
  return (
    <table className="w-full table-fixed text-sm">
      <thead><tr className="text-left text-xs text-muted">
        <th scope="col" className="w-10 py-2 font-semibold"><span className="sr-only">Posición</span></th><th scope="col" className="py-2 font-semibold">Pareja</th>
        <th scope="col" className="w-9 text-center font-semibold"><abbr title="Partidos jugados" className="no-underline">PJ</abbr></th>
        <th scope="col" className="w-9 text-center font-semibold"><abbr title="Partidos ganados" className="no-underline">PG</abbr></th>
        <th scope="col" className="w-11 text-center font-semibold">Sets</th><th scope="col" className="w-13 text-center font-semibold">Juegos</th>
      </tr></thead>
      <tbody>{rows.map((r, i) => { const q = i < qualifiers; return (
        <tr key={r.entry.key} className={cx('border-t border-line tabular-nums', q && 'bg-lime/[.06]')}>
          <td className="relative py-3 pl-3">{q && <span aria-hidden className="hatch-fine absolute inset-y-1.5 left-0 w-1.5 rounded-r-full bg-lime text-black/30" />}<span className={cx('num text-2xl', q ? 'text-lime' : 'text-muted')}>{i + 1}</span>{q && <span className="sr-only"> (se clasifica)</span>}</td>
          <td className={cx('py-3 pr-2 text-[13px] leading-snug', q && 'font-bold')}>{r.entry.pair[0]}<br />{r.entry.pair[1]}</td>
          <td className="text-center text-muted">{r.played}</td><td className="num text-center text-xl">{r.won}</td><td className="text-center text-muted">{signed(r.sets)}</td><td className="text-center text-muted">{signed(r.games)}</td>
        </tr>) })}</tbody>
    </table>
  )
}

export function GroupStage({ entries, matches, qualifiers }: { entries: GroupEntry[]; matches: Match[]; qualifiers: number }) {
  return <>
    <ul className="grid items-start gap-5 lg:grid-cols-2">
      {groupNumbers(entries).map((g, i) => {
        const own = matches.filter((m) => m.round === 0 && m.group === g)
        return (
          <Reveal as="li" key={g} delay={(i % 2) * 80} className="card overflow-hidden p-4 md:p-6">
            <div className="mb-4 flex items-center gap-4"><h3 className="text-5xl">Grupo <span className="text-lime">{groupLetter(g)}</span></h3><span aria-hidden className="hatch-fine h-3 flex-1 text-white/12" /></div>
            <StandingsTable rows={standings(entries.filter((e) => e.group === g), own)} qualifiers={qualifiers} />
            {[...new Set(own.map((m) => m.matchday))].sort((a, b) => a! - b!).map((d) => (
              <section key={d} className="mt-7"><h4 className="mb-3 text-sm font-bold text-muted">Jornada {d}</h4>
                <ul className="space-y-2.5">{own.filter((m) => m.matchday === d).map((m) => (
                  <li key={m.slot} className="overflow-hidden rounded-2xl border border-line bg-deep"><p className="flex items-center gap-1.5 px-4 pt-2.5 text-xs text-muted"><Clock className="size-3.5 text-lime" aria-hidden />{m.time ? hour(m.time) : 'Por confirmar'}</p><Scoreboard compact pair1={m.pair1} pair2={m.pair2} winner={m.winner} score={m.score} /></li>))}</ul></section>))}
          </Reveal>)
      })}
    </ul>
    <p className="mt-5 text-sm text-muted">{qualifiers > 0 && `Pasan a la fase final las ${qualifiers === 1 ? 'primeras de cada grupo' : `${qualifiers} primeras parejas de cada grupo`}. `}En caso de empate a victorias cuentan el enfrentamiento directo, la diferencia de sets y la de juegos.</p>
  </>
}
