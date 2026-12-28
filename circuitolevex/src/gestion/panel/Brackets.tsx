import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowLeftRight, ArrowUp, Eye, Network, Pencil, Shuffle, Trash2, Trophy, Undo2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BracketTree } from '@/components/Bracket'
import { GroupStage, StandingsTable } from '@/components/Groups'
import { Button, Chips, cx, Empty, Field, Modal, Query } from '@/components/ui'
import { useFormGuard } from '@/lib/app'
import { CATEGORIES, catLabel, hour, roundName, type Category, type Format, type GroupEntry, type Match } from '@/lib/domain'
import { groupLetter, groupNumbers, standings } from '@/lib/groups'
import { run, supabase } from '@/lib/supabase'
import { Head, IconBtn, must, useAction, useAdminTournaments, useRegistrations, useUi } from './kit'

interface Entry { id: string; registration_id: string | null; player1: string; player2: string; group_no: number | null; group_rank: number | null }
interface Row { id: string; round: number; slot: number; group_no: number | null; matchday: number | null; entry1_id: string | null; entry2_id: string | null; is_bye: boolean; winner: 1 | 2 | null; match_time: string | null; score: string }
interface Full { id: string; category: Category; size: number; published: boolean; final_published: boolean; format: Format; groups_count: number; qualifiers: number; entries: Entry[]; matches: Row[] }
type Result = { ok: boolean; affected?: number }

const useAll = (t: string) => useQuery({ queryKey: ['staff', 'brackets', t], enabled: !!t,
  queryFn: () => run(supabase.from('brackets').select('id,category,size,published,final_published,format,groups_count,qualifiers,entries:bracket_entries(id,registration_id,player1,player2,group_no,group_rank),matches(id,round,slot,group_no,matchday,entry1_id,entry2_id,is_bye,winner,match_time,score)').eq('tournament_id', t)) as unknown as Promise<Full[]> })
const pairName = (e?: Entry) => (e ? `${e.player1} y ${e.player2}` : 'BYE')

/** Pide confirmación solo si el cambio borraría resultados. */
function useGuarded() {
  const { act, busy } = useAction('brackets')
  const { confirm } = useUi()
  const go = async (call: (confirmed: boolean) => PromiseLike<{ data: unknown; error: { message: string } | null }>, ok: string) => {
    const first = await act(() => run(call(false)) as Promise<Result>, '')
    if (!first) return false
    if (!first.value.ok) {
      const n = first.value.affected ?? 0
      if (!(await confirm({ title: 'Se borrarán resultados', danger: true, action: 'Continuar', text: `Este cambio afecta a ${n === 1 ? '1 partido que ya tiene resultado' : `${n} partidos que ya tienen resultado`}. Habrá que volver a introducirlo.` }))) return false
      return !!(await act(() => run(call(true)), ok))
    }
    await act(async () => {}, ok)
    return true
  }
  return { act, busy, go }
}

