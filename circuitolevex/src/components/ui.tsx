import { CircleAlert, LoaderCircle, Star, X, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactElement, type ReactNode, cloneElement } from 'react'

import { queryClient } from '@/lib/api'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

const VARIANTS = {
  primary: 'bg-lime text-black shadow-glow hover:brightness-110 hover:shadow-[0_10px_40px_-4px_rgb(193_255_0/.55)]',
  ghost: 'border border-white/20 bg-white/[.04] text-white hover:border-white/50 hover:bg-white/[.08]',
  danger: 'border border-danger/60 text-danger hover:bg-danger hover:text-black',
}
export const btn = (variant: keyof typeof VARIANTS = 'primary', extra = '') =>
  cx('inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-3 text-center text-[15px] font-bold leading-tight transition duration-200 active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-60', VARIANTS[variant], extra)

export function Button({ variant, loading, className, children, disabled, type = 'button', ...p }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS; loading?: boolean }) {
  return (
    <button type={type} {...p} disabled={disabled || loading} aria-busy={loading || undefined} className={btn(variant, className)}>
      {loading && <LoaderCircle className="spin size-5 shrink-0" aria-hidden />}{children}
    </button>
  )
}

export function Field({ label, error, hint, children, className }: { label: string; error?: string; hint?: ReactNode; children: ReactElement<Record<string, unknown>>; className?: string }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">{label}</label>
      {cloneElement(children, { id, 'aria-invalid': error ? true : undefined, 'aria-describedby': error || hint ? id + 'd' : undefined, className: cx('input', children.props.className as string) })}
      {(error || hint) && <p id={id + 'd'} className={cx('mt-1.5 text-sm', error ? 'text-danger' : 'text-muted')}>{error || hint}</p>}
    </div>
  )
}

/** Campo trampa: invisible para las personas, los robots lo rellenan. */
export const Honeypot = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
    <label>No rellenes este campo<input tabIndex={-1} autoComplete="off" name="lv_extra" value={value} onChange={(e) => onChange(e.target.value)} /></label>
  </div>
)

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current
    if (!open || !d) return
    d.showModal()
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev; d.close() }
  }, [open])
  if (!open) return null
  return (
    <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose() }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose() }}
      className={cx('glass fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] w-full max-w-full overflow-y-auto overscroll-contain rounded-t-card border border-line p-0 text-white md:inset-0 md:m-auto md:h-fit md:rounded-card', wide ? 'md:max-w-3xl' : 'md:max-w-lg')}>
      <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:p-7">
        <div className="mb-5 flex items-start justify-between gap-4">
          <h2 id={id} className="pt-2 text-3xl">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:text-white"><X className="size-6" aria-hidden /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Reveal({ children, delay = 0, className, as: Tag = 'div' }: { children: ReactNode; delay?: number; className?: string; as?: 'div' | 'li' | 'section' }) {
  const ref = useRef<HTMLElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) return setOn(true)
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { rootMargin: '0px 0px -40px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return <Tag ref={ref as never} style={{ '--d': `${delay}ms` } as CSSProperties} className={cx('reveal', on && 'on', className)}>{children}</Tag>
}

/** Número que cuenta hasta su valor al aparecer en pantalla. */
export function Counter({ value, decimals = 0 }: { value: number; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [n, setN] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    const finish = () => { from.current = value; setN(value) }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return finish()
    let raf = 0
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      io.disconnect()
      const start = performance.now(), a = from.current
      const step = (t: number) => {
        const k = Math.min((t - start) / 900, 1)
        if (k === 1) return finish()
        setN(a + (value - a) * (1 - (1 - k) ** 3))
        raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    })
    io.observe(ref.current!)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, [value])
  const f = (x: number) => x.toLocaleString('es-ES', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  return <span ref={ref} className="tabular-nums"><span aria-hidden>{f(n)}</span><span className="sr-only">{f(value)}</span></span>
}

export function Photo({ src, alt, className, eager, sizes = '(max-width:767px) 100vw, 50vw' }: { src: string; alt: string; className?: string; eager?: boolean; sizes?: string }) {
  const [failed, setFailed] = useState<string>()
  const real = failed === src ? '/img/club-1.webp' : src
  const local = real.startsWith('/img/')
  return <img src={real} srcSet={local ? `${real.replace('.webp', '-800.webp')} 800w, ${real} 1600w` : undefined} sizes={local ? sizes : undefined}
    alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" fetchPriority={eager ? 'high' : undefined}
    onError={() => setFailed(src)} className={cx('graded object-cover', className)} />
}

const LOGO = '/img/logo.webp'
export const Logo = ({ className }: { className?: string }) => <img src={LOGO} width={900} height={426} alt="CIRCUITOLEVEX" className={cx('w-auto', className)} />

export const Empty = ({ icon: Icon, children, title }: { icon: LucideIcon; title?: string; children?: ReactNode }) => (
  <div className="card enter relative flex flex-col items-center gap-3 overflow-hidden px-6 py-14 text-center">
    <div aria-hidden className="hatch absolute inset-x-0 top-0 h-2.5 text-white/10" />
    <span className="mb-1 grid size-16 place-items-center rounded-full border border-line bg-deep"><Icon className="size-7 text-lime" strokeWidth={1.75} aria-hidden /></span>
    {title && <p className="display text-3xl">{title}</p>}
    {children && <div className="max-w-md text-muted">{children}</div>}
  </div>
)

