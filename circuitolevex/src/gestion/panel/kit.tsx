import { useQuery } from '@tanstack/react-query'
import { CircleAlert, CircleCheck, ImageUp, Trash2 } from 'lucide-react'
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button, Modal } from '@/components/ui'
import { errorText, queryClient } from '@/lib/api'
import type { Category, PriceType, Review, Settings, Status } from '@/lib/domain'
import { run, supabase } from '@/lib/supabase'

/* ───────── Tipos ───────── */
export interface AdminSettings extends Settings { id: 1; default_price_cents: number; default_price_type: PriceType; default_capacity: number }
export interface AdminTournament {
  id: string; club: string; address: string; province: string; photo_url: string | null; event_date: string | null
  price_cents: number; price_type: PriceType; status: Status; sort_order: number
  categories: { category: Category; capacity: number; start_time: string | null }[]
}
export interface Registration {
  id: string; tournament_id: string; category: Category; player1: string; player2: string; phone: string; email: string
  price_cents: number; price_type: PriceType; payment: 'pendiente' | 'pagada'; paid_at: string | null; status: 'activa' | 'cancelada'
  cancelled_at: string | null; privacy_accepted_at: string | null; source: 'web' | 'manual'; internal_note: string; seen_at: string | null; created_at: string
}
export interface AdminReview extends Review { approved: boolean }
export interface Player { id: string; category: Category; name: string; points: number; manual_position: number }
export interface RankingConfig { category: Category; visible_count: number; order_mode: 'puntos' | 'manual'; finals_published: boolean }
export interface FinalPair { id: string; category: Category; player1_id: string; player2_id: string; position: number }
export interface Movement { id: string; tournament_id: string | null; type: 'ingreso' | 'gasto'; category: string; concept: string; amount_cents: number; movement_date: string }
export interface Summary { tournament_id: string | null; registration_income: number; pending_income: number; manual_income: number; expenses: number; paid_pairs: number; pending_pairs: number }

/* ───────── Datos ───────── */
type Rows = { data: unknown[] | null; error: { message: string } | null }
interface Ranged extends PromiseLike<Rows> { range(a: number, b: number): PromiseLike<Rows> }
/** Lee todas las filas, aunque superen el máximo por respuesta del servidor. */
async function all<T>(q: () => Ranged): Promise<T[]> {
  const out: T[] = []
  for (let i = 0; ; i += 1000) {
    const rows = (await run(q().range(i, i + 999))) as T[]
    out.push(...rows)
    if (rows.length < 1000) return out
  }
}
const from = (t: string) => supabase.from(t)
export const useSettings = () => useQuery({ queryKey: ['staff', 'site', 'settings'], queryFn: () => run(from('site_settings').select('*').single()) as Promise<AdminSettings> })
export const useOverrides = () => useQuery({ queryKey: ['staff', 'site', 'content'], queryFn: async () => Object.fromEntries((await all<{ key: string; value: string }>(() => from('site_content').select('key,value').order('key'))).map((r) => [r.key, r.value])) })
export const useAdminTournaments = () => useQuery({ queryKey: ['staff', 'tournaments'], queryFn: () => all<AdminTournament>(() => from('tournaments').select('*, categories:tournament_categories(category,capacity,start_time)').order('sort_order').order('created_at')) })
export const useRegistrations = () => useQuery({ queryKey: ['staff', 'registrations'], queryFn: () => all<Registration>(() => from('registrations').select('*').order('created_at', { ascending: false }).order('id')) })
export const usePlayers = () => useQuery({ queryKey: ['staff', 'ranking', 'players'], queryFn: () => all<Player>(() => from('ranking_players').select('*').order('name').order('id')) })
export const useRankingConfig = () => useQuery({ queryKey: ['staff', 'ranking', 'config'], queryFn: () => all<RankingConfig>(() => from('ranking_config').select('*').order('category')) })
export const usePairs = () => useQuery({ queryKey: ['staff', 'finals'], queryFn: () => all<FinalPair>(() => from('final_pairs').select('*').order('position').order('created_at')) })
export const useMovements = () => useQuery({ queryKey: ['staff', 'finance', 'movements'], queryFn: () => all<Movement>(() => from('finance_movements').select('*').order('movement_date', { ascending: false }).order('created_at', { ascending: false })) })
export const useAllReviews = () => useQuery({ queryKey: ['staff', 'reviews'], queryFn: () => all<AdminReview>(() => from('reviews').select('*').order('created_at', { ascending: false }).order('id')) })
export const useSummary = () => useQuery({ queryKey: ['staff', 'finance', 'summary'], queryFn: () => run(supabase.rpc('admin_finance_summary')) as Promise<Summary[]> })

/** Un cambio en un tema puede afectar a varias pantallas. */
const RELATED: Record<string, string[]> = { registrations: ['finance'], tournaments: ['finance', 'registrations'], ranking: ['finals'], finals: ['ranking'] }
export const refreshTopic = (topic: string) => { for (const t of [topic, ...(RELATED[topic] ?? [])]) queryClient.invalidateQueries({ queryKey: ['staff', t] }) }