function MatchEditor({ b, m, onClose }: { b: Full; m: Row; onClose: () => void }) {
  const { act, busy, go } = useGuarded()
  const entry = (id: string | null) => b.entries.find((e) => e.id === id)
  const e1 = entry(m.entry1_id), e2 = entry(m.entry2_id)
  const [f, setF] = useState({ time: m.match_time?.slice(0, 5) ?? '', score: m.score, a1: e1?.player1 ?? '', a2: e1?.player2 ?? '', b1: e2?.player1 ?? '', b2: e2?.player2 ?? '' })
  const [swap, setSwap] = useState({ side: '1', target: '' })
  useFormGuard(true)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const r = await act(async () => {
      await must(supabase.from('matches').update({ match_time: f.time || null, score: f.score.trim() }).eq('id', m.id).select('id'))
      for (const [x, p1, p2] of [[e1, f.a1, f.a2], [e2, f.b1, f.b2]] as const)
        if (x && (x.player1 !== p1 || x.player2 !== p2)) await must(supabase.from('bracket_entries').update({ player1: p1.trim(), player2: p2.trim() }).eq('id', x.id).select('id'))
    })
    if (r) onClose()
  }
  const spots = b.matches.filter((x) => x.round === 1 && x.id !== m.id).sort((x, y) => x.slot - y.slot)
    .flatMap((x) => ([1, 2] as const).map((s) => ({ id: `${x.id}:${s}`, label: `Partido ${x.slot + 1}: ${pairName(entry(s === 1 ? x.entry1_id : x.entry2_id))}` })))
  return (
    <div className="space-y-7">
      <form onSubmit={submit} className="space-y-5">
        {!m.is_bye && <div className="grid grid-cols-2 gap-4">
          <Field label="Hora"><input type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></Field>
          <Field label="Resultado"><input maxLength={60} placeholder="6-4 6-3" value={f.score} onChange={(e) => setF({ ...f, score: e.target.value })} /></Field>
        </div>}
        {e1 && <fieldset className="space-y-3"><legend className="mb-2 font-bold text-lime">Pareja 1</legend><Field label="Jugador 1"><input required maxLength={100} value={f.a1} onChange={(e) => setF({ ...f, a1: e.target.value })} /></Field><Field label="Jugador 2"><input required maxLength={100} value={f.a2} onChange={(e) => setF({ ...f, a2: e.target.value })} /></Field></fieldset>}
        {e2 && <fieldset className="space-y-3"><legend className="mb-2 font-bold text-lime">Pareja 2</legend><Field label="Jugador 1"><input required maxLength={100} value={f.b1} onChange={(e) => setF({ ...f, b1: e.target.value })} /></Field><Field label="Jugador 2"><input required maxLength={100} value={f.b2} onChange={(e) => setF({ ...f, b2: e.target.value })} /></Field></fieldset>}
        <p className="text-sm text-muted">Los nombres se cambian en todos los partidos de este cuadro.</p>
        <Button type="submit" loading={busy} className="w-full">Guardar partido</Button>
      </form>
      {m.round === 1 && spots.length > 0 && <form className="space-y-4 border-t border-line pt-6" onSubmit={async (e) => {
        e.preventDefault()
        const [id, s] = swap.target.split(':')
        if (id && (await go((c) => supabase.rpc('admin_swap_positions', { p_match_a: m.id, p_side_a: Number(swap.side), p_match_b: id, p_side_b: Number(s), p_confirm: c }), 'Enfrentamiento cambiado'))) onClose()
      }}>
        <h3 className="text-lg">Cambiar enfrentamiento</h3>
        <Field label="Mover"><select value={swap.side} onChange={(e) => setSwap({ ...swap, side: e.target.value })}><option value="1">{pairName(e1)}</option><option value="2">{pairName(e2)}</option></select></Field>
        <Field label="Intercambiar con"><select required value={swap.target} onChange={(e) => setSwap({ ...swap, target: e.target.value })}><option value="">Elige una posición</option>{spots.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></Field>
        <Button type="submit" variant="ghost" loading={busy} className="w-full"><ArrowLeftRight className="size-5" aria-hidden />Intercambiar</Button>
      </form>}
    </div>
  )
}

