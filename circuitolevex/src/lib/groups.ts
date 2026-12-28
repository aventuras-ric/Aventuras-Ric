import type { GroupEntry, Match } from './domain'

export interface Standing { entry: GroupEntry; played: number; won: number; sets: number; games: number }

/** Clasificación de un grupo: orden manual si lo hay; si no, victorias, enfrentamiento directo, sets y juegos. */
export function standings(entries: GroupEntry[], matches: Match[]): Standing[] {
  const rows = new Map(entries.map((entry) => [entry.key, { entry, played: 0, won: 0, sets: 0, games: 0 }]))
  const beat = new Set<string>()
  for (const m of matches) {
    const a = rows.get(m.key1 ?? ''), b = rows.get(m.key2 ?? '')
    if (!a || !b || !m.winner) continue
    a.played++; b.played++
    const [w, l] = m.winner === 1 ? [a, b] : [b, a]
    w.won++
    beat.add(w.entry.key + l.entry.key)
    for (const [, x, y] of m.score.matchAll(/(\d+)\s*[-/]\s*(\d+)/g)) {
      const d = Number(x) - Number(y)
      a.sets += Math.sign(d); b.sets -= Math.sign(d)
      a.games += d; b.games -= d
    }
  }
  const list = [...rows.values()]
  const tied = (n: number) => list.filter((r) => r.won === n).length
  return list.sort((x, y) =>
    (x.entry.rank ?? 1e6) - (y.entry.rank ?? 1e6) || y.won - x.won
    || (tied(x.won) === 2 ? Number(beat.has(y.entry.key + x.entry.key)) - Number(beat.has(x.entry.key + y.entry.key)) : 0)
    || y.sets - x.sets || y.games - x.games || x.entry.pair[0].localeCompare(y.entry.pair[0], 'es'))
}

export const groupNumbers = (entries: GroupEntry[]) => [...new Set(entries.map((e) => e.group))].sort((a, b) => a - b)
export const groupLetter = (n: number) => (n <= 26 ? String.fromCharCode(64 + n) : String(n))
export const signed = (n: number) => (n > 0 ? `+${n}` : String(n))
