import { useQuery } from '@tanstack/react-query'
import { ArrowLeftRight, Eye, Network, Pencil, Shuffle, Trash2, Trophy, Undo2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BracketTree } from '@/components/Bracket'
import { Button, Chips, cx, Empty, Field, Modal, Query } from '@/components/ui'
import { useFormGuard } from '@/lib/app'
import { CATEGORIES, catLabel, hour, roundName, type Category, type Match } from '@/lib/domain'
import { run, supabase } from '@/lib/supabase'
import { Head, must, useAction, useAdminTournaments, useRegistrations, useUi } from './kit'

interface Entry { id: string; registration_id: string | null; player1: string; player2: string }
interface Row { id: string; round: number; slot: number; entry1_id: string | null; entry2_id: string | null; is_bye: boolean; winner: 1 | 2 | null; match_time: string | null; score: string }
interface Full { id: string; category: Category; size: number; published: boolean; entries: Entry[]; matches: Row[] }
type Result = { ok: boolean; affected?: number }

const useAll = (t: string) => useQuery({ queryKey: ['staff', 'brackets', t], enabled: !!t,
  queryFn: () => run(supabase.from('brackets').select('id,category,size,published,entries:bracket_entries(id,registration_id,player1,player2),matches(id,round,slot,entry1_id,entry2_id,is_bye,winner,match_time,score)').eq('tournament_id', t)) as unknown as Promise<Full[]> })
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
        <p className="text-sm text-muted">Los nombres se cambian en todas las rondas de este cuadro.</p>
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
      <div className="mb-3 flex items-center justify-between gap-2 text-sm text-muted"><span>Partido {m.slot + 1}{!m.is_bye && <> · {m.match_time ? hour(m.match_time) : 'Sin hora'}</>}{m.score && <strong className="text-white"> · {m.score}</strong>}</span>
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
        const generate = async () => {
          if (b && !(await confirm({ title: 'Volver a generar el cuadro', danger: true, action: 'Generar de nuevo', text: 'Se hará un sorteo nuevo y se perderán los enfrentamientos, horas y resultados actuales. El cuadro nuevo quedará oculto hasta que lo publiques.' }))) return
          act(() => run(supabase.rpc('admin_generate_bracket', { p_tournament: tid, p_category: cat, p_replace: !!b })), 'Cuadro generado')
        }
        const current = b?.matches.find((m) => m.id === edit)
        const names = new Map(b?.entries.map((e) => [e.id, [e.player1, e.player2] as [string, string]]))
        const asPublic: Match[] = b?.matches.map((m) => ({ ...m, time: m.match_time, pair1: names.get(m.entry1_id ?? '') ?? null, pair2: names.get(m.entry2_id ?? '') ?? null })) ?? []
        const inDraw = new Set(b?.entries.map((e) => e.registration_id))
        const changed = b && (pairs.some((p) => !inDraw.has(p.id)) || b.entries.some((e) => !pairs.some((p) => p.id === e.registration_id)))
        return <>
          <section className="card mb-6 p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div><h2 className="text-xl">{catLabel(cat)}</h2><p className="mt-1 text-sm text-muted">{pairs.length} {pairs.length === 1 ? 'pareja inscrita' : 'parejas inscritas'}{b && ` · Cuadro de ${b.size} · ${b.published ? 'Publicado' : 'Oculto'}`}</p></div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {b && <Button disabled={busy} variant={b.published ? 'ghost' : 'primary'} onClick={() => act(() => must(supabase.from('brackets').update({ published: !b.published }).eq('id', b.id).select('id')), b.published ? 'Cuadro oculto' : 'Cuadro publicado')}>{b.published ? 'Ocultar cuadro' : 'Publicar cuadro'}</Button>}
              <Button variant={b ? 'ghost' : 'primary'} loading={busy} disabled={pairs.length < 2} onClick={generate}><Shuffle className="size-5" aria-hidden />{b ? 'Generar de nuevo' : 'Generar cuadro'}</Button>
              {b && <Button variant="ghost" onClick={() => setPreview(!preview)} aria-pressed={preview}><Eye className="size-5" aria-hidden />{preview ? 'Ver lista' : 'Vista previa'}</Button>}
              {b && <Button variant="danger" disabled={busy} onClick={async () => { if (await confirm({ title: 'Eliminar cuadro', danger: true, action: 'Eliminar cuadro', text: 'Se perderán los enfrentamientos y los resultados. Las inscripciones no cambian.' })) act(() => must(supabase.from('brackets').delete().eq('id', b.id).select('id')), 'Cuadro eliminado') }}><Trash2 className="size-5" aria-hidden />Eliminar</Button>}
            </div>
            {pairs.length < 2 && !b && <p className="mt-4 text-sm text-muted">Hacen falta al menos 2 parejas inscritas para generar el cuadro.</p>}
            {changed && <p className="mt-4 text-sm text-white">Las parejas inscritas han cambiado desde el sorteo. Puedes editar los nombres en el cuadro o generarlo de nuevo.</p>}
            {pairs.length > 0 && <details className="mt-4" open={!b}><summary className="min-h-11 cursor-pointer py-2.5 font-semibold">Parejas inscritas</summary><ol className="grid gap-x-6 md:grid-cols-2">{pairs.map((p, i) => <li key={p.id} className="flex gap-3 border-t border-line py-2.5 text-[15px]"><span className="w-6 text-muted">{i + 1}</span>{p.player1} y {p.player2}</li>)}</ol></details>}
          </section>
          {b && (preview ? <BracketTree size={b.size} matches={asPublic} /> : Array.from({ length: Math.log2(b.size) }, (_, i) => b.matches.filter((m) => m.round === i + 1).sort((x, y) => x.slot - y.slot)).map((ms, i) => (
            <section key={i} className="mb-8"><h3 className="mb-3 text-xl text-lime">{roundName(ms.length)}</h3><ul className="grid gap-3 md:grid-cols-2">{ms.map((m) => <MatchCard key={m.id} b={b} m={m} onEdit={() => setEdit(m.id)} />)}</ul></section>)))}
          <Modal open={!!current} onClose={() => setEdit(undefined)} title="Editar partido">{b && current && <MatchEditor key={current.id} b={b} m={current} onClose={() => setEdit(undefined)} />}</Modal>
        </>
      }}</Query>
    </>}</Query>
  </>
}
