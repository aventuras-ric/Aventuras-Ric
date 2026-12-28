import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string
if (!url || !key) throw new Error('Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY')

/** Ninguna petición se queda colgada: a los 9 segundos se cancela (60 al subir imágenes). */
const fetchWithTimeout: typeof fetch = (input, init = {}) => {
  const target = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const timeout = AbortSignal.timeout(target.includes('/storage/') ? 60_000 : 9_000)
  return fetch(input, { ...init, cache: 'no-store', signal: init.signal ? AbortSignal.any([init.signal, timeout]) : timeout })
}

export const supabase = createClient(url, key, { global: { fetch: fetchWithTimeout } })

/** Devuelve los datos o lanza un error. */
export async function run<R extends { data: unknown; error: { message: string; code?: string } | null }>(p: PromiseLike<R>): Promise<NonNullable<R['data']>> {
  const { data, error } = await p
  if (error) throw Object.assign(new Error(error.message), { code: error.code })
  return data as NonNullable<R['data']>
}
