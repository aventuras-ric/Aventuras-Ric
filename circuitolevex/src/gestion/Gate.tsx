import { useMutation, useQueryClient } from '@tanstack/react-query'
import { lazy, Suspense, useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button, ErrorState, Field, Logo, Spinner } from '@/components/ui'
import { errorText } from '@/lib/api'
import { useMeta } from '@/lib/app'
import { run, supabase } from '@/lib/supabase'

// Este código solo se descarga después de comprobar la sesión en el servidor.
const Panel = lazy(() => import('./panel/Panel'))
type State = 'checking' | 'out' | 'in' | 'error'

export async function signIn(email: string, password: string) {
  const key = await run(supabase.rpc('session_key', { p_email: email, p_password: password }))
  await run(supabase.auth.signInWithPassword({ email: email.trim(), password: key as string }))
}

function Login({ onIn }: { onIn: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const login = useMutation({
    mutationFn: async () => {
      if (password.length < 10) throw new Error('Invalid login credentials')
      await signIn(email, password)
      if (!(await run(supabase.rpc('is_admin')))) { await supabase.auth.signOut({ scope: 'local' }); throw new Error('Invalid login credentials') }
      await supabase.rpc('session_started')
    },
    onSuccess: onIn,
  })
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 p-5">
      <Logo className="text-3xl" />
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); login.mutate() }} className="card enter w-full max-w-md space-y-5 p-6 md:p-8">
        <h1 className="text-2xl">Iniciar sesión</h1>
        <Field label="Email"><input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Contraseña"><input type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <div aria-live="assertive">{login.isError && <p className="font-semibold text-danger">{errorText(login.error, { 'Invalid login credentials': 'El email o la contraseña no son correctos.', rate_limited: 'Demasiados intentos. Espera 15 minutos y vuelve a probar.' })}</p>}</div>
        <Button type="submit" loading={login.isPending} className="w-full">Entrar</Button>
      </form>
      <Link to="/" className="flex min-h-11 items-center text-muted hover:text-white">Volver a la web</Link>
    </main>
  )
}

export default function Gate() {
  useMeta('Acceso', undefined, true)
  const qc = useQueryClient()
  const [state, setState] = useState<State>('checking')

  const leave = useCallback(async () => {
    setState('out')
    qc.removeQueries({ queryKey: ['staff'] })
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
    // Aunque no haya conexión, en este dispositivo no queda ninguna sesión guardada
    Object.keys(localStorage).filter((k) => k.startsWith('sb-')).forEach((k) => localStorage.removeItem(k))
  }, [qc])
  const check = useCallback(async () => {
    try {
      const { data } = await supabase.auth.getSession()
      if (!data.session) return setState('out')
      if (await run(supabase.rpc('is_admin'))) setState('in'); else await leave()
    } catch { setState((s) => (s === 'in' ? s : 'error')) }
  }, [leave])

  useEffect(() => {
    check()
    const { data } = supabase.auth.onAuthStateChange((e) => { if (e === 'SIGNED_OUT') { setState('out'); qc.removeQueries({ queryKey: ['staff'] }) } })
    // Página recuperada con el botón atrás: se vuelve a comprobar desde cero
    const shown = (e: PageTransitionEvent) => { if (e.persisted) location.reload() }
    const visible = () => { if (document.visibilityState === 'visible') check() }
    addEventListener('pageshow', shown)
    document.addEventListener('visibilitychange', visible)
    const timer = setInterval(check, 120_000)
    return () => { data.subscription.unsubscribe(); removeEventListener('pageshow', shown); document.removeEventListener('visibilitychange', visible); clearInterval(timer) }
  }, [check, qc])

  if (state === 'out') return <Login onIn={() => setState('in')} />
  if (state === 'error') return <div className="page flex min-h-dvh items-center justify-center"><ErrorState onRetry={() => { setState('checking'); check() }} /></div>
  if (state === 'checking') return <div className="flex min-h-dvh items-center justify-center"><Spinner /></div>
  return <Suspense fallback={<div className="flex min-h-dvh items-center justify-center"><Spinner /></div>}><Panel onLeave={leave} /></Suspense>
}
