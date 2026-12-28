import { Download, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button, cx, Empty, Field, Modal, Query } from '@/components/ui'
import { useFormGuard } from '@/lib/app'
import { catLabel, dateText, money } from '@/lib/domain'
import { supabase } from '@/lib/supabase'
import { downloadCsv, eurosInput, Head, IconBtn, must, parseEuros, Stat, useAction, useAdminTournaments, useMovements, useRegistrations, useSummary, useUi, type AdminTournament, type Movement } from './kit'

const KINDS = { gasto: ['Pistas', 'Premios', 'Material', 'Otros'], ingreso: ['Patrocinios', 'Otros'] }
const localDay = (iso: string) => new Date(iso).toLocaleDateString('sv-SE')

function MovementForm({ mv, preset, tournaments, onClose }: { mv?: Movement; preset: string; tournaments: AdminTournament[]; onClose: () => void }) {
  const { act, busy } = useAction('finance')
  const [f, setF] = useState({ type: mv?.type ?? ('gasto' as Movement['type']), category: mv?.category ?? 'Pistas', concept: mv?.concept ?? '', amount: mv ? eurosInput(mv.amount_cents) : '', date: mv?.movement_date ?? localDay(new Date().toISOString()), tournament: mv ? (mv.tournament_id ?? '') : preset })
  const [error, setError] = useState('')
  useFormGuard(true)
  const kinds = [...new Set([...KINDS[f.type], ...(mv && mv.type === f.type ? [mv.category] : [])])]
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const amount_cents = parseEuros(f.amount)
    if (!amount_cents) return setError('Escribe un importe mayor que 0.')
    const v = { type: f.type, category: f.category, concept: f.concept.trim(), amount_cents, movement_date: f.date, tournament_id: f.tournament || null }
    if (await act(() => mv ? must(supabase.from('finance_movements').update(v).eq('id', mv.id).select('id')) : must(supabase.from('finance_movements').insert(v).select('id')))) onClose()
  }
  return <form onSubmit={submit} className="space-y-5">
    <div role="group" aria-label="Tipo" className="grid grid-cols-2 gap-2">{(['gasto', 'ingreso'] as const).map((t) => <button key={t} type="button" className="chip" aria-pressed={f.type === t} onClick={() => setF({ ...f, type: t, category: KINDS[t][0] })}>{t === 'gasto' ? 'Gasto' : 'Ingreso'}</button>)}</div>
    <Field label="Concepto"><input required maxLength={200} value={f.concept} onChange={(e) => setF({ ...f, concept: e.target.value })} /></Field>
    <div className="grid grid-cols-2 gap-4">
      <Field label="Importe (€)" error={error}><input required inputMode="decimal" value={f.amount} onChange={(e) => { setError(''); setF({ ...f, amount: e.target.value }) }} /></Field>
      <Field label="Fecha"><input required type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
    </div>
    <Field label="Categoría"><select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>{kinds.map((k) => <option key={k}>{k}</option>)}</select></Field>
    <Field label="Torneo"><select value={f.tournament} onChange={(e) => setF({ ...f, tournament: e.target.value })}><option value="">General del circuito</option>{tournaments.map((t) => <option key={t.id} value={t.id}>{t.club}</option>)}</select></Field>
    <Button type="submit" loading={busy} className="w-full">Guardar</Button>
  </form>
}

