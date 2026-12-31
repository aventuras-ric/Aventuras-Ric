import { useMutation } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, CalendarDays, CircleCheck, Clock, Lock, MapPin, Navigation, Network, SearchX, Ticket, Trophy, UsersRound, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { BracketTree } from '@/components/Bracket'
import { GroupStage } from '@/components/Groups'
import { btn, Button, Chips, cx, Empty, Field, Honeypot, Occupancy, Photo, Query, Reveal, Skeleton } from '@/components/ui'
import { errorText, queryClient, submitRegistration, useBrackets, useTournaments, type RegistrationSummary } from '@/lib/api'
import { useFormGuard, useMeta } from '@/lib/app'
import { useClubPhoto, useContent } from '@/lib/content'
import { CATEGORIES, catLabel, dateText, hour, priceText, STATUS, type Category, type PublicBracket, type Tournament } from '@/lib/domain'
import { pairsText, StatusTag } from '@/components/TournamentCard'

const TABS = [{ id: 'informacion', label: 'Información' }, { id: 'inscripcion', label: 'Inscripción' }, { id: 'cuadro', label: 'Cuadro' }] as const
const placesText = (n: number) => (n === 0 ? 'Completo' : n === 1 ? 'Queda 1 plaza' : `Quedan ${n} plazas`)

