import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp, Check, Handshake, MessageSquareText, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { btn, Button, Chips, Empty, Field, Modal, Query, Stars } from '@/components/ui'
import { useFormGuard } from '@/lib/app'
import { catLabel, dateTime, money, type PriceType } from '@/lib/domain'
import { run, supabase } from '@/lib/supabase'
import { signIn } from '../Gate'
import { eurosInput, Head, IconBtn, ImageInput, must, parseEuros, Stat, useAction, useAdminTournaments, useAllReviews, useRegistrations, useSettings, useSummary, useUi, type AdminReview, type AdminSettings } from './kit'

export function Overview() {
  const waiting = useAllReviews().data?.filter((r) => !r.approved).length ?? 0
  const regs = useRegistrations(), summary = useSummary().data ?? [], ts = useAdminTournaments().data ?? []
  const income = summary.reduce((n, r) => n + Number(r.registration_income) + Number(r.manual_income), 0), expenses = summary.reduce((n, r) => n + Number(r.expenses), 0)
  return <>
    <Head title="Resumen" />
    <Query q={regs}>{(all) => { const active = all.filter((r) => r.status === 'activa'); return <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat label="Sin revisar" value={all.filter((r) => !r.seen_at).length} tone="text-lime" /><Stat label="Parejas inscritas" value={active.length} /><Stat label="Pendientes de pago" value={active.filter((r) => r.payment === 'pendiente').length} /><Stat label="Beneficio" value={money(income - expenses)} /></div>
      {waiting > 0 && <Link to="/gestion/resenas" className="card mt-4 flex min-h-14 items-center justify-between gap-3 border-lime/50 px-5 font-semibold">{waiting === 1 ? 'Hay 1 reseña por revisar' : `Hay ${waiting} reseñas por revisar`}<MessageSquareText className="size-5 text-lime" aria-hidden /></Link>}
      <h2 className="mb-3 mt-8 text-xl">Últimas inscripciones</h2>
      {all.length ? <ul className="card divide-y divide-line">{all.slice(0, 6).map((r) => <li key={r.id}><Link to={`/gestion/inscripciones?hoja=${r.id}`} className="block px-5 py-3 hover:bg-white/5"><span className="font-semibold">{!r.seen_at && <span className="mr-2 rounded-full bg-lime px-2.5 py-0.5 text-xs font-extrabold text-black">Nueva</span>}{r.player1} y {r.player2}</span><span className="block text-sm text-muted">{ts.find((t) => t.id === r.tournament_id)?.club} · {catLabel(r.category)} · {dateTime(r.created_at)}</span></Link></li>)}</ul> : <p className="text-muted">Todavía no hay inscripciones.</p>}
      <Link to="/gestion/inscripciones" className={btn('ghost', 'mt-5')}>Ver todas</Link>
    </> }}</Query>
  </>
}

export function Reviews() {
  const { confirm } = useUi()
  const { act, busy } = useAction('reviews')
  const q = useAllReviews()
  const [view, setView] = useState<'pendientes' | 'publicadas'>('pendientes')
  const set = (r: AdminReview, approved: boolean) => act(() => must(supabase.from('reviews').update({ approved }).eq('id', r.id).select('id')), approved ? 'Reseña publicada' : 'Reseña retirada de la web')
  const remove = async (r: AdminReview) => { if (await confirm({ title: 'Eliminar reseña', text: `Reseña de ${r.first_name} ${r.last_name}. No se puede deshacer.`, action: 'Eliminar', danger: true })) act(() => must(supabase.from('reviews').delete().eq('id', r.id).select('id')), 'Reseña eliminada') }
  return <>
    <Head title="Reseñas" />
    <p className="mb-5 text-muted">Ninguna reseña aparece en la web hasta que la apruebas. El texto y la nota no se pueden modificar.</p>
    <Query q={q}>{(all) => {
      const pending = all.filter((r) => !r.approved), list = view === 'pendientes' ? pending : all.filter((r) => r.approved)
      return <>
        <div className="mb-5"><Chips label="Estado" value={view} onChange={setView} options={[{ id: 'pendientes', label: `Pendientes (${pending.length})` }, { id: 'publicadas', label: `Publicadas (${all.length - pending.length})` }]} /></div>
        {list.length ? <ul className="space-y-3">{list.map((r) => (
          <li key={r.id} className="card p-5"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-bold">{r.first_name} {r.last_name}</p><Stars value={r.rating} size="size-4" /></div>
            <p className="mt-2 whitespace-pre-line">{r.comment}</p><p className="mt-2 text-sm text-muted">{dateTime(r.created_at)}</p>
            <div className="mt-4 flex flex-wrap gap-2">{r.approved ? <Button variant="ghost" disabled={busy} onClick={() => set(r, false)}>Retirar de la web</Button> : <Button disabled={busy} onClick={() => set(r, true)}><Check className="size-5" aria-hidden />Aprobar y publicar</Button>}
              <Button variant="danger" disabled={busy} onClick={() => remove(r)} aria-label={`Eliminar la reseña de ${r.first_name} ${r.last_name}`}><Trash2 className="size-5" aria-hidden />Eliminar</Button></div></li>))}</ul>
          : <Empty icon={MessageSquareText} title={view === 'pendientes' ? 'No hay reseñas pendientes' : 'Todavía no hay reseñas publicadas'} />}
      </>
    }}</Query>
  </>
}

