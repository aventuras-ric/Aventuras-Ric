export type Category =
  | 'masculino_bronce' | 'masculino_plata' | 'masculino_oro' | 'masculino_diamante'
  | 'femenino_plata' | 'femenino_oro' | 'femenino_diamante'
export type Gender = 'masculino' | 'femenino'
export type Status = 'proximamente' | 'abierta' | 'completo' | 'finalizado'
export type PriceType = 'pareja' | 'jugador'

export const CATEGORIES: { id: Category; gender: Gender; level: string; label: string; time: string }[] = [
  { id: 'masculino_bronce', gender: 'masculino', level: 'Bronce', label: 'Masculino Bronce', time: '10:30' },
  { id: 'masculino_plata', gender: 'masculino', level: 'Plata', label: 'Masculino Plata', time: '08:00' },
  { id: 'masculino_oro', gender: 'masculino', level: 'Oro', label: 'Masculino Oro', time: '16:00' },
  { id: 'masculino_diamante', gender: 'masculino', level: 'Diamante', label: 'Masculino Diamante', time: '19:00' },
  { id: 'femenino_plata', gender: 'femenino', level: 'Plata', label: 'Femenino Plata', time: '08:00' },
  { id: 'femenino_oro', gender: 'femenino', level: 'Oro', label: 'Femenino Oro', time: '16:00' },
  { id: 'femenino_diamante', gender: 'femenino', level: 'Diamante', label: 'Femenino Diamante', time: '18:30' },
]
export const catLabel = (c: string) => CATEGORIES.find((x) => x.id === c)?.label ?? c
export const STATUS: Record<Status, string> = {
  proximamente: 'Próximamente', abierta: 'Inscripción abierta', completo: 'Completo', finalizado: 'Finalizado',
}

export interface Settings {
  season: number; events_count: number; qualified_pairs: number
  contact_name: string; contact_phone: string; contact_whatsapp: string
  instagram_handle: string; instagram_url: string
  legal_name: string; legal_id: string; legal_address: string; legal_email: string
}
export interface Site { settings: Settings; content: Record<string, string> }
export interface TournamentCategory { category: Category; start_time: string | null; places_left: number; pairs: number }
export interface Tournament {
  id: string; club: string; address: string; province: string; photo_url: string | null; event_date: string | null
  price_cents: number; price_type: PriceType; status: Status; prizes: string; pairs: number; categories: TournamentCategory[]
}
export interface Leader { position: number; name: string; key: string; points: number }
/** change: puestos ganados o perdidos desde la clasificación anterior. */
export interface RankingRow extends Leader { wins: number; losses: number; change: number | null; is_new: boolean; has_history: boolean }
export interface FeedMatch {
  id: string; tournament_id: string; club: string; event_date: string | null; category: Category; size: number; round: number; slot: number
  group: number | null; matchday: number | null; time: string | null; score: string; winner: 1 | 2 | null; pair1: [string, string]; pair2: [string, string]
}
export interface HomeData { pairs: number; matches_played: number; upcoming: FeedMatch[]; results: FeedMatch[]; leaders: Partial<Record<Category, Leader[]>> }
export interface PlayerRow { key: string; name: string; wins: number; losses: number; categories: Category[]; best: { category: Category; position: number; points: number } | null }
export interface PlayerProfile extends PlayerRow {
  rankings: { category: Category; position: number; points: number }[]
  history: { tournament_id: string; club: string; event_date: string | null; category: Category; partner: string; wins: number; losses: number }[]
  matches: FeedMatch[]
}
export type Finalists = Partial<Record<Category, { player1: string; player2: string }[]>>
export interface Match {
  round: number; slot: number; group: number | null; matchday: number | null; key1: string | null; key2: string | null; is_bye: boolean; winner: 1 | 2 | null; time: string | null; score: string
  pair1: [string, string] | null; pair2: [string, string] | null
}
export type Format = 'eliminatoria' | 'grupos_eliminatoria' | 'grupos'
export interface GroupEntry { key: string; group: number; rank: number | null; pair: [string, string] }
/** round 0 = fase de grupos. size 0 = la eliminatoria todavía no está disponible. */
export interface PublicBracket { format: Format; qualifiers: number; size: number; entries: GroupEntry[]; matches: Match[] }
export type Brackets = Partial<Record<Category, PublicBracket>>
export interface Review { id: string; first_name: string; last_name: string; rating: number; comment: string; created_at: string }
export interface Reviews { total: number; average: number | null; items: Review[] }
export interface Sponsor { name: string; logo_url: string | null; url: string | null }

const eur = (min: number) => new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: min })
export const money = (cents: number) => eur(cents % 100 ? 2 : 0).format(cents / 100)
export const priceText = (t: { price_cents: number; price_type: PriceType }) =>
  t.price_cents === 0 ? 'Gratuito' : `${money(t.price_cents)} por ${t.price_type}`
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
export const dateText = (d: string | null, long = true) =>
  d ? cap(new Intl.DateTimeFormat('es-ES', long ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } : { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(d + 'T12:00:00'))) : 'Fecha por confirmar'
export const dateTime = (d: string) => new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(d))
export const norm = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export const hour = (t: string | null) => (t ? t.slice(0, 5).replace(/^0/, '') : 'Por confirmar')

/** Nombre de la ronda según los partidos que tiene. */
export const roundName = (matches: number) =>
  ({ 1: 'Final', 2: 'Semifinal', 4: 'Cuartos', 8: 'Octavos', 16: 'Dieciseisavos', 32: 'Treintaidosavos' })[matches] ?? `Ronda de ${matches * 2}`

/** Ronda o jornada de un partido, con las palabras de siempre. */
export const stageName = (m: { round: number; size: number; matchday: number | null }) => (m.round ? roundName(m.size >> m.round) : `Jornada ${m.matchday}`)
export const playerPath = (key: string) => `/jugadores/${encodeURIComponent(key.replaceAll(' ', '-'))}`
/** Misma normalización que el servidor para identificar a un jugador por su nombre. */
export const playerKey = (name: string) => norm(name).replace(/[·'’.-]/g, ' ').replace(/\s+/g, ' ').trim()
/** "6-4 6-3" como sets separados. null si el resultado no tiene ese formato. */
export function parseSets(score: string): [string, string][] | null {
  const re = /(\d+)\s*[-/]\s*(\d+)(?:\s*\(\d+\))?/g
  const sets = [...score.matchAll(re)].map((m) => [m[1], m[2]] as [string, string])
  return sets.length && !score.replace(re, '').replace(/[\s,;|]/g, '') ? sets : null
}
