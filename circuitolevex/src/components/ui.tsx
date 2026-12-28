import { CircleAlert, LoaderCircle, Star, X, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type CSSProperties, type ReactElement, type ReactNode, cloneElement } from 'react'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

const VARIANTS = {
  primary: 'bg-lime text-black shadow-glow hover:shadow-[0_0_34px_rgb(193_255_0/.5)]',
  ghost: 'border border-line bg-transparent text-white hover:border-lime/60',
  danger: 'border border-danger/60 text-danger hover:bg-danger hover:text-black',
}
export const btn = (variant: keyof typeof VARIANTS = 'primary', extra = '') =>
  cx('inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 py-3 text-center text-[15px] font-bold leading-tight transition disabled:cursor-not-allowed disabled:opacity-60', VARIANTS[variant], extra)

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
          <h2 id={id} className="pt-2 text-2xl">{title}</h2>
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
    onError={() => setFailed(src)} className={cx('object-cover', className)} />
}

export const Logo = ({ className }: { className?: string }) => (
  <span className={cx('whitespace-nowrap font-extrabold tracking-tight', className)}>CIRCUITO <span className="text-lime">LEVEX</span></span>
)

export const Empty = ({ icon: Icon, children, title }: { icon: LucideIcon; title?: string; children?: ReactNode }) => (
  <div className="card enter flex flex-col items-center gap-3 px-6 py-14 text-center">
    <Icon className="size-10 text-lime" strokeWidth={1.5} aria-hidden />
    {title && <p className="text-xl font-extrabold tracking-tight">{title}</p>}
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

export const Spinner = () => <div role="status" className="flex justify-center py-14"><LoaderCircle className="spin size-8 text-lime" aria-hidden /><span className="sr-only">Cargando</span></div>

interface Q<T> { data: T | undefined; isError: boolean; isFetching: boolean; refetch: () => unknown }
/** Carga, error y contenido de una consulta. */
export function Query<T>({ q, children }: { q: Q<T>; children: (data: T) => ReactNode }) {
  if (q.data !== undefined) return <>{children(q.data)}</>
  return q.isError ? <ErrorState onRetry={() => q.refetch()} loading={q.isFetching} /> : <Spinner />
}

export const PageHead = ({ title, text }: { title: string; text?: string }) => (
  <header className="hero-item pb-8 pt-10 md:pb-12 md:pt-16">
    <h1 className="text-4xl md:text-6xl">{title}</h1>
    {text && <p className="mt-4 max-w-2xl text-lg text-muted">{text}</p>}
  </header>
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
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)} className="chip">{o.label}</button>)}
    </div>
  )
}
