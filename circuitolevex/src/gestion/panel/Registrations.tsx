import { Ban, Download, Mail, MessageCircle, Pencil, Phone, Plus, Printer, RotateCcw, Search, SearchX } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { btn, Button, cx, Empty, Field, Modal, Query } from '@/components/ui'
import { useFormGuard } from '@/lib/app'
import { CATEGORIES, catLabel, dateText, dateTime, hour, money, norm, priceText, type Category } from '@/lib/domain'
import { supabase } from '@/lib/supabase'
import { downloadCsv, Head, must, useAction, useAdminTournaments, usePrint, useRegistrations, useUi, waLink, type AdminTournament, type Registration } from './kit'

const total = (r: Registration) => r.price_cents * (r.price_type === 'jugador' ? 2 : 1)
const PayTag = ({ r }: { r: Registration }) => r.status === 'cancelada'
  ? <span className="rounded-full border border-danger/60 px-3 py-1 text-xs font-bold text-danger">Cancelada</span>
  : <span className={cx('rounded-full px-3 py-1 text-xs font-bold', r.payment === 'pagada' ? 'bg-lime text-black' : 'border border-[#777] text-white')}>{r.payment === 'pagada' ? 'Pagada' : 'Pendiente'}</span>

function RegForm({ reg, tournaments, preset, onClose }: { reg?: Registration; tournaments: AdminTournament[]; preset?: string; onClose: (id?: string) => void }) {
  const { act, busy } = useAction('registrations')
  const [f, setF] = useState({ tournament_id: reg?.tournament_id ?? preset ?? '', category: (reg?.category ?? '') as Category | '', player1: reg?.player1 ?? '', player2: reg?.player2 ?? '', phone: reg?.phone ?? '', email: reg?.email ?? '' })
  useFormGuard(true)
  const t = tournaments.find((x) => x.id === f.tournament_id)
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const { tournament_id, ...fields } = f
    const r = await act(() => reg
      ? must(supabase.from('registrations').update(fields).eq('id', reg.id).select('id'))
      : must(supabase.from('registrations').insert({ ...f, price_cents: 0, price_type: 'pareja', source: 'manual', seen_at: new Date().toISOString() }).select('id')))
    if (r) onClose((r.value[0] as { id: string }).id)
  }
  return (
    <form onSubmit={submit} className="space-y-5">
      {!reg && <Field label="Torneo"><select required value={f.tournament_id} onChange={(e) => setF({ ...f, tournament_id: e.target.value, category: '' })}><option value="">Elige un torneo</option>{tournaments.map((x) => <option key={x.id} value={x.id}>{x.club}</option>)}</select></Field>}
      <Field label="Categoría"><select required value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as Category })}><option value="">Elige una categoría</option>{CATEGORIES.filter((c) => t?.categories.some((x) => x.category === c.id && x.capacity > 0) || c.id === reg?.category).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></Field>
      <Field label="Nombre y apellidos del jugador 1"><input required maxLength={100} value={f.player1} onChange={(e) => setF({ ...f, player1: e.target.value })} /></Field>
      <Field label="Nombre y apellidos del jugador 2"><input required maxLength={100} value={f.player2} onChange={(e) => setF({ ...f, player2: e.target.value })} /></Field>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Teléfono"><input required type="tel" maxLength={25} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
        <Field label="Email"><input required type="email" maxLength={160} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
      </div>
      <div className="grid gap-3 md:grid-cols-2"><Button variant="ghost" onClick={() => onClose(reg?.id)}>Volver</Button><Button type="submit" loading={busy}>Guardar</Button></div>
    </form>
  )
}

