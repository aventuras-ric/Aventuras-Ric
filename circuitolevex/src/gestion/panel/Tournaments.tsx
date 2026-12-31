import { ClipboardList, Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Empty, Field, Modal, Query } from '@/components/ui'
import { useFormGuard } from '@/lib/app'
import { useClubPhoto } from '@/lib/content'
import { CATEGORIES, dateText, priceText, STATUS, type Category, type PriceType, type Status } from '@/lib/domain'
import { run, supabase } from '@/lib/supabase'
import { eurosInput, Head, IconBtn, ImageInput, must, parseEuros, useAction, useAdminTournaments, useMovements, useRegistrations, useSettings, useUi, type AdminTournament } from './kit'

type Draft = Omit<AdminTournament, 'categories' | 'sort_order' | 'price_cents'> & { price: string; categories: Record<Category, { capacity: string; start_time: string }> }

function Editor({ initial, onClose }: { initial: Draft; onClose: () => void }) {
  const { confirm } = useUi()
  const { act, busy } = useAction('tournaments')
  const photo = useClubPhoto()
  const regs = useRegistrations().data ?? []
  const [d, setD] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const dirty = JSON.stringify(d) !== JSON.stringify(initial)
  useFormGuard(dirty)
  const set = (p: Partial<Draft>) => setD({ ...d, ...p })
  const close = async () => { if (!dirty || (await confirm({ title: 'Salir sin guardar', text: 'Perderás los cambios que no has guardado.', action: 'Salir sin guardar', danger: true }))) onClose() }
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    const price = parseEuros(d.price)
    if (!d.club.trim()) er.club = 'Escribe el nombre del club.'
    if (price === null) er.price = 'Escribe un importe válido.'
    for (const c of CATEGORIES) if (!/^\d{1,5}$/.test(d.categories[c.id].capacity.trim())) er[c.id] = 'Número no válido.'
    setErrors(er)
    if (Object.keys(er).length) return
    const over = CATEGORIES.map((c) => ({ c, cap: Number(d.categories[c.id].capacity), n: regs.filter((r) => r.tournament_id === d.id && r.category === c.id && r.status === 'activa').length })).filter((x) => x.n > x.cap)
    if (over.length && !(await confirm({
      title: 'Hay más parejas inscritas que plazas', action: 'Guardar igualmente',
      text: <><ul className="list-disc pl-5">{over.map((x) => <li key={x.c.id}>{x.c.label}: {x.n} inscritas para {x.cap} plazas</li>)}</ul><p>No se eliminará ninguna inscripción, pero no se admitirán más en estas categorías.</p></>,
    }))) return
    const { price: _p, categories, ...rest } = d
    if (await act(() => run(supabase.rpc('admin_save_tournament', { p: { ...rest, price_cents: price, categories: CATEGORIES.map((c) => ({ category: c.id, capacity: Number(categories[c.id].capacity), start_time: categories[c.id].start_time })) } })))) onClose()
  }
  return (
    <Modal open wide onClose={close} title={initial.id ? 'Editar torneo' : 'Nuevo torneo'}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <ImageInput label="Foto del club" value={d.photo_url} fallback={photo({ photo_url: null })} onChange={(photo_url) => set({ photo_url })} />
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Club" error={errors.club}><input value={d.club} maxLength={120} onChange={(e) => set({ club: e.target.value })} /></Field>
          <Field label="Provincia"><input value={d.province} maxLength={80} onChange={(e) => set({ province: e.target.value })} /></Field>
          <Field label="Dirección" className="md:col-span-2" hint="Se usa en el botón Cómo llegar."><input value={d.address} maxLength={250} onChange={(e) => set({ address: e.target.value })} /></Field>
          <Field label="Fecha" hint="Si la dejas vacía, se muestra Fecha por confirmar. Pasada la fecha, el torneo aparece como Finalizado."><input type="date" value={d.event_date ?? ''} onChange={(e) => set({ event_date: e.target.value || null })} /></Field>
          <Field label="Estado"><select value={d.status} onChange={(e) => set({ status: e.target.value as Status })}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Precio (€)" error={errors.price} hint="Las inscripciones ya recibidas conservan su precio."><input inputMode="decimal" value={d.price} onChange={(e) => set({ price: e.target.value })} /></Field>
          <Field label="El precio es"><select value={d.price_type} onChange={(e) => set({ price_type: e.target.value as PriceType })}><option value="pareja">Por pareja</option><option value="jugador">Por jugador</option></select></Field>
        </div>
        <Field label="Premios (opcional)" hint="Si lo dejas vacío, no se muestra nada en la web."><textarea rows={3} maxLength={1000} value={d.prizes} onChange={(e) => set({ prizes: e.target.value })} /></Field>
        <fieldset>
          <legend className="text-lg font-extrabold">Plazas y horarios</legend>
          <p className="mb-3 mt-1 text-sm text-muted">Con 0 plazas, la categoría no aparece en el torneo.</p>
          <div className="space-y-3">{CATEGORIES.map((c) => {
            const v = d.categories[c.id]
            const put = (p: Partial<typeof v>) => set({ categories: { ...d.categories, [c.id]: { ...v, ...p } } })
            return <div key={c.id} className="grid grid-cols-2 items-center gap-3 border-t border-line pt-3 md:grid-cols-[1fr_130px_150px]">
              <p className="col-span-2 font-semibold md:col-span-1">{c.label}</p>
              <label className="text-sm text-muted">Parejas<input className="input mt-1" inputMode="numeric" aria-label={`Plazas de ${c.label}`} aria-invalid={errors[c.id] ? true : undefined} value={v.capacity} onChange={(e) => put({ capacity: e.target.value })} /></label>
              <label className="text-sm text-muted">Hora<input className="input mt-1" type="time" aria-label={`Hora de ${c.label}`} value={v.start_time} onChange={(e) => put({ start_time: e.target.value })} /></label>
            </div>})}</div>
        </fieldset>
        {Object.keys(errors).length > 0 && <p role="alert" className="font-semibold text-danger">Revisa los campos marcados.</p>}
        <Button type="submit" loading={busy} className="w-full">Guardar torneo</Button>
      </form>
    </Modal>
  )
}