/** Una escritura que no afecta a ninguna fila no se ha guardado: se trata como error. */
export async function must<T>(q: PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const rows = await run(q)
  if (!rows.length) throw new Error('no_rows')
  return rows
}
export const orderPlayers = (players: Player[], c: RankingConfig) =>
  players.filter((p) => p.category === c.category).sort((a, b) => (c.order_mode === 'manual' ? a.manual_position - b.manual_position : b.points - a.points) || a.name.localeCompare(b.name, 'es'))

/* ───────── Avisos y confirmaciones ───────── */
const ERRORS: Record<string, string> = {
  no_rows: 'No se ha guardado: el elemento ya no existe o tu sesión ha caducado.',
  not_allowed: 'Tu sesión ha caducado. Vuelve a entrar.',
  category_full: 'No quedan plazas en esta categoría. Amplía las plazas del torneo o cancela otra inscripción.',
  bracket_exists: 'Ya existe un cuadro para esta categoría.',
  not_enough_pairs: 'Hacen falta al menos 2 parejas inscritas.',
  invalid_groups: 'El número de grupos no es válido para las parejas inscritas.',
  invalid_qualifiers: 'El número de parejas que pasan no es válido.',
  double_bye: 'Ese cambio enfrentaría a dos BYE.',
  match_incomplete: 'Faltan parejas en este partido.',
  player_already_paired: 'Uno de los jugadores ya está en otra pareja de esta categoría.',
  invalid_name: 'Escribe nombre y apellidos de cada jugador.',
}
export const adminError = (e: unknown) => {
  const { message = '', code } = (e ?? {}) as { message?: string; code?: string }
  if (/ranking_players_unique_name/.test(message)) return 'Ya hay un jugador con ese nombre en esta categoría. Si son personas distintas, añade el segundo apellido.'
  if (code === '23503' && /final_pairs/.test(message)) return 'Este jugador está en una pareja clasificada. Elimina antes esa pareja en Master Finals.'
  if (code === '23514' || code === '22P02' || code === '22003') return 'Hay un dato no válido. Revisa los campos.'
  if (/mime|size|payload/i.test(message)) return 'La imagen no es válida o pesa demasiado.'
  return errorText(e, ERRORS)
}

interface Ask { title: string; text: ReactNode; action: string; danger?: boolean }
const Ctx = createContext<{ toast: (text: string, bad?: boolean) => void; confirm: (a: Ask) => Promise<boolean> }>(null!)
export const useUi = () => useContext(Ctx)

export function UiProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<{ text: string; bad?: boolean; n: number }>()
  const [ask, setAsk] = useState<Ask & { done: (v: boolean) => void }>()
  const box = useRef<HTMLDivElement>(null)
  const timer = useRef(0)
  const toast = useCallback((text: string, bad?: boolean) => {
    setMsg({ text, bad, n: Date.now() })
    // Se muestra por encima de cualquier ventana abierta
    try { box.current?.hidePopover(); box.current?.showPopover() } catch { /* navegador sin popover */ }
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => { setMsg(undefined); try { box.current?.hidePopover() } catch { /* */ } }, bad ? 7000 : 3000)
  }, [])
  const confirm = useCallback((a: Ask) => new Promise<boolean>((done) => setAsk({ ...a, done })), [])
  const close = (v: boolean) => { ask?.done(v); setAsk(undefined) }
  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      <Modal open={!!ask} onClose={() => close(false)} title={ask?.title ?? ''}>
        <div className="space-y-3 text-muted">{ask?.text}</div>
        <div className="mt-7 grid gap-3 md:grid-cols-2">
          <Button variant="ghost" onClick={() => close(false)}>Volver</Button>
          <Button variant={ask?.danger ? 'danger' : 'primary'} onClick={() => close(true)}>{ask?.action}</Button>
        </div>
      </Modal>
      <div ref={box} popover="manual" role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-auto top-[calc(1rem+env(safe-area-inset-top))] m-0 mx-auto w-fit max-w-[92vw] bg-transparent p-1">
        {msg && <p key={msg.n} className={`enter flex items-center gap-3 rounded-full border px-5 py-3 font-semibold ${msg.bad ? 'border-danger bg-[#2a1616] text-white' : 'border-lime bg-[#1b2400] text-white'}`}>
          {msg.bad ? <CircleAlert className="size-5 shrink-0 text-danger" aria-hidden /> : <CircleCheck className="size-5 shrink-0 text-lime" aria-hidden />}{msg.text}</p>}
      </div>
    </Ctx.Provider>
  )
}

/** Ejecuta una operación y solo dice "Guardado" cuando el servidor lo confirma. */
export function useAction(topic: string) {
  const { toast } = useUi()
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const act = useCallback(async <T,>(fn: () => Promise<T>, ok = 'Guardado'): Promise<{ value: T } | undefined> => {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try {
      const value = await fn()
      if (ok) toast(ok)
      return { value }
    } catch (e) { toast(adminError(e), true) } finally { lock.current = false; setBusy(false); refreshTopic(topic) }
  }, [toast, topic])
  return { act, busy }
}