function MatchCard({ b, m, onEdit }: { b: Full; m: Row; onEdit: () => void }) {
  const { busy, go } = useGuarded()
  const entry = (id: string | null) => b.entries.find((e) => e.id === id)
  const ready = !!m.entry1_id && !!m.entry2_id
  const win = (w: 1 | 2 | null) => go((c) => supabase.rpc('admin_set_winner', { p_match: m.id, p_winner: w, p_confirm: c }), w ? 'Ganador guardado' : 'Ganador retirado')
  return (
    <li className="card p-4">
      <div className="mb-3 flex items-center justify-between gap-2 text-sm text-muted"><span>{m.round ? `Partido ${m.slot + 1}` : `Jornada ${m.matchday}`}{!m.is_bye && <> · {m.match_time ? hour(m.match_time) : 'Sin hora'}</>}{m.score && <strong className="text-white"> · {m.score}</strong>}</span>
        <button type="button" onClick={onEdit} className="flex min-h-11 items-center gap-2 rounded-full px-3 font-semibold text-white hover:text-lime"><Pencil className="size-4" aria-hidden />Editar</button></div>
      {([1, 2] as const).map((s) => {
        const e = entry(s === 1 ? m.entry1_id : m.entry2_id), won = m.winner === s
        return <div key={s} className={cx('mb-2 flex min-h-14 flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2', won ? 'border-lime bg-lime/10' : 'border-line')}>
          <span className={cx('min-w-0 flex-1 basis-40 text-[15px] font-semibold leading-snug', !e && 'text-muted', m.winner && !won && 'text-muted')}>{e ? <>{e.player1}<br />{e.player2}</> : m.is_bye ? 'BYE' : 'Por decidir'}</span>
          {won ? <span className="flex items-center gap-1.5 text-sm font-bold text-lime"><Trophy className="size-4" aria-hidden />{m.is_bye ? 'Pasa' : 'Ganador'}</span>
            : ready && !m.is_bye && <button type="button" className="chip !px-3 text-xs" disabled={busy} onClick={() => win(s)} aria-label={`Marcar ganador a ${pairName(e)}`}>Marcar ganador</button>}
        </div>
      })}
      {m.winner && !m.is_bye && <button type="button" disabled={busy} onClick={() => win(null)} className="flex min-h-11 items-center gap-2 text-sm font-semibold text-muted hover:text-white"><Undo2 className="size-4" aria-hidden />Quitar ganador</button>}
    </li>
  )
}

const FORMATS: Record<Format, string> = { eliminatoria: 'Eliminatoria directa', grupos_eliminatoria: 'Grupos y fase final', grupos: 'Solo grupos' }
interface Options { format: Format; groups: number; qualifiers: number }

function FormatForm({ n, b, busy, onSubmit }: { n: number; b?: Full; busy: boolean; onSubmit: (o: Options) => void }) {
  const [format, setFormat] = useState<Format>(b?.format ?? 'eliminatoria')
  const [groups, setGroups] = useState(String(b?.groups_count || Math.max(1, Math.round(n / 4))))
  const [qual, setQual] = useState(String(b?.qualifiers || 2))
  const g = Number(groups), q = Number(qual), small = Math.floor(n / g), big = Math.ceil(n / g), extra = n % g
  const games = (k: number) => (k * (k - 1)) / 2
  let error = '', info = ''
  if (format === 'eliminatoria') {
    const size = 2 ** Math.ceil(Math.log2(n)), byes = size - n
    info = `Cuadro de ${size}${byes ? `, con ${byes} ${byes === 1 ? 'pareja que pasa' : 'parejas que pasan'} directamente (BYE)` : ''}. ${n - 1} ${n === 2 ? 'partido' : 'partidos'}.`
  } else if (!Number.isInteger(g) || g < 1 || small < 2) error = `Con ${n} parejas puede haber entre 1 y ${Math.floor(n / 2)} grupos, de 2 parejas como mínimo.`
  else if (format === 'grupos_eliminatoria' && (!Number.isInteger(q) || q < 1 || q > small || q * g < 2)) error = `Pueden pasar entre ${g === 1 ? 2 : 1} y ${small} parejas por grupo.`
  else {
    const total = extra * games(big) + (g - extra) * games(small)
    info = `${g} ${g === 1 ? 'grupo' : 'grupos'} de ${extra ? `${small} o ${big}` : small} parejas, todos contra todos: ${total} partidos.${format === 'grupos_eliminatoria' ? ` Pasan ${q * g} parejas a la fase final.` : ''}`
  }
  return (
    <form className="mt-4 space-y-4 pb-4" onSubmit={(e) => { e.preventDefault(); if (!error) onSubmit({ format, groups: format === 'eliminatoria' ? 0 : g, qualifiers: format === 'grupos_eliminatoria' ? q : 0 }) }}>
      <div><p className="mb-2 text-sm font-semibold">Formato de esta categoría</p><Chips label="Formato" value={format} onChange={setFormat} options={(Object.keys(FORMATS) as Format[]).map((id) => ({ id, label: FORMATS[id] }))} /></div>
      {format !== 'eliminatoria' && <div className="grid max-w-md grid-cols-2 gap-4">
        <Field label="Número de grupos"><input type="number" inputMode="numeric" min={1} value={groups} onChange={(e) => setGroups(e.target.value)} /></Field>
        {format === 'grupos_eliminatoria' && <Field label="Pasan por grupo"><input type="number" inputMode="numeric" min={1} value={qual} onChange={(e) => setQual(e.target.value)} /></Field>}
      </div>}
      <p role="status" className={error ? 'text-sm font-semibold text-danger' : 'text-sm text-muted'}>{error || info}</p>
      <Button type="submit" variant={b ? 'ghost' : 'primary'} loading={busy} disabled={!!error}><Shuffle className="size-5" aria-hidden />{b ? 'Generar de nuevo' : 'Generar cuadro'}</Button>
    </form>
  )
}