export function TournamentsAdmin() {
  const q = useAdminTournaments()
  const settings = useSettings().data
  const regs = useRegistrations().data ?? []
  const movements = useMovements().data ?? []
  const photo = useClubPhoto()
  const navigate = useNavigate()
  const { confirm } = useUi()
  const { act, busy } = useAction('tournaments')
  const [edit, setEdit] = useState<Draft>()
  const cats = (f: (c: (typeof CATEGORIES)[number]) => { capacity: string; start_time: string }) => Object.fromEntries(CATEGORIES.map((c) => [c.id, f(c)])) as Draft['categories']
  const open = (t?: AdminTournament) => {
    if (!t) return settings && setEdit({ id: '', club: '', address: '', province: '', photo_url: null, event_date: null, prizes: '', status: 'proximamente', price: eurosInput(settings.default_price_cents), price_type: settings.default_price_type, categories: cats((c) => ({ capacity: String(settings.default_capacity), start_time: c.time })) })
    const { price_cents, categories, sort_order: _s, ...rest } = t
    setEdit({ ...rest, price: eurosInput(price_cents), categories: cats((c) => { const x = categories.find((y) => y.category === c.id); return { capacity: String(x?.capacity ?? 0), start_time: x?.start_time?.slice(0, 5) ?? '' } }) })
  }
  const remove = async (t: AdminTournament) => {
    const n = regs.filter((r) => r.tournament_id === t.id).length, m = movements.filter((r) => r.tournament_id === t.id).length
    if (await confirm({ title: `Eliminar ${t.club}`, danger: true, action: 'Eliminar definitivamente', text: <p>Se borrarán también sus cuadros, <strong className="text-white">{n} inscripciones</strong> y <strong className="text-white">{m} movimientos</strong> de finanzas. No se puede deshacer.</p> }))
      act(() => must(supabase.from('tournaments').delete().eq('id', t.id).select('id')), 'Torneo eliminado')
  }
  return <>
    <Head title="Torneos"><Button onClick={() => open()} disabled={!settings}><Plus className="size-5" aria-hidden />Nuevo torneo</Button></Head>
    <Query q={q}>{(list) => list.length ? <ul className="space-y-3">{list.map((t, i) => (
      <li key={t.id} className="card flex flex-wrap items-center gap-4 p-4">
        <img src={photo(t, i)} alt="" className="h-16 w-24 shrink-0 rounded-xl object-cover" />
        <div className="min-w-0 flex-1 basis-52"><p className="font-bold leading-snug">{t.club}</p><p className="text-sm text-muted">{t.province} · {dateText(t.event_date, false)} · {priceText(t)}</p>
          <p className="mt-1 text-sm"><span className={t.status === 'abierta' ? 'font-bold text-lime' : 'text-muted'}>{STATUS[t.status]}</span> <span className="text-muted">· {regs.filter((r) => r.tournament_id === t.id && r.status === 'activa').length} parejas</span></p></div>
        <div className="flex">
          <IconBtn label={`Ver inscripciones de ${t.club}`} onClick={() => navigate(`/gestion/inscripciones?torneo=${t.id}`)}><ClipboardList className="size-5" /></IconBtn>
          <IconBtn label={`Editar ${t.club}`} onClick={() => open(t)}><Pencil className="size-5" /></IconBtn>
          <IconBtn label={`Duplicar ${t.club}`} disabled={busy} onClick={() => act(() => run(supabase.rpc('admin_duplicate_tournament', { p_id: t.id })), 'Torneo duplicado')}><Copy className="size-5" /></IconBtn>
          <IconBtn label={`Eliminar ${t.club}`} danger disabled={busy} onClick={() => remove(t)}><Trash2 className="size-5" /></IconBtn>
        </div>
      </li>))}</ul> : <Empty icon={ClipboardList} title="No hay torneos">Crea el primero con el botón Nuevo torneo.</Empty>}</Query>
    {edit && <Editor key={edit.id} initial={edit} onClose={() => setEdit(undefined)} />}
  </>
}