function sheetRows(r: Registration, t?: AdminTournament): [string, ReactNode][] {
  return [
    ['Torneo', t?.club ?? ''], ['Fecha del torneo', dateText(t?.event_date ?? null)], ['Categoría', catLabel(r.category)],
    ['Horario', hour(t?.categories.find((c) => c.category === r.category)?.start_time ?? null)],
    ['Jugador 1', r.player1], ['Jugador 2', r.player2], ['Teléfono', r.phone], ['Email', r.email],
    ['Precio', r.price_type === 'jugador' ? `${priceText(r)} (${money(total(r))} en total)` : priceText(r)],
    ['Enviada', dateTime(r.created_at)], ['Política de privacidad', r.privacy_accepted_at ? `Aceptada el ${dateTime(r.privacy_accepted_at)}` : 'No consta: añadida a mano'],
    ['Pago', r.payment === 'pagada' ? `Pagada${r.paid_at ? ` el ${dateTime(r.paid_at)}` : ''}` : 'Pendiente'],
    ...(r.status === 'cancelada' ? [['Estado', `Cancelada el ${dateTime(r.cancelled_at!)}`] as [string, ReactNode]] : []),
  ]
}

function Sheet({ r, t, onEdit, print }: { r: Registration; t?: AdminTournament; onEdit: () => void; print: (n: ReactNode) => void }) {
  const { confirm } = useUi()
  const { act, busy } = useAction('registrations')
  const [note, setNote] = useState(r.internal_note)
  useFormGuard(note !== r.internal_note)
  const update = (v: Partial<Registration>, ok?: string) => act(() => must(supabase.from('registrations').update(v).eq('id', r.id).select('id')), ok)
  useEffect(() => { if (!r.seen_at) must(supabase.from('registrations').update({ seen_at: new Date().toISOString() }).eq('id', r.id).select('id')).catch(() => {}) }, [r.id, r.seen_at])
  const rows = sheetRows(r, t)
  const cancel = async () => {
    if (await confirm({ title: 'Cancelar inscripción', danger: true, action: 'Cancelar inscripción', text: <><p>La plaza quedará libre y la hoja se conservará marcada como Cancelada.</p>{r.payment === 'pagada' && <p>Esta pareja ya ha pagado: su importe dejará de contar como ingreso. Si no se lo devuelves, añádelo a mano en Finanzas.</p>}</> }))
      update({ status: 'cancelada' }, 'Inscripción cancelada')
  }
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-2">
        <a className={btn('ghost', '!gap-1.5 !px-1 !text-[13px]')} href={`tel:${r.phone.replace(/[^\d+]/g, '')}`}><Phone className="size-4 shrink-0 text-lime" aria-hidden />Llamar</a>
        <a className={btn('ghost', '!gap-1.5 !px-1 !text-[13px]')} href={waLink(r.phone)} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4 shrink-0 text-lime" aria-hidden />WhatsApp</a>
        <a className={btn('ghost', '!gap-1.5 !px-1 !text-[13px]')} href={`mailto:${r.email}`}><Mail className="size-4 shrink-0 text-lime" aria-hidden />Email</a>
      </div>
      <dl className="divide-y divide-line rounded-card border border-line bg-black/30 px-5">{rows.map(([k, v]) => <div key={k} className="grid gap-0.5 py-3 md:grid-cols-[190px_1fr]"><dt className="text-sm text-muted">{k}</dt><dd className="min-w-0 break-words font-semibold">{v}</dd></div>)}</dl>
      {r.status === 'activa' && <div role="group" aria-label="Estado del pago" className="grid grid-cols-2 gap-2">
        {(['pendiente', 'pagada'] as const).map((p) => <button key={p} type="button" className="chip" aria-pressed={r.payment === p} disabled={busy} onClick={() => r.payment !== p && update({ payment: p })}>{p === 'pagada' ? 'Pagada' : 'Pendiente de pago'}</button>)}
      </div>}
      <div><Field label="Nota interna" hint="Solo se ve en este panel."><textarea rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        {note !== r.internal_note && <Button className="mt-3" loading={busy} onClick={() => update({ internal_note: note })}>Guardar nota</Button>}</div>
      <div className="flex flex-wrap gap-2 border-t border-line pt-5">
        <Button variant="ghost" onClick={onEdit}><Pencil className="size-5" aria-hidden />Editar datos</Button>
        <Button variant="ghost" onClick={() => print(<><h1>Hoja de inscripción</h1><table><tbody>{rows.map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}{r.internal_note && <tr><th>Nota interna</th><td>{r.internal_note}</td></tr>}</tbody></table></>)}><Printer className="size-5" aria-hidden />Imprimir</Button>
        {r.status === 'activa' ? <Button variant="danger" disabled={busy} onClick={cancel}><Ban className="size-5" aria-hidden />Cancelar inscripción</Button>
          : <Button variant="ghost" disabled={busy} onClick={() => update({ status: 'activa' }, 'Inscripción recuperada')}><RotateCcw className="size-5" aria-hidden />Recuperar</Button>}
      </div>
    </div>
  )
}