function GroupsAdmin({ b, entries, matches, onEdit }: { b: Full; entries: GroupEntry[]; matches: Match[]; onEdit: (id: string) => void }) {
  const { act, busy, go } = useGuarded()
  const [swap, setSwap] = useState<{ a: string; b: string }>()
  const order = (g: number, ids: string[], ok: string) => act(() => run(supabase.rpc('admin_set_group_order', { p_bracket: b.id, p_group: g, p_entries: ids })), ok)
  const opts = (skip?: number) => groupNumbers(entries).filter((g) => g !== skip).map((g) => <optgroup key={g} label={`Grupo ${groupLetter(g)}`}>{entries.filter((e) => e.group === g).map((e) => <option key={e.key} value={e.key}>{e.pair.join(' y ')}</option>)}</optgroup>)
  return <section className="mb-8">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h3 className="text-xl text-lime">Fase de grupos</h3>{b.groups_count > 1 && <Button variant="ghost" onClick={() => setSwap({ a: '', b: '' })}><ArrowLeftRight className="size-5" aria-hidden />Cambiar de grupo</Button>}</div>
    <div className="space-y-4">{groupNumbers(entries).map((g) => {
      const mine = entries.filter((e) => e.group === g), rows = standings(mine, matches.filter((m) => m.group === g)), ids = rows.map((r) => r.entry.key), manual = mine.some((e) => e.rank)
      const own = b.matches.filter((m) => m.round === 0 && m.group_no === g).sort((x, y) => x.matchday! - y.matchday! || x.slot - y.slot)
      const left = own.filter((m) => !m.winner).length
      const move = (i: number, j: number) => { const n = [...ids]; [n[i], n[j]] = [n[j], n[i]]; order(g, n, 'Orden guardado') }
      return <details key={g} className="card p-4 md:p-5" open={b.groups_count <= 2}>
        <summary className="min-h-11 cursor-pointer py-2 text-lg font-extrabold">Grupo {groupLetter(g)} <span className="text-sm font-semibold text-muted">{left ? `Faltan ${left} de ${own.length} partidos` : 'Completo'}</span></summary>
        <StandingsTable rows={rows} qualifiers={b.qualifiers} />
        <details className="mt-3"><summary className="min-h-11 cursor-pointer py-2.5 text-sm font-semibold text-muted">Ajustar la clasificación a mano{manual && ' (activado)'}</summary>
          <ol className="divide-y divide-line">{rows.map((r, i) => <li key={r.entry.key} className="flex items-center gap-2 py-1"><span className="w-6 font-extrabold text-lime">{i + 1}</span><span className="min-w-0 flex-1 text-sm">{r.entry.pair.join(' y ')}</span>
            <IconBtn label={`Subir a ${r.entry.pair.join(' y ')}`} disabled={busy || !i} onClick={() => move(i, i - 1)}><ArrowUp className="size-5" /></IconBtn><IconBtn label={`Bajar a ${r.entry.pair.join(' y ')}`} disabled={busy || i === rows.length - 1} onClick={() => move(i, i + 1)}><ArrowDown className="size-5" /></IconBtn></li>)}</ol>
          {manual && <Button variant="ghost" className="mt-2" disabled={busy} onClick={() => order(g, [], 'Orden automático activado')}>Volver al orden automático</Button>}</details>
        <ul className="mt-4 grid gap-3 md:grid-cols-2">{own.map((m) => <MatchCard key={m.id} b={b} m={m} onEdit={() => onEdit(m.id)} />)}</ul>
      </details>
    })}</div>
    <Modal open={!!swap} onClose={() => setSwap(undefined)} title="Cambiar de grupo">{swap && <form className="space-y-5" onSubmit={async (e) => { e.preventDefault(); if (await go((c) => supabase.rpc('admin_swap_groups', { p_entry_a: swap.a, p_entry_b: swap.b, p_confirm: c }), 'Parejas intercambiadas')) setSwap(undefined) }}>
      <Field label="Pareja"><select required value={swap.a} onChange={(e) => setSwap({ a: e.target.value, b: '' })}><option value="">Elige una pareja</option>{opts()}</select></Field>
      <Field label="Intercambiar con" hint="Los partidos de ambas parejas quedarán sin resultado."><select required value={swap.b} onChange={(e) => setSwap({ ...swap, b: e.target.value })}><option value="">Elige una pareja de otro grupo</option>{opts(entries.find((x) => x.key === swap.a)?.group)}</select></Field>
      <Button type="submit" loading={busy} className="w-full">Intercambiar</Button></form>}</Modal>
  </section>
}