interface Row { id: string; position: number; name: string; logo_url: string | null; url: string | null }
function SponsorForm({ row, next, onClose }: { row?: Row; next: number; onClose: () => void }) {
  const { act, busy } = useAction('sponsors')
  const [f, setF] = useState({ name: row?.name ?? '', url: row?.url ?? '', logo_url: row?.logo_url ?? null })
  useFormGuard(true)
  return <form className="space-y-5" onSubmit={async (e) => {
    e.preventDefault()
    const link = f.url.trim(), v = { name: f.name.trim(), logo_url: f.logo_url, url: link ? (/^https?:\/\//i.test(link) ? link : `https://${link}`) : null }
    if (await act(() => row ? must(supabase.from('sponsors').update(v).eq('id', row.id).select('id')) : must(supabase.from('sponsors').insert({ ...v, position: next }).select('id')))) onClose()
  }}>
    <ImageInput label="Logo" contain max={600} value={f.logo_url} onChange={(logo_url) => setF({ ...f, logo_url })} />
    <Field label="Nombre"><input required maxLength={80} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
    <Field label="Enlace"><input inputMode="url" maxLength={500} placeholder="https://" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} /></Field>
    <Button type="submit" loading={busy} className="w-full">Guardar</Button>
  </form>
}
export function SponsorsAdmin() {
  const { confirm } = useUi()
  const { act, busy } = useAction('sponsors')
  const [form, setForm] = useState<Row | 'new'>()
  const q = useQuery({ queryKey: ['staff', 'sponsors'], queryFn: () => run(supabase.from('sponsors').select('*').order('position').order('id')) as Promise<Row[]> })
  return <>
    <Head title="Patrocinadores"><Button onClick={() => setForm('new')}><Plus className="size-5" aria-hidden />Añadir</Button></Head>
    <Query q={q}>{(list) => {
      const swap = (i: number, j: number) => act(() => Promise.all(list.map((r, k) => ({ r, pos: (k === i ? j : k === j ? i : k) + 1 })).filter((x) => x.r.position !== x.pos).map((x) => must(supabase.from('sponsors').update({ position: x.pos }).eq('id', x.r.id).select('id')))))
      return <>{list.length ? <ul className="card divide-y divide-line">{list.map((r, i) => (
        <li key={r.id} className="flex flex-wrap items-center gap-3 px-4 py-2"><span className="grid h-12 w-16 place-items-center">{r.logo_url ? <img src={r.logo_url} alt="" className="max-h-12 max-w-16 object-contain" /> : <Handshake className="size-6 text-[#777]" aria-hidden />}</span>
          <span className="min-w-0 flex-1 basis-36"><span className="block font-semibold">{r.name}</span><span className="block truncate text-sm text-muted">{r.url ?? 'Sin enlace'}</span></span>
          <span className="ml-auto flex"><IconBtn label={`Subir ${r.name}`} disabled={busy || !i} onClick={() => swap(i, i - 1)}><ArrowUp className="size-5" /></IconBtn><IconBtn label={`Bajar ${r.name}`} disabled={busy || i === list.length - 1} onClick={() => swap(i, i + 1)}><ArrowDown className="size-5" /></IconBtn><IconBtn label={`Editar ${r.name}`} onClick={() => setForm(r)}><Pencil className="size-5" /></IconBtn>
            <IconBtn label={`Eliminar ${r.name}`} danger disabled={busy} onClick={async () => { if (await confirm({ title: `Eliminar ${r.name}`, text: 'Dejará de aparecer en la web.', action: 'Eliminar', danger: true })) act(() => must(supabase.from('sponsors').delete().eq('id', r.id).select('id')), 'Patrocinador eliminado') }}><Trash2 className="size-5" /></IconBtn></span></li>))}</ul> : <Empty icon={Handshake} title="Sin patrocinadores" />}
        <Modal open={!!form} onClose={() => setForm(undefined)} title={form === 'new' ? 'Añadir patrocinador' : 'Editar patrocinador'}><SponsorForm row={form === 'new' ? undefined : form} next={Math.max(0, ...list.map((r) => r.position)) + 1} onClose={() => setForm(undefined)} /></Modal></>
    }}</Query>
  </>
}

type F = Record<string, string>
function SettingsForm({ s }: { s: AdminSettings }) {
  const { act, busy } = useAction('site')
  const start: F = { ...Object.fromEntries(Object.entries(s).map(([k, v]) => [k, String(v)])), price: eurosInput(s.default_price_cents) }
  const [f, setF] = useState(start)
  const dirty = JSON.stringify(f) !== JSON.stringify(start)
  const [error, setError] = useState('')
  useFormGuard(dirty)
  const on = (k: string) => ({ value: f[k], onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) })
  const num = (k: string, label: string, min: number, max: number) => <Field label={label}><input required type="number" inputMode="numeric" min={min} max={max} {...on(k)} /></Field>
  const text = (k: string, label: string, hint?: string) => <Field label={label} hint={hint}><input maxLength={250} {...on(k)} /></Field>
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const price = parseEuros(f.price), wa = f.contact_whatsapp.replace(/\D/g, '')
    if (price === null) return setError('El precio no es válido.')
    if (wa.length < 10) return setError('Escribe el WhatsApp con prefijo de país, como +34 600 000 000.')
    if (f.instagram_url && !/^https:\/\//i.test(f.instagram_url)) return setError('El enlace de Instagram debe empezar por https://')
    setError('')
    const { id: _i, price: _p, season, events_count, qualified_pairs, default_capacity, default_price_cents: _c, default_price_type, ...rest } = f
    act(() => must(supabase.from('site_settings').update({ ...Object.fromEntries(Object.entries(rest).map(([k, v]) => [k, v.trim()])), contact_whatsapp: '+' + wa, season: +season, events_count: +events_count, qualified_pairs: +qualified_pairs, default_capacity: +default_capacity, default_price_cents: price, default_price_type: default_price_type as PriceType }).eq('id', 1).select('id')))
  }
  const box = 'card grid gap-5 p-5 md:grid-cols-2 md:p-6', h = 'text-xl md:col-span-2'
  return <form onSubmit={submit} className="space-y-4">
    <section className={box}><h2 className={h}>Temporada</h2>{num('season', 'Temporada', 2000, 2100)}{num('events_count', 'Pruebas antes de las Master Finals', 1, 100)}{num('qualified_pairs', 'Parejas clasificadas por categoría', 1, 256)}</section>
    <section className={box}><h2 className={h}>Valores para torneos nuevos</h2>{text('price', 'Precio (€)')}<Field label="El precio es"><select {...on('default_price_type')}><option value="pareja">Por pareja</option><option value="jugador">Por jugador</option></select></Field>{num('default_capacity', 'Plazas por categoría', 0, 99999)}</section>
    <section className={box}><h2 className={h}>Contacto y redes</h2>{text('contact_name', 'Nombre')}{text('contact_phone', 'Teléfono, tal como se muestra')}{text('contact_whatsapp', 'Teléfono y WhatsApp con prefijo', 'Se usa en los botones de llamar y WhatsApp.')}{text('instagram_handle', 'Usuario de Instagram')}{text('instagram_url', 'Enlace de Instagram')}</section>
    <section className={box}><h2 className={h}>Datos del titular</h2><p className="text-sm text-muted md:col-span-2">Aparecen en Aviso legal y Privacidad. Mientras estén vacíos se muestra Por confirmar.</p>{text('legal_name', 'Titular')}{text('legal_id', 'NIF o CIF')}{text('legal_address', 'Domicilio')}{text('legal_email', 'Email')}</section>
    {error && <p role="alert" className="font-semibold text-danger">{error}</p>}
    <Button type="submit" loading={busy} disabled={!dirty}>Guardar configuración</Button>
  </form>
}