export function Finance() {
  const tq = useAdminTournaments(), sq = useSummary(), mq = useMovements(), rq = useRegistrations()
  const { confirm } = useUi()
  const { act, busy } = useAction('finance')
  const [view, setView] = useState('')
  const [form, setForm] = useState<Movement | 'new'>()
  return <>
    <Head title="Finanzas"><Button onClick={() => setForm('new')}><Plus className="size-5" aria-hidden />Añadir movimiento</Button></Head>
    <Query q={tq}>{(ts) => <Query q={sq}>{(summary) => <Query q={mq}>{(moves) => <Query q={rq}>{(regs) => {
      const club = (id: string | null) => ts.find((t) => t.id === id)?.club ?? 'General del circuito'
      const rows = summary.filter((r) => !view || (view === 'general' ? !r.tournament_id : r.tournament_id === view))
      const sum = (k: 'registration_income' | 'pending_income' | 'manual_income' | 'expenses' | 'paid_pairs' | 'pending_pairs') => rows.reduce((n, r) => n + Number(r[k]), 0)
      const income = sum('registration_income') + sum('manual_income'), expenses = sum('expenses')
      const inView = (id: string | null) => !view || (view === 'general' ? !id : id === view)
      const history = [
        ...moves.filter((m) => inView(m.tournament_id)).map((m) => ({ id: m.id, date: m.movement_date, concept: m.concept, category: m.category, tid: m.tournament_id, cents: m.type === 'gasto' ? -m.amount_cents : m.amount_cents, mv: m })),
        ...regs.filter((r) => r.status === 'activa' && r.payment === 'pagada' && inView(r.tournament_id)).map((r) => ({ id: r.id, date: localDay(r.paid_at ?? r.created_at), concept: `${r.player1} y ${r.player2} (${catLabel(r.category)})`, category: 'Inscripciones', tid: r.tournament_id as string | null, cents: r.price_cents * (r.price_type === 'jugador' ? 2 : 1), mv: undefined as Movement | undefined })),
      ].sort((a, b) => b.date.localeCompare(a.date))
      const csv = () => downloadCsv('finanzas', ['Fecha', 'Concepto', 'Categoría', 'Tipo', 'Torneo', 'Importe'], history.map((h) => [h.date.split('-').reverse().join('/'), h.concept, h.category, h.cents < 0 ? 'Gasto' : 'Ingreso', club(h.tid), h.cents / 100]))
      return <>
        <Field label="Ver" className="mb-5 max-w-lg"><select value={view} onChange={(e) => setView(e.target.value)}><option value="">Resumen global</option><option value="general">General del circuito (sin torneo)</option>{ts.map((t) => <option key={t.id} value={t.id}>{t.club}</option>)}</select></Field>
        <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
          <Stat label="Total de ingresos" value={money(income)} /><Stat label="Total de gastos" value={money(expenses)} />
          <Stat label="Beneficio final" value={money(income - expenses)} tone={income - expenses < 0 ? 'text-danger' : 'text-lime'} /><Stat label="Pendiente de cobro" value={money(sum('pending_income'))} />
        </div>
        <p className="mt-3 text-sm text-muted">Parejas pagadas: {sum('paid_pairs')} ({money(sum('registration_income'))}). Otros ingresos: {money(sum('manual_income'))}. Parejas pendientes de pago: {sum('pending_pairs')}.</p>
        {!view && <div className="card mt-6 overflow-hidden"><h2 className="p-5 pb-3 text-xl">Por torneo</h2><ul className="divide-y divide-line">{summary.map((r) => { const inc = Number(r.registration_income) + Number(r.manual_income); return (
          <li key={r.tournament_id ?? 'g'}><button type="button" onClick={() => setView(r.tournament_id ?? 'general')} className="grid w-full gap-1 px-5 py-3 text-left hover:bg-white/5 md:grid-cols-[1fr_auto] md:items-center"><span className="font-semibold">{club(r.tournament_id)}</span>
            <span className="text-sm text-muted">Ingresos {money(inc)} · Gastos {money(Number(r.expenses))} · <strong className={inc - Number(r.expenses) < 0 ? 'text-danger' : 'text-white'}>{money(inc - Number(r.expenses))}</strong></span></button></li>) })}</ul></div>}
        <div className="mb-3 mt-8 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl">Historial de movimientos</h2><Button variant="ghost" disabled={!history.length} onClick={csv}><Download className="size-5" aria-hidden />Exportar CSV</Button></div>
        {history.length ? <ul className="card divide-y divide-line">{history.map((h) => (
          <li key={h.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3"><span className="w-28 text-sm text-muted">{dateText(h.date, false)}</span>
            <span className="min-w-0 flex-1 basis-48"><span className="block font-semibold leading-snug">{h.concept}</span><span className="text-sm text-muted">{h.category} · {club(h.tid)}</span></span>
            <span className={cx('font-extrabold tabular-nums', h.cents < 0 ? 'text-danger' : 'text-lime')}>{h.cents > 0 && '+'}{money(h.cents)}</span>
            <span className="flex w-[88px] justify-end">{h.mv && <><IconBtn label={`Editar ${h.concept}`} onClick={() => setForm(h.mv)}><Pencil className="size-5" /></IconBtn><IconBtn label={`Eliminar ${h.concept}`} danger disabled={busy} onClick={async () => { if (await confirm({ title: 'Eliminar movimiento', text: `${h.concept}: ${money(Math.abs(h.cents))}`, action: 'Eliminar', danger: true })) act(() => must(supabase.from('finance_movements').delete().eq('id', h.id).select('id')), 'Movimiento eliminado') }}><Trash2 className="size-5" /></IconBtn></>}</span>
          </li>))}</ul> : <Empty icon={Wallet} title="Sin movimientos">Las inscripciones pagadas aparecen aquí automáticamente.</Empty>}
        <Modal open={!!form} onClose={() => setForm(undefined)} title={form === 'new' ? 'Añadir movimiento' : 'Editar movimiento'}><MovementForm mv={form === 'new' ? undefined : form} preset={view === 'general' ? '' : view} tournaments={ts} onClose={() => setForm(undefined)} /></Modal>
      </>
    }}</Query>}</Query>}</Query>}</Query>
  </>
}