function Info({ t, onPick }: { t: Tournament; onPick: (c: Category) => void }) {
  const open = t.status === 'abierta'
  return (
    <div className="space-y-14">
      <section>
        <h2 className="mb-5 text-4xl md:text-5xl">Categorías</h2>
        {t.categories.length ? <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {t.categories.map((c, i) => {
            const can = open && c.places_left > 0
            const body = <>
              <div className="flex items-start justify-between gap-3"><h3 className="text-[1.75rem]">{catLabel(c.category)}</h3><span className="num flex items-center gap-1.5 text-2xl text-lime"><Clock className="size-4" aria-hidden />{hour(c.start_time)}</span></div>
              <div className="mt-6"><Occupancy pairs={c.pairs} left={c.places_left} /><p className="mt-3 flex justify-between gap-3 text-[13px]"><span className="text-muted">{pairsText(c.pairs)}</span><span className={cx('font-bold', c.places_left ? 'text-white' : 'text-muted')}>{placesText(c.places_left)}</span></p></div>
              {can && <span className="mt-4 flex items-center gap-2 text-sm font-bold text-lime">Inscribirse<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden /></span>}
            </>
            return <Reveal as="li" key={c.category} delay={(i % 3) * 60}>{can ? <button type="button" onClick={() => onPick(c.category)} className="card card-hover group block h-full w-full p-5 text-left">{body}</button> : <div className="card h-full p-5">{body}</div>}</Reveal>
          })}
        </ul> : <p className="text-muted">Por confirmar</p>}
      </section>
      {t.prizes && <Reveal><section className="card relative overflow-hidden border-lime/40 p-6 md:p-10"><div aria-hidden className="hatch slant absolute inset-y-0 right-0 w-1/3 text-lime/15" /><Trophy className="size-9 text-lime" strokeWidth={1.75} aria-hidden /><h2 className="mt-4 text-4xl md:text-5xl">Premios</h2><p className="relative mt-4 max-w-2xl whitespace-pre-line text-lg">{t.prizes}</p></section></Reveal>}
    </div>
  )
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/
function RegistrationForm({ t, preset }: { t: Tournament; preset?: Category }) {
  const { t: text } = useContent()
  const empty = { p1: '', p2: '', phone: '', email: '', cat: '' as Category | '', privacy: false, trap: '' }
  const [f, setF] = useState(empty)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [done, setDone] = useState<RegistrationSummary>()
  const form = useRef<HTMLFormElement>(null)
  const doneRef = useRef<HTMLHeadingElement>(null)
  const send = useMutation({
    mutationFn: () => submitRegistration({ p_tournament: t.id, p_category: f.cat, p_player1: f.p1, p_player2: f.p2, p_phone: f.phone, p_email: f.email, p_privacy: f.privacy, p_website: f.trap }),
    onSuccess: (r) => { setDone(r); setF(empty) },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['tournaments'] }),
  })
  useEffect(() => { if (preset) { setF((x) => ({ ...x, cat: preset })); setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== 'cat'))) } }, [preset])
  useFormGuard(send.isPending || !!(f.p1 || f.p2 || f.phone || f.email))
  useEffect(() => { if (done) { doneRef.current?.focus(); scrollTo({ top: 0, behavior: 'smooth' }) } }, [done])

  if (done) return (
    <section className="card enter relative mx-auto max-w-2xl overflow-hidden border-lime/60 p-6 md:p-10">
      <CircleCheck className="size-12 text-lime" strokeWidth={1.5} aria-hidden />
      <h2 ref={doneRef} tabIndex={-1} className="mt-4 text-5xl !outline-none">Inscripción recibida</h2>
      <p className="mt-3 text-muted">{text('torneos.pago')}</p>
      <dl className="mt-6 divide-y divide-line">
        {[['Torneo', done.club], ['Fecha', dateText(done.event_date)], ['Categoría', catLabel(done.category)], ['Hora de inicio', hour(done.start_time)], ['Pareja', `${done.player1} y ${done.player2}`], ['Teléfono', done.phone], ['Email', done.email], ['Precio', priceText(done)]].map(([k, v]) =>
          <div key={k} className="grid gap-1 py-3 md:grid-cols-[150px_1fr]"><dt className="text-sm text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
      </dl>
      <Button variant="ghost" className="mt-6" onClick={() => { setDone(undefined); send.reset() }}>Inscribir otra pareja</Button>
    </section>
  )
  if (t.status !== 'abierta') return <Empty icon={Lock} title={STATUS[t.status]}>{{
    proximamente: 'La inscripción de este torneo todavía no está abierta.', completo: 'No quedan plazas en este torneo.', finalizado: 'Este torneo ya ha terminado.', abierta: '' }[t.status]}</Empty>

  const set = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in p)))); if (send.isError) send.reset() }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (send.isPending) return
    const er: Record<string, string> = {}
    const full = (s: string) => /\S\s+\S/.test(s.trim())
    if (!full(f.p1)) er.p1 = 'Escribe nombre y apellidos.'
    if (!full(f.p2)) er.p2 = 'Escribe nombre y apellidos.'
    const digits = f.phone.replace(/\D/g, '').length
    if (digits < 9 || digits > 15 || !/^\+?[\d ()./-]+$/.test(f.phone.trim())) er.phone = 'Escribe un teléfono válido.'
    if (!EMAIL.test(f.email.trim())) er.email = 'Escribe un email válido.'
    if (!t.categories.some((c) => c.category === f.cat && c.places_left > 0)) er.cat = 'Elige una categoría con plazas.'
    if (!f.privacy) er.privacy = 'Debes aceptar la política de privacidad.'
    setErrors(er)
    if (Object.keys(er).length) return void setTimeout(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    send.mutate()
  }
  return (
    <form ref={form} onSubmit={submit} noValidate className="card relative mx-auto max-w-2xl space-y-5 overflow-hidden p-6 pt-9 md:p-10">
      <div aria-hidden className="hatch absolute inset-x-0 top-0 h-3 text-lime" />
      <h2 className="text-4xl">Inscripción para: <span className="text-lime">{t.club}</span><span className="mt-3 block font-sans text-base font-semibold normal-case tracking-normal text-muted">{dateText(t.event_date)}</span></h2>
      <Field label="Nombre y apellidos del jugador 1" error={errors.p1}><input value={f.p1} maxLength={100} autoComplete="name" onChange={(e) => set({ p1: e.target.value })} /></Field>
      <Field label="Nombre y apellidos del jugador 2" error={errors.p2}><input value={f.p2} maxLength={100} autoComplete="off" onChange={(e) => set({ p2: e.target.value })} /></Field>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Teléfono" error={errors.phone}><input type="tel" inputMode="tel" value={f.phone} maxLength={25} autoComplete="tel" onChange={(e) => set({ phone: e.target.value })} /></Field>
        <Field label="Email de contacto" error={errors.email}><input type="email" inputMode="email" value={f.email} maxLength={160} autoComplete="email" onChange={(e) => set({ email: e.target.value })} /></Field>
      </div>
      <Field label="Categoría" error={errors.cat}><select value={f.cat} onChange={(e) => set({ cat: e.target.value as Category })}>
        <option value="">Elige una categoría</option>
        {t.categories.map((c) => <option key={c.category} value={c.category} disabled={!c.places_left}>{catLabel(c.category)}, {hour(c.start_time)} ({placesText(c.places_left).toLowerCase()})</option>)}
      </select></Field>
      <div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" checked={f.privacy} aria-invalid={errors.privacy ? true : undefined} onChange={(e) => set({ privacy: e.target.checked })} className="size-6 shrink-0 accent-lime" />
          <span className="text-[15px]">He leído y acepto la <Link to="/privacidad" target="_blank" className="font-semibold text-lime underline">política de privacidad</Link></span></label>
        {errors.privacy && <p className="text-sm text-danger">{errors.privacy}</p>}
      </div>
      <Honeypot value={f.trap} onChange={(trap) => setF({ ...f, trap })} />
      <div className="rounded-2xl bg-black/35 p-4 text-sm text-muted"><strong className="num mb-1.5 block text-3xl text-white">{priceText(t)}</strong>{text('torneos.pago')}</div>
      <div aria-live="assertive">{send.isError && <p className="font-semibold text-danger">{errorText(send.error)}</p>}</div>
      <Button type="submit" loading={send.isPending} className="w-full">Enviar inscripción</Button>
    </form>
  )
}

