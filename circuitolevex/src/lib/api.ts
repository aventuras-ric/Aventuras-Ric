import { QueryClient, useInfiniteQuery, useQuery } from '@tanstack/react-query'
import { run, supabase } from './supabase'
import type { Brackets, Category, Finalists, HomeData, PlayerProfile, PlayerRow, RankingRow, Reviews, Site, Sponsor, Tournament } from './domain'

export const queryClient = new QueryClient({
  defaultOptions: {
    // Siempre se pide a la red. Lo que hay en memoria solo se usa mientras llega lo nuevo.
    queries: { staleTime: 0, gcTime: 300_000, networkMode: 'always', retry: 1, retryDelay: 600, refetchOnWindowFocus: 'always', refetchOnReconnect: 'always', refetchInterval: 120_000 },
    mutations: { networkMode: 'always', retry: 0 },
  },
})

const rpc = <T>(name: string, args?: object) => run(supabase.rpc(name, args) as unknown as PromiseLike<{ data: T; error: null }>)

export const siteQuery = { queryKey: ['site'], queryFn: () => rpc<Site>('get_site') }
export function useSite() {
  const { data } = useQuery(siteQuery)
  if (!data) throw new Error('Datos del sitio no cargados')
  return data
}
export const useTournaments = () => useQuery({ queryKey: ['tournaments'], queryFn: () => rpc<Tournament[]>('get_tournaments') })
export const useRanking = (c: Category) => useQuery({ queryKey: ['ranking', c], queryFn: () => rpc<RankingRow[]>('get_ranking', { p_category: c }) })
export const useFinalists = () => useQuery({ queryKey: ['finals'], queryFn: () => rpc<Finalists>('get_finalists') })
export const useHome = () => useQuery({ queryKey: ['home'], queryFn: () => rpc<HomeData>('get_home') })
export const usePlayers = () => useQuery({ queryKey: ['players'], queryFn: () => rpc<PlayerRow[]>('get_players') })
export const usePlayer = (key: string) => useQuery({ queryKey: ['players', key], queryFn: async () => (await rpc<PlayerProfile>('get_player', { p_key: key })) ?? null })
/** Datos públicos que cambian con cada tema. */
export const PUBLIC_RELATED: Record<string, string[]> = { brackets: ['home', 'players', 'ranking'], ranking: ['home', 'players'], tournaments: ['home', 'players', 'brackets'] }
export const useBrackets = (id: string) => useQuery({ queryKey: ['brackets', id], enabled: !!id, queryFn: () => rpc<Brackets>('get_brackets', { p_tournament: id }) })
export const useSponsors = () => useQuery({ queryKey: ['sponsors'], queryFn: () => rpc<Sponsor[]>('get_sponsors') })
export const REVIEWS_PAGE = 9
export const useReviews = () => useInfiniteQuery({
  queryKey: ['reviews'], initialPageParam: 0,
  queryFn: ({ pageParam }) => rpc<Reviews>('get_reviews', { p_limit: REVIEWS_PAGE, p_offset: pageParam }),
  getNextPageParam: (last, all) => { const n = all.reduce((s, p) => s + p.items.length, 0); return n < last.total && last.items.length ? n : undefined },
})

export interface RegistrationSummary {
  club: string; event_date: string | null; category: Category; start_time: string | null; player1: string; player2: string
  phone: string; email: string; price_cents: number; price_type: 'pareja' | 'jugador'
}
export const submitRegistration = (args: Record<string, unknown>) => rpc<RegistrationSummary>('submit_registration', args)
export const submitReview = (args: Record<string, unknown>) => rpc<unknown>('submit_review', args)

/** Escucha los avisos de cambios y vuelve a pedir lo que haya cambiado. */
export function listenSignals(table: string, onTopic: (topic: string) => void, onReady: () => void) {
  let first = true
  const channel = supabase.channel(table)
    .on('postgres_changes', { event: '*', schema: 'public', table }, (e) => onTopic((e.new as { topic: string }).topic))
    // Tras un corte, se recupera lo que cambió mientras no había conexión
    .subscribe((s) => { if (s === 'SUBSCRIBED') { if (!first) onReady(); first = false } })
  return () => void supabase.removeChannel(channel)
}

const MESSAGES: Record<string, string> = {
  tournament_closed: 'La inscripción de este torneo no está abierta.',
  tournament_not_found: 'Este torneo ya no existe.',
  category_not_found: 'Esta categoría no está disponible en el torneo.',
  category_full: 'No quedan plazas en esta categoría.',
  duplicate_registration: 'Uno de los jugadores ya está inscrito en esta categoría.',
  same_player: 'Los dos jugadores no pueden ser la misma persona.',
  invalid_name: 'Escribe nombre y apellidos.',
  invalid_phone: 'El teléfono no es válido.',
  invalid_email: 'El email no es válido.',
  invalid_rating: 'Elige una valoración de 1 a 5 estrellas.',
  invalid_comment: 'El comentario debe tener entre 1 y 600 caracteres.',
  no_links: 'El comentario no puede contener enlaces.',
  privacy_required: 'Debes aceptar la política de privacidad.',
  rate_limited: 'Has hecho demasiados intentos. Prueba más tarde.',
  rejected: 'No hemos podido enviar el formulario. Recarga la página e inténtalo de nuevo.',
  weak_password: 'La contraseña debe tener al menos 4 caracteres.',
}
export function errorText(e: unknown, extra: Record<string, string> = {}): string {
  const m = e instanceof Error ? e.message : String(e)
  return extra[m] ?? MESSAGES[m] ?? (/fetch|network|abort|timed? ?out|load failed/i.test(m)
    ? 'No hay respuesta del servidor. Revisa tu conexión e inténtalo de nuevo.' : 'Algo ha fallado. Inténtalo de nuevo.')
}