export function Registrations() {
  const [params, setParams] = useSearchParams()
  const regs = useRegistrations()
  const tq = useAdminTournaments()
  const { print, printable } = usePrint()
  const [text, setText] = useState('')
  const [cat, setCat] = useState('')
  const [pay, setPay] = useState('')
  const [form, setForm] = useState<'new' | 'edit'>()
  const tid = params.get('torneo') ?? '', openId = params.get('hoja')
  const patch = (k: string, v?: string) => setParams((p) => { const n = new URLSearchParams(p); if (v) n.set(k, v); else n.delete(k); return n }, { replace: true })
  return <Query q={tq}>{(tournaments) => <Query q={regs}>{(all) => {
    const club = (id: string) => tournaments.find((t) => t.id === id)?.club ?? ''
    const digits = text.replace(/\D/g, '')
    const list = all.filter((r) => (!tid || r.tournament_id === tid) && (!cat || r.category === cat)
      && (!pay || (pay === 'cancelada' ? r.status === 'cancelada' : r.status === 'activa' && r.payment === pay))
      && (!text.trim() || norm(`${r.player1} ${r.player2}`).includes(norm(text.trim())) || (digits.length >= 3 && r.phone.replace(/\D/g, '').includes(digits))))
    const current = all.find((r) => r.id === openId)
    const t = tournaments.find((x) => x.id === tid)
    const name = `inscripciones${t ? '-' + norm(t.club).replace(/[^a-z0-9]+/g, '-') : ''}`
    const csv = () => downloadCsv(name, ['Torneo', 'Categoría', 'Jugador 1', 'Jugador 2', 'Teléfono', 'Email', 'Precio', 'Tipo de precio', 'Total', 'Pago', 'Estado', 'Enviada', 'Privacidad aceptada', 'Nota interna'],
      list.map((r) => [club(r.tournament_id), catLabel(r.category), r.player1, r.player2, r.phone, r.email, r.price_cents / 100, `Por ${r.price_type}`, total(r) / 100, r.payment === 'pagada' ? 'Pagada' : 'Pendiente', r.status === 'activa' ? 'Activa' : 'Cancelada', dateTime(r.created_at), r.privacy_accepted_at ? dateTime(r.privacy_accepted_at) : '', r.internal_note]))
    const printList = () => print(<><h1>Inscripciones{t ? `: ${t.club}` : ''}</h1><p>{list.length} inscripciones</p><table><thead><tr><th>Torneo y categoría</th><th>Pareja</th><th>Contacto</th><th>Pago</th><th>Enviada</th></tr></thead><tbody>{list.map((r) => <tr key={r.id}><td>{club(r.tournament_id)}<br />{catLabel(r.category)}</td><td>{r.player1}<br />{r.player2}</td><td>{r.phone}<br />{r.email}</td><td>{r.status === 'cancelada' ? 'Cancelada' : r.payment === 'pagada' ? 'Pagada' : 'Pendiente'}</td><td>{dateTime(r.created_at)}</td></tr>)}</tbody></table></>)
    return <>
      <Head title="Inscripciones">
        <Button variant="ghost" onClick={csv} disabled={!list.length}><Download className="size-5" aria-hidden />CSV</Button>
        <Button variant="ghost" onClick={printList} disabled={!list.length}><Printer className="size-5" aria-hidden />Imprimir</Button>
        <Button onClick={() => setForm('new')}><Plus className="size-5" aria-hidden />Añadir</Button>
      </Head>
      <div className="mb-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="relative"><Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden /><input type="search" className="input !pl-12" aria-label="Buscar por nombre o teléfono" placeholder="Nombre o teléfono" value={text} onChange={(e) => setText(e.target.value)} /></div>
        <select className="input" aria-label="Torneo" value={tid} onChange={(e) => patch('torneo', e.target.value)}><option value="">Todos los torneos</option>{tournaments.map((x) => <option key={x.id} value={x.id}>{x.club}</option>)}</select>
        <select className="input" aria-label="Categoría" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Todas las categorías</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
        <select className="input" aria-label="Pago" value={pay} onChange={(e) => setPay(e.target.value)}><option value="">Cualquier estado</option><option value="pendiente">Pendientes de pago</option><option value="pagada">Pagadas</option><option value="cancelada">Canceladas</option></select>
      </div>
      {t && <ul className="mb-6 grid grid-cols-2 gap-2 md:grid-cols-4">{CATEGORIES.map((c) => { const cap = t.categories.find((x) => x.category === c.id)?.capacity ?? 0; const n = all.filter((r) => r.tournament_id === t.id && r.category === c.id && r.status === 'activa').length; if (!cap && !n) return null
        return <li key={c.id}><button type="button" onClick={() => setCat(cat === c.id ? '' : c.id)} aria-pressed={cat === c.id} className="card w-full p-3 text-left aria-pressed:border-lime"><span className="block text-xs text-muted">{c.label}</span><span className={cx('font-extrabold', n > cap ? 'text-danger' : n === cap && 'text-lime')}>{n} de {cap} parejas</span></button></li> })}</ul>}
      <p className="mb-3 text-sm text-muted" role="status">{list.length} {list.length === 1 ? 'inscripción' : 'inscripciones'}</p>
      {list.length ? <ul className="card divide-y divide-line overflow-hidden">{list.map((r) => (
        <li key={r.id}><button type="button" onClick={() => patch('hoja', r.id)} className={cx('grid w-full gap-2 p-4 text-left transition-colors hover:bg-white/5 md:grid-cols-[1.3fr_1.2fr_150px_auto] md:items-center md:gap-4', r.status === 'cancelada' && 'opacity-65')}>
          <span className="min-w-0 font-bold leading-snug">{!r.seen_at && <span className="mr-2 inline-block rounded-full bg-lime px-2.5 py-0.5 align-middle text-xs font-extrabold text-black">Nueva</span>}{r.player1} y {r.player2}</span>
          <span className="min-w-0 text-sm text-muted">{club(r.tournament_id)}<br />{catLabel(r.category)}</span>
          <span className="text-sm text-muted">{dateTime(r.created_at)}</span><span><PayTag r={r} /></span>
        </button></li>))}</ul> : <Empty icon={SearchX} title={all.length ? 'Sin resultados' : 'Todavía no hay inscripciones'}>{all.length ? 'Prueba con otros filtros.' : 'Aparecerán aquí en cuanto una pareja envíe el formulario.'}</Empty>}

      <Modal open={!!current && form !== 'edit'} onClose={() => patch('hoja')} title="Hoja de inscripción">{current && <Sheet key={current.id} r={current} t={tournaments.find((x) => x.id === current.tournament_id)} onEdit={() => setForm('edit')} print={print} />}</Modal>
      <Modal open={form === 'new' || (form === 'edit' && !!current)} onClose={() => setForm(undefined)} title={form === 'new' ? 'Añadir inscripción' : 'Editar inscripción'}>
        <RegForm key={form} reg={form === 'edit' ? current : undefined} tournaments={tournaments} preset={tid} onClose={() => setForm(undefined)} />
      </Modal>
      {printable}
    </>
  }}</Query>}</Query>
}