/* ───────── Imágenes ───────── */
async function compress(file: File, max: number): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k))
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    const blob = (t: string) => new Promise<Blob | null>((r) => c.toBlob(r, t, 0.82))
    const webp = await blob('image/webp')
    if (webp?.type === 'image/webp') return webp
    // Navegadores sin WebP: PNG si puede llevar transparencia, JPEG en el resto
    const alt = await blob(file.type === 'image/png' && max < 1000 ? 'image/png' : 'image/jpeg')
    if (!alt) throw new Error()
    return alt
  } catch { throw new Error('mime') } finally { URL.revokeObjectURL(url) }
}
export function ImageInput({ label, value, fallback, onChange, max = 1600, contain }: { label: string; value: string | null; fallback?: string; onChange: (url: string | null) => void; max?: number; contain?: boolean }) {
  const { toast } = useUi()
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const pick = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try {
      const blob = await compress(file, max)
      const path = `${crypto.randomUUID()}.${blob.type.split('/')[1].replace('jpeg', 'jpg')}`
      await run(supabase.storage.from('media').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' }))
      onChange(supabase.storage.from('media').getPublicUrl(path).data.publicUrl)
      toast('Imagen subida. Pulsa Guardar para aplicarla.')
    } catch (e) { toast(adminError(e), true) } finally { setBusy(false); if (input.current) input.current.value = '' }
  }
  const src = value || fallback
  return (
    <div>
      <p className="mb-2 text-sm font-semibold">{label}</p>
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid h-24 w-40 shrink-0 place-items-center overflow-hidden rounded-2xl border border-line bg-black/40">
          {src ? <img src={src} alt="Vista previa" className={contain ? 'max-h-full max-w-full object-contain' : 'size-full object-cover'} /> : <span className="text-sm text-muted">Sin imagen</span>}
        </div>
        <div className="flex flex-wrap gap-2">
          <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label={label} onChange={(e) => pick(e.target.files?.[0])} />
          <Button variant="ghost" loading={busy} onClick={() => input.current?.click()}><ImageUp className="size-5" aria-hidden />Subir imagen</Button>
          {value && <Button variant="ghost" onClick={() => onChange(null)} aria-label="Quitar imagen"><Trash2 className="size-5" aria-hidden /></Button>}
        </div>
      </div>
    </div>
  )
}

/* ───────── Utilidades ───────── */
export const parseEuros = (s: string) => { const n = Number(s.trim().replace(/\s|€/g, '').replace(',', '.')); return s.trim() && Number.isFinite(n) && n >= 0 && n < 10_000_000 ? Math.round(n * 100) : null }
export const eurosInput = (c: number) => (c / 100).toFixed(c % 100 ? 2 : 0).replace('.', ',')
export const waLink = (phone: string) => { const d = phone.replace(/\D/g, '').replace(/^00/, ''); return `https://wa.me/${d.length === 9 ? '34' + d : d}` }

export function downloadCsv(name: string, head: string[], rows: (string | number)[][]) {
  const cell = (v: string | number) => {
    let s = typeof v === 'number' ? String(v).replace('.', ',') : v
    // Evita que la hoja de cálculo interprete un texto como fórmula
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s) && !/^\+?[\d\s().-]+$/.test(s)) s = "'" + s
    return `"${s.replaceAll('"', '""')}"`
  }
  const text = '\uFEFF' + [head, ...rows].map((r) => r.map(cell).join(';')).join('\r\n')
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })), download: `${name}.csv` })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

/** Imprime solo el contenido indicado. */
export function usePrint() {
  const [node, setNode] = useState<ReactNode>(null)
  const print = (content: ReactNode) => {
    setNode(content)
    setTimeout(() => { window.print(); setNode(null) }, 80)
  }
  return { print, printable: node && createPortal(<div id="print-root">{node}</div>, document.body) }
}

export const Head = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">{title}</h1><div className="flex flex-wrap gap-2">{children}</div></div>
)
export const Stat = ({ label, value, tone }: { label: string; value: ReactNode; tone?: string }) => (
  <div className="card p-5"><p className="text-sm text-muted">{label}</p><p className={`mt-1 text-2xl font-extrabold tabular-nums tracking-tight ${tone ?? ''}`}>{value}</p></div>
)
export function Toggle({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)} className="inline-flex min-h-11 items-center gap-3 font-semibold disabled:opacity-60">
      <span className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${checked ? 'bg-lime' : 'bg-[#555]'}`}><span className={`size-5 rounded-full bg-black transition-transform ${checked ? 'translate-x-5' : ''}`} /></span>{label}
    </button>
  )
}
export const IconBtn = ({ label, onClick, disabled, children, danger }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode; danger?: boolean }) => (
  <button type="button" aria-label={label} title={label} disabled={disabled} onClick={onClick} className={`grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors disabled:opacity-30 ${danger ? 'hover:text-danger' : 'hover:text-lime'}`}>{children}</button>
)