function FinalPhase({ b, entries, matches }: { b: Full; entries: GroupEntry[]; matches: Match[] }) {
  const { act, busy } = useGuarded()
  const { confirm } = useUi()
  const [picked, setPicked] = useState<string[]>()
  const tables = groupNumbers(entries).map((g) => ({ g, rows: standings(entries.filter((e) => e.group === g), matches.filter((m) => m.group === g)) }))
  const auto = tables.flatMap((t) => t.rows.slice(0, b.qualifiers).map((r) => r.entry.key))
  const chosen = new Set(picked ?? auto)
  // Cabezas de serie: primeras de cada grupo, después segundas, etc.
  const seeds = Array.from({ length: Math.max(...tables.map((t) => t.rows.length)) }, (_, i) => tables.flatMap((t) => t.rows[i]?.entry.key ?? [])).flat().filter((k) => chosen.has(k))
  const left = b.matches.filter((m) => m.round === 0 && !m.winner).length
  const generate = async () => {
    if ((b.size || left) && !(await confirm({ title: b.size ? 'Volver a generar la fase final' : 'Quedan partidos de grupos', danger: !!b.size, action: 'Generar fase final',
      text: <>{left > 0 && <p>Faltan {left} partidos de grupos sin ganador, así que la clasificación puede cambiar.</p>}{b.size > 0 && <p>Se perderán los enfrentamientos, horas y resultados de la fase final actual. Los grupos no cambian. Quedará oculta hasta que la publiques.</p>}</> }))) return
    if (await act(() => run(supabase.rpc('admin_generate_final', { p_bracket: b.id, p_entries: seeds, p_replace: b.size > 0 })), 'Fase final generada')) setPicked(undefined)
  }
  const list = <>
    <p className="text-sm text-muted">Están marcadas las {b.qualifiers} primeras de cada grupo. Puedes cambiar quién pasa.</p>
    <div className="grid gap-4 py-4 md:grid-cols-2">{tables.map((t) => <fieldset key={t.g}><legend className="font-bold">Grupo {groupLetter(t.g)}</legend>{t.rows.map((r, i) => (
      <label key={r.entry.key} className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]"><input type="checkbox" className="size-5 shrink-0 accent-lime" checked={chosen.has(r.entry.key)} onChange={(e) => setPicked(e.target.checked ? [...chosen, r.entry.key] : [...chosen].filter((k) => k !== r.entry.key))} />{i + 1}. {r.entry.pair.join(' y ')}</label>))}</fieldset>)}</div>
    <Button variant={b.size ? 'ghost' : 'primary'} loading={busy} disabled={seeds.length < 2} onClick={generate}><Shuffle className="size-5" aria-hidden />{b.size ? 'Generar de nuevo' : 'Generar fase final'} ({seeds.length} parejas)</Button>
  </>
  return <section className="card mb-6 p-5">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-xl text-lime">Fase final</h3><p className="text-sm text-muted">{!b.size ? 'Sin generar' : b.final_published ? (b.published ? 'Publicada' : 'Se verá cuando publiques el cuadro') : 'Oculta'}</p></div>
      {b.size > 0 && <Button variant={b.final_published ? 'ghost' : 'primary'} disabled={busy} onClick={() => act(() => must(supabase.from('brackets').update({ final_published: !b.final_published }).eq('id', b.id).select('id')), b.final_published ? 'Fase final oculta' : 'Fase final publicada')}>{b.final_published ? 'Ocultar fase final' : 'Publicar fase final'}</Button>}</div>
    {b.size ? <details><summary className="min-h-11 cursor-pointer py-2.5 font-semibold">Cambiar clasificadas o repetir la fase final</summary>{list}</details> : list}
  </section>
}

export function Brackets() {
  const [params, setParams] = useSearchParams()
  const tq = useAdminTournaments()
  const regs = useRegistrations().data ?? []
  const { confirm } = useUi()
  const { act, busy } = useAction('brackets')
  const [cat, setCat] = useState<Category>('masculino_bronce')
  const [edit, setEdit] = useState<string>()
  const [preview, setPreview] = useState(false)
  const tid = params.get('torneo') ?? tq.data?.[0]?.id ?? ''
  const q = useAll(tid)
  return <>
    <Head title="Cuadros" />
    <Query q={tq}>{(tournaments) => !tournaments.length ? <Empty icon={Network} title="No hay torneos" /> : <>
      <div className="mb-6 space-y-4">
        <Field label="Torneo"><select value={tid} onChange={(e) => { setEdit(undefined); setParams({ torneo: e.target.value }, { replace: true }) }}>{tournaments.map((t) => <option key={t.id} value={t.id}>{t.club}</option>)}</select></Field>
        <Chips label="Categoría" value={cat} onChange={(c) => { setCat(c); setEdit(undefined) }} options={CATEGORIES} />
      </div>
      <Query q={q}>{(list) => {
        const b = list.find((x) => x.category === cat)
        const pairs = regs.filter((r) => r.tournament_id === tid && r.category === cat && r.status === 'activa').sort((a, z) => a.created_at.localeCompare(z.created_at))
        const generate = async (o: Options) => {
          if (b && !(await confirm({ title: 'Volver a generar el cuadro', danger: true, action: 'Generar de nuevo', text: 'Se hará un sorteo nuevo y se perderán los enfrentamientos, horas y resultados actuales. El cuadro nuevo quedará oculto hasta que lo publiques.' }))) return
          act(() => run(supabase.rpc('admin_generate_bracket', { p_tournament: tid, p_category: cat, p_replace: !!b, p_format: o.format, p_groups: o.groups, p_qualifiers: o.qualifiers })), 'Cuadro generado')
        }
        const current = b?.matches.find((m) => m.id === edit)
        const names = new Map(b?.entries.map((e) => [e.id, [e.player1, e.player2] as [string, string]]))
        const asPublic: Match[] = b?.matches.map((m) => ({ ...m, group: m.group_no, key1: m.entry1_id, key2: m.entry2_id, time: m.match_time, pair1: names.get(m.entry1_id ?? '') ?? null, pair2: names.get(m.entry2_id ?? '') ?? null })) ?? []
        const groupEntries: GroupEntry[] = b?.entries.filter((e) => e.group_no).map((e) => ({ key: e.id, group: e.group_no!, rank: e.group_rank, pair: [e.player1, e.player2] })) ?? []
        const inDraw = new Set(b?.entries.map((e) => e.registration_id))
        const changed = b && (pairs.some((p) => !inDraw.has(p.id)) || b.entries.some((e) => !pairs.some((p) => p.id === e.registration_id)))
        return <>
          <section className="card mb-6 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div><h2 className="text-xl">{catLabel(cat)}</h2><p className="mt-1 text-sm text-muted">{pairs.length} {pairs.length === 1 ? 'pareja inscrita' : 'parejas inscritas'}{b && ` · ${b.format === 'eliminatoria' ? `Eliminatoria, cuadro de ${b.size}` : `${FORMATS[b.format]}, ${b.groups_count} ${b.groups_count === 1 ? 'grupo' : 'grupos'}`} · ${b.published ? 'Publicado' : 'Oculto'}`}</p></div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {b && <Button disabled={busy} variant={b.published ? 'ghost' : 'primary'} onClick={() => act(() => must(supabase.from('brackets').update({ published: !b.published }).eq('id', b.id).select('id')), b.published ? 'Cuadro oculto' : 'Cuadro publicado')}>{b.published ? 'Ocultar cuadro' : 'Publicar cuadro'}</Button>}
              {b && <Button variant="ghost" onClick={() => setPreview(!preview)} aria-pressed={preview}><Eye className="size-5" aria-hidden />{preview ? 'Ver lista' : 'Vista previa'}</Button>}
              {b && <Button variant="danger" disabled={busy} onClick={async () => { if (await confirm({ title: 'Eliminar cuadro', danger: true, action: 'Eliminar cuadro', text: 'Se perderán los enfrentamientos y los resultados. Las inscripciones no cambian.' })) act(() => must(supabase.from('brackets').delete().eq('id', b.id).select('id')), 'Cuadro eliminado') }}><Trash2 className="size-5" aria-hidden />Eliminar</Button>}
            </div>
            {pairs.length >= 2 && (b ? <details className="mt-4 rounded-2xl border border-line px-4"><summary className="min-h-11 cursor-pointer py-2.5 font-semibold">Cambiar formato o repetir el sorteo</summary><FormatForm key={b.id} n={pairs.length} b={b} busy={busy} onSubmit={generate} /></details>
              : <FormatForm key={tid + cat} n={pairs.length} busy={busy} onSubmit={generate} />)}
            {pairs.length < 2 && !b && <p className="mt-4 text-sm text-muted">Hacen falta al menos 2 parejas inscritas para generar el cuadro.</p>}
            {changed && <p className="mt-4 text-sm text-white">Las parejas inscritas han cambiado desde el sorteo. Puedes editar los nombres en el cuadro o generarlo de nuevo.</p>}
            {pairs.length > 0 && <details className="mt-4" open={!b}><summary className="min-h-11 cursor-pointer py-2.5 font-semibold">Parejas inscritas</summary><ol className="grid gap-x-6 md:grid-cols-2">{pairs.map((p, i) => <li key={p.id} className="flex gap-3 border-t border-line py-2.5 text-[15px]"><span className="w-6 text-muted">{i + 1}</span>{p.player1} y {p.player2}</li>)}</ol></details>}
          </section>
          {b && preview && <>
            {groupEntries.length > 0 && <GroupStage entries={groupEntries} matches={asPublic} qualifiers={b.qualifiers} />}
            {b.size > 0 && <div className="mt-6"><BracketTree size={b.size} matches={asPublic.filter((m) => m.round > 0)} /></div>}
          </>}
          {b && !preview && <>
            {groupEntries.length > 0 && <GroupsAdmin b={b} entries={groupEntries} matches={asPublic} onEdit={setEdit} />}
            {b.format === 'grupos_eliminatoria' && <FinalPhase b={b} entries={groupEntries} matches={asPublic} />}
            {b.size > 0 && Array.from({ length: Math.log2(b.size) }, (_, i) => b.matches.filter((m) => m.round === i + 1).sort((x, y) => x.slot - y.slot)).map((ms, i) => (
              <section key={i} className="mb-8"><h3 className="mb-3 text-xl text-lime">{roundName(ms.length)}</h3><ul className="grid gap-3 md:grid-cols-2">{ms.map((m) => <MatchCard key={m.id} b={b} m={m} onEdit={() => setEdit(m.id)} />)}</ul></section>))}
          </>}
          <Modal open={!!current} onClose={() => setEdit(undefined)} title="Editar partido">{b && current && <MatchEditor key={current.id} b={b} m={current} onClose={() => setEdit(undefined)} />}</Modal>
        </>
      }}</Query>
    </>}</Query>
  </>
}
