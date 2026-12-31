import { CircleCheck, MessageSquareText, Star } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Avatar, Button, Counter, cx, Empty, ErrorState, Field, Honeypot, PageHead, Reveal, Skeleton, Stars } from '@/components/ui'
import { errorText, submitReview, useReviews } from '@/lib/api'
import { useFormGuard, useMeta } from '@/lib/app'
import { useContent } from '@/lib/content'

const MAX = 600
const deviceId = () => {
  let id = localStorage.getItem('levex-id')
  if (!id) localStorage.setItem('levex-id', (id = crypto.randomUUID()))
  return id
}

function ReviewForm() {
  const empty = { first: '', last: '', rating: 0, comment: '', trap: '' }
  const [f, setF] = useState(empty)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [hover, setHover] = useState(0)
  const send = useMutation({
    mutationFn: () => submitReview({ p_first_name: f.first, p_last_name: f.last, p_rating: f.rating, p_comment: f.comment, p_device: deviceId(), p_website: f.trap }),
    onSuccess: () => setF(empty),
  })
  const dirty = !!(f.first || f.last || f.comment || f.rating)
  useFormGuard(dirty)
  const set = (p: Partial<typeof f>) => { setF({ ...f, ...p }); setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in p)))); send.reset() }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const er: Record<string, string> = {}
    if (!f.first.trim()) er.first = 'Escribe tu nombre.'
    if (!f.last.trim()) er.last = 'Escribe tu apellido.'
    if (!f.rating) er.rating = 'Elige una valoración.'
    if (!f.comment.trim()) er.comment = 'Escribe tu comentario.'
    setErrors(er)
    if (!Object.keys(er).length && !send.isPending) send.mutate()
  }
  return (
    <form onSubmit={submit} noValidate className="card relative space-y-5 p-6 md:p-8">
      <h2 className="text-4xl">Deja tu reseña</h2>
      <fieldset>
        <legend className="mb-1 text-sm font-semibold">Valoración</legend>
        <div className="-ml-2 flex" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} onMouseEnter={() => setHover(n)} className="grid size-12 cursor-pointer place-items-center rounded-full has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-lime">
              <input type="radio" name="rating" className="sr-only" checked={f.rating === n} onChange={() => set({ rating: n })} aria-label={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`} />
              <Star aria-hidden className={cx('size-8 transition', n <= (hover || f.rating) ? 'scale-110 fill-lime text-lime' : 'text-[#777]')} />
            </label>))}
        </div>
        {errors.rating && <p className="text-sm text-danger">{errors.rating}</p>}
      </fieldset>
      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Nombre" error={errors.first}><input value={f.first} maxLength={40} autoComplete="given-name" onChange={(e) => set({ first: e.target.value })} /></Field>
        <Field label="Apellido" error={errors.last}><input value={f.last} maxLength={60} autoComplete="family-name" onChange={(e) => set({ last: e.target.value })} /></Field>
      </div>
      <Field label="Comentario" error={errors.comment} hint={`${f.comment.length} de ${MAX} caracteres. No incluyas teléfonos ni otros datos personales.`}><textarea rows={4} maxLength={MAX} value={f.comment} onChange={(e) => set({ comment: e.target.value })} /></Field>
      <Honeypot value={f.trap} onChange={(trap) => setF({ ...f, trap })} />
      <div aria-live="polite">
        {send.isError && <p className="text-danger">{errorText(send.error)}</p>}
        {send.isSuccess && !dirty && <p className="flex items-start gap-2 font-semibold text-lime"><CircleCheck className="mt-0.5 size-5 shrink-0" aria-hidden />Gracias. Hemos recibido tu reseña y se publicará después de revisarla.</p>}
      </div>
      <Button type="submit" loading={send.isPending} className="w-full md:w-auto">Enviar reseña</Button>
    </form>
  )
}

export function ReviewsPage() {
  const { t } = useContent()
  const q = useReviews()
  useMeta('Reseñas', t('resenas.texto'))
  const last = q.data?.pages.at(-1)
  const seen = new Set<string>()
  const items = q.data?.pages.flatMap((p) => p.items).filter((r) => !seen.has(r.id) && seen.add(r.id)) ?? []
  return (
    <><PageHead title={t('resenas.titulo')} text={t('resenas.texto')} image={t('resenas.imagen')} />
    <div className="page">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,420px)_1fr] lg:gap-10">
        <ReviewForm />
        <section aria-label="Opiniones">
          {!last ? (q.isError ? <ErrorState onRetry={() => q.refetch()} loading={q.isFetching} /> : <Skeleton />) : !last.total ? <Empty icon={MessageSquareText} title={t('resenas.vacio')} /> : <>
            <div className="mb-6 flex flex-wrap items-center gap-5">
              <span className="num text-8xl text-lime"><Counter value={last.average ?? 0} decimals={1} /></span>
              <div><Stars value={last.average ?? 0} size="size-6" /><p className="mt-1 text-muted">{last.total} {last.total === 1 ? 'reseña' : 'reseñas'}</p></div>
            </div>
            <ul className="space-y-4">
              {items.map((r, i) => (
                <Reveal as="li" key={r.id} delay={(i % 9) * 50} className="card p-5 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3"><p className="flex items-center gap-3 font-bold"><Avatar name={`${r.first_name} ${r.last_name}`} />{r.first_name} {r.last_name}</p><Stars value={r.rating} /></div>
                  <p className="mt-3 whitespace-pre-line leading-relaxed text-[#dadada]">{r.comment}</p>
                  <time dateTime={r.created_at} className="mt-3 block text-sm text-muted">{new Date(r.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}</time>
                </Reveal>))}
            </ul>
            {q.hasNextPage && <div className="mt-7 text-center"><Button variant="ghost" loading={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>Cargar más</Button></div>}
          </>}
          <p className="mt-6 text-sm text-muted">{t('resenas.aviso')}</p>
        </section>
      </div>
    </div></>
  )
}