function PasswordForm() {
  const { act, busy } = useAction('site')
  const empty = { now: '', next: '', again: '' }
  const [f, setF] = useState(empty)
  const [error, setError] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (f.next.length < 4) return setError('La contraseña nueva debe tener al menos 4 caracteres.')
    if (f.next !== f.again) return setError('Las contraseñas nuevas no coinciden.')
    setError('')
    const r = await act(async () => {
      const email = (await run(supabase.auth.getUser())).user!.email!
      // Se comprueba la contraseña actual en el servidor antes de cambiarla
      try { await signIn(email, f.now) } catch (x) { return x instanceof Error && /credentials|weak_password/.test(x.message) ? 'La contraseña actual no es correcta.' : Promise.reject(x) }
      const key = (await run(supabase.rpc('session_key', { p_email: email, p_password: f.next }))) as string
      await run(supabase.auth.updateUser({ password: key }))
      await supabase.auth.signOut({ scope: 'others' })
      return ''
    }, '')
    if (!r) return
    if (r.value) return setError(r.value)
    setF(empty)
    act(async () => {}, 'Contraseña cambiada')
  }
  const field = (k: keyof typeof f, label: string, ac: string) => <Field label={label}><input required type="password" maxLength={200} autoComplete={ac} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>
  return <form onSubmit={submit} className="card mt-8 space-y-5 p-5 md:p-6"><h2 className="text-xl">Cambiar contraseña</h2>
    {field('now', 'Contraseña actual', 'current-password')}<div className="grid gap-5 md:grid-cols-2">{field('next', 'Contraseña nueva', 'new-password')}{field('again', 'Repite la contraseña nueva', 'new-password')}</div>
    <p className="text-sm text-muted">Se cerrará la sesión en los demás dispositivos.</p>{error && <p role="alert" className="font-semibold text-danger">{error}</p>}<Button type="submit" loading={busy}>Cambiar contraseña</Button></form>
}
export function Config() {
  const q = useSettings()
  return <><Head title="Configuración" /><Query q={q}>{(s) => <SettingsForm key={JSON.stringify(s)} s={s} />}</Query><PasswordForm /></>
}