export const ErrorState = ({ onRetry, text = 'No hemos podido cargar esta información.', loading }: { onRetry: () => void; text?: string; loading?: boolean }) => (
  <div role="alert" className="card flex flex-col items-center gap-5 px-6 py-14 text-center">
    <CircleAlert className="size-10 text-lime" strokeWidth={1.5} aria-hidden />
    <p className="max-w-md text-muted">{text}</p>
    <Button onClick={onRetry} loading={loading}>Reintentar</Button>
  </div>
)

export const Skeleton = ({ rows = 4, className = 'h-20' }: { rows?: number; className?: string }) => (
  <div role="status" className="space-y-3"><span className="sr-only">Cargando</span>{Array.from({ length: rows }, (_, i) => <div key={i} aria-hidden className={cx('skeleton', className)} style={{ animationDelay: `${i * 90}ms` }} />)}</div>
)
export const Spinner = () => <div role="status" className="flex justify-center py-14"><LoaderCircle className="spin size-8 text-lime" aria-hidden /><span className="sr-only">Cargando</span></div>

interface Q<T> { data: T | undefined; isError: boolean; isFetching: boolean }
/** Carga, error y contenido de una consulta. A los 10 segundos sin respuesta ofrece reintentar. */
export function Query<T>({ q, children, skeleton }: { q: Q<T>; children: (data: T) => ReactNode; skeleton?: ReactNode }) {
  const [late, setLate] = useState(false)
  const waiting = q.data === undefined && !q.isError
  useEffect(() => {
    if (!waiting || late) return
    const t = setTimeout(() => setLate(true), 10_000)
    return () => clearTimeout(t)
  }, [waiting, late])
  if (q.data !== undefined) return <>{children(q.data)}</>
  if (q.isError || late) return <ErrorState text={late && !q.isError ? 'Está tardando más de lo normal. Revisa tu conexión.' : undefined} onRetry={() => {
    setLate(false)
    // Descarta también las peticiones que se quedaron colgadas
    queryClient.resetQueries({ predicate: (x) => x.state.status !== 'success' })
  }} loading={q.isError && q.isFetching} />
  return <>{skeleton ?? <Skeleton />}</>
}

/** Cabecera de sección: titular grande y, si hay imagen, foto fundida con el fondo. */
export const PageHead = ({ title, text, image, children }: { title: string; text?: string; image?: string; children?: ReactNode }) => (
  <header className="relative -mt-[calc(4rem+env(safe-area-inset-top))] mb-8 overflow-hidden border-b border-line md:mb-12 lg:-mt-20">
    {image && <div aria-hidden className="absolute inset-y-0 right-0 w-full md:w-3/5"><Photo src={image} alt="" eager className="hero-img size-full" /><div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/70 to-bg/40 md:bg-gradient-to-r md:from-bg md:via-bg/45 md:to-bg/10" /></div>}
    <div className="page hero-item relative pb-9 pt-[calc(7.5rem+env(safe-area-inset-top))] md:pb-14 md:pt-44">
      <div aria-hidden className="hatch mb-5 h-3 w-24 text-lime" />
      <h1 className="text-[clamp(3.2rem,14vw,8rem)]">{title}</h1>
      {text && <p className="mt-5 max-w-xl text-base text-[#cfcfcf] md:text-lg">{text}</p>}
      {children}
    </div>
  </header>
)

/** Titular de bloque con enlace opcional a la derecha. */
export const SectionTitle = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <div className="mb-6 flex items-end justify-between gap-4 md:mb-8"><h2 className="text-[clamp(2.4rem,9vw,4rem)]">{children}</h2>{action}</div>
)

/** Avatar con las iniciales, sobre la trama del logotipo. */
export function Avatar({ name, size = 'size-11 text-base', tone = 'text-white/12' }: { name: string; size?: string; tone?: string }) {
  const parts = name.trim().split(/\s+/)
  const initials = ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[1][0] : '')).toUpperCase()
  return <span aria-hidden className={cx('relative grid shrink-0 place-items-center overflow-hidden rounded-full border border-white/15 bg-raised', size)}><span className={cx('hatch-fine absolute inset-0', tone)} /><span className="num relative !leading-none">{initials}</span></span>
}

/** Ocupación: parejas inscritas sobre el total de plazas. */
export const Occupancy = ({ pairs, left }: { pairs: number; left: number }) => (
  <div aria-hidden className="relative h-2 overflow-hidden rounded-full bg-white/12"><div className="grow absolute inset-y-0 left-0 rounded-full bg-lime" style={{ width: `${pairs + left ? Math.max(pairs ? 4 : 0, (pairs / (pairs + left)) * 100) : 0}%` }}><div className="hatch-fine size-full text-black/25" /></div></div>
)

export const Stars = ({ value, size = 'size-5' }: { value: number; size?: string }) => (
  <span role="img" aria-label={`${value.toLocaleString('es-ES')} de 5 estrellas`} className="inline-flex gap-0.5">
    {[1, 2, 3, 4, 5].map((n) => <Star key={n} aria-hidden className={cx(size, n <= Math.round(value) ? 'fill-lime text-lime' : 'text-[#666]')} />)}
  </span>
)

export const Instagram = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <rect width="20" height="20" x="2" y="2" rx="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><path d="M17.5 6.5h.01" />
  </svg>
)

/** Selector de género y categoría, compartido por ranking y cuadros. */
export function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="rail">
      {options.map((o) => <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)} className="chip">{o.label}</button>)}
    </div>
  )
}