function Phases({ b }: { b: PublicBracket }) {
  const [picked, setPicked] = useState<'grupos' | 'final'>()
  if (b.format === 'eliminatoria') return <BracketTree size={b.size} matches={b.matches} />
  const groups = <GroupStage entries={b.entries} matches={b.matches} qualifiers={b.qualifiers} />
  if (b.format === 'grupos') return groups
  const phase = picked ?? (b.size ? 'final' : 'grupos')
  return <>
    <div className="mb-6"><Chips label="Fase" value={phase} onChange={setPicked} options={[{ id: 'grupos', label: 'Fase de grupos' }, { id: 'final', label: 'Fase final' }]} /></div>
    {phase === 'grupos' ? groups : b.size ? <BracketTree size={b.size} matches={b.matches} /> : <Empty icon={Network} title="Próximamente">La fase final se publicará aquí.</Empty>}
  </>
}

function BracketTab({ t }: { t: Tournament }) {
  const q = useBrackets(t.id)
  const cats = CATEGORIES.filter((c) => t.categories.some((x) => x.category === c.id))
  const [params] = useSearchParams()
  const [picked, setPicked] = useState(cats.find((c) => c.id === params.get('categoria'))?.id)
  return <Query q={q}>{(data) => {
    const cat = picked ?? cats.find((c) => data[c.id])?.id ?? cats[0]?.id
    if (!cat) return <Empty icon={Network} title="Próximamente" />
    const b = data[cat]
    return <>
      <div className="mb-6"><Chips label="Categoría del cuadro" value={cat} onChange={setPicked} options={cats} /></div>
      {b ? <Phases key={cat} b={b} /> : <Empty icon={Network} title="Próximamente">El cuadro de {catLabel(cat)} se publicará aquí.</Empty>}
    </>
  }}</Query>
}

function Detail({ t, index }: { t: Tournament; index: number }) {
  const photo = useClubPhoto()
  const [params, setParams] = useSearchParams()
  const tab = TABS.find((x) => x.id === params.get('ver'))?.id ?? 'informacion'
  useMeta(t.club, `Torneo de pádel en ${t.club}${t.province ? ` (${t.province})` : ''}. ${dateText(t.event_date)}. ${priceText(t)}.`)
  const select = (id: string) => setParams(id === 'informacion' ? {} : { ver: id }, { replace: true, preventScrollReset: true })
  const keys = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const next = TABS[(TABS.findIndex((x) => x.id === tab) + d + 3) % 3].id
    select(next); document.getElementById('tab-' + next)?.focus()
  }
  const [preset, setPreset] = useState<Category>()
  const place = encodeURIComponent([t.club, t.address].filter(Boolean).join(', '))
  const facts: [LucideIcon, string, string][] = [[CalendarDays, 'Fecha', dateText(t.event_date)], [MapPin, 'Dirección', t.address || 'Por confirmar'], [Ticket, 'Precio', priceText(t)], [UsersRound, 'Parejas', pairsText(t.pairs)]]
  return <>
    <div className="relative -mt-[calc(4rem+env(safe-area-inset-top))] overflow-hidden lg:-mt-20">
      <Photo src={photo(t, index)} alt="" eager sizes="100vw" className="hero-img absolute inset-0 size-full" />
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/60 to-bg/45" />
      <div className="page relative flex min-h-[520px] flex-col justify-between pb-8 pt-[calc(4.75rem+env(safe-area-inset-top))] md:min-h-[600px] lg:pt-28">
        <Link to="/torneos" className="inline-flex min-h-11 items-center gap-2 self-start text-sm font-semibold transition-colors hover:text-lime"><ArrowLeft className="size-5" aria-hidden />Torneos</Link>
        <div className="hero-item"><StatusTag status={t.status} /><h1 className="mt-5 max-w-5xl text-[clamp(3.4rem,14vw,8.5rem)] leading-[.86]">{t.club}</h1>{t.province && <p className="mt-4 text-lg text-[#d6d6d6]">{t.province}</p>}
          <div className="mt-7 flex flex-wrap gap-3">
            {t.status === 'abierta' && <button type="button" className={btn('primary', 'min-h-14 px-8 text-base')} onClick={() => { select('inscripcion'); document.getElementById('apartados')?.scrollIntoView({ behavior: 'smooth' }) }}>Inscribirse<ArrowRight className="size-5" aria-hidden /></button>}
            {t.address && <a className={btn('ghost', 'min-h-14 px-7 text-base backdrop-blur')} href={`https://www.google.com/maps/dir/?api=1&destination=${place}`} target="_blank" rel="noopener noreferrer"><Navigation className="size-5 text-lime" aria-hidden />Cómo llegar</a>}
          </div>
        </div>
      </div>
    </div>
    <div className="page">
      <dl className="grid gap-px overflow-hidden rounded-card border border-line bg-line md:grid-cols-2 lg:grid-cols-4">
        {facts.map(([Icon, k, v]) => <div key={k} className="flex items-start gap-4 bg-[#181818] p-5"><Icon className="mt-0.5 size-6 shrink-0 text-lime" strokeWidth={1.75} aria-hidden /><div className="min-w-0"><dt className="text-xs text-muted">{k}</dt><dd className="mt-1 font-bold leading-snug">{v}</dd></div></div>)}
      </dl>
      <div id="apartados" className="sticky top-[calc(4rem+env(safe-area-inset-top)+8px)] z-20 my-8 scroll-mt-20 lg:top-[88px]">
        <div role="tablist" aria-label="Apartados del torneo" onKeyDown={keys} className="glass relative grid grid-cols-3 rounded-full border border-white/12 p-1.5 shadow-[0_18px_36px_-18px_#000] md:max-w-xl">
          <span aria-hidden className="absolute inset-y-1.5 left-1.5 w-[calc((100%-12px)/3)] rounded-full bg-lime transition-transform duration-300 ease-out" style={{ transform: `translateX(${TABS.findIndex((x) => x.id === tab) * 100}%)` }} />
          {TABS.map((x) => <button key={x.id} id={'tab-' + x.id} role="tab" type="button" aria-selected={tab === x.id} aria-controls="panel-torneo" tabIndex={tab === x.id ? 0 : -1} onClick={() => select(x.id)}
            className={cx('relative min-h-11 rounded-full px-1 text-[13px] font-bold transition-colors md:text-base', tab === x.id ? 'text-black' : 'text-[#c4c4c4] hover:text-white')}>{x.label}</button>)}
        </div>
      </div>
      <div id="panel-torneo" role="tabpanel" aria-labelledby={'tab-' + tab}>
        <div hidden={tab !== 'informacion'}><Info t={t} onPick={(c) => { setPreset(c); select('inscripcion'); document.getElementById('apartados')?.scrollIntoView({ behavior: 'smooth' }) }} /></div>
        {/* Se mantiene montado para no perder lo escrito al cambiar de pestaña */}
        <div hidden={tab !== 'inscripcion'}><RegistrationForm t={t} preset={preset} /></div>
        {tab === 'cuadro' && <BracketTab t={t} />}
      </div>
    </div>
  </>
}

export function TournamentPage() {
  const { id } = useParams()
  const q = useTournaments()
  return <Query q={q} skeleton={<div className="page pt-8"><Skeleton rows={3} className="h-52" /></div>}>{(all) => {
    const t = all.find((x) => x.id === id)
    return t ? <Detail t={t} index={all.indexOf(t)} /> : <div className="page pt-16"><h1 className="sr-only">Torneo</h1><Empty icon={SearchX} title="Torneo no encontrado"><p>Puede que ya no esté disponible.</p><Link to="/torneos" className={btn('primary', 'mt-6')}>Ver torneos</Link></Empty></div>
  }}</Query>
}
