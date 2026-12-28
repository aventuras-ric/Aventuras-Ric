import { ArrowRight, CalendarDays, Globe, Handshake, Medal, MessageCircle, Phone, Swords, TrendingUp, Trophy, Users, type LucideIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ContactModal } from '@/components/Contact'
import { SECTIONS } from '@/components/Layout'
import { btn, Button, Counter, Empty, Instagram, Logo, PageHead, Photo, Query, Reveal } from '@/components/ui'
import { useFinalists, useSponsors } from '@/lib/api'
import { useMeta } from '@/lib/app'
import { useContent } from '@/lib/content'
import { CATEGORIES } from '@/lib/domain'

export function Home() {
  const { t } = useContent()
  useMeta('', 'Circuito de torneos de pádel: consulta los torneos, inscribe a tu pareja y sigue los cuadros y el ranking.')
  return (
    <>
      <section className="relative flex min-h-[78dvh] items-end overflow-hidden lg:min-h-[calc(100dvh-76px)] lg:items-center">
        <Photo src={t('hero.imagen')} alt="" eager sizes="100vw" className="hero-img absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/65 to-bg/10 lg:bg-gradient-to-r lg:from-bg lg:via-bg/60 lg:to-transparent" />
        <div className="absolute inset-x-0 bottom-0 hidden h-40 bg-gradient-to-t from-bg to-transparent lg:block" />
        <div className="page relative pb-14 pt-24">
          <h1 className="hero-item text-[clamp(2.6rem,12.5vw,7.5rem)] leading-[.9] tracking-[-.045em]">CIRCUITO<br /><span className="text-lime">LEVEX</span></h1>
          <p className="hero-item mt-5 max-w-md text-xl font-semibold md:text-2xl" style={{ '--d': '120ms' } as never}>{t('hero.eslogan')}</p>
          <div className="hero-item mt-8" style={{ '--d': '220ms' } as never}>
            <Link to="/torneos" className={btn('primary', 'min-h-14 px-9 text-base')}>{t('hero.boton')}<ArrowRight className="size-5" aria-hidden /></Link>
          </div>
        </div>
      </section>
      <section className="page pt-14">
        <Reveal><h2 className="mb-7 text-3xl md:text-4xl">{t('inicio.titulo')}</h2></Reveal>
        <ul className="grid grid-cols-2 gap-3 md:gap-5 lg:grid-cols-4">
          {SECTIONS.slice(1).map((x, i) => (
            <Reveal as="li" key={x.to} delay={(i % 4) * 70}>
              <Link to={x.to} className="card card-hover flex h-full min-h-36 flex-col justify-between gap-6 p-4 md:min-h-44 md:p-6">
                <x.icon className="size-8 text-lime" strokeWidth={1.75} aria-hidden /><span className="text-sm font-bold leading-tight min-[400px]:text-base md:text-lg">{x.label}</span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </section>
    </>
  )
}

export function Goals() {
  const { t } = useContent()
  useMeta('Objetivos', t('objetivos.texto'))
  const blocks: [LucideIcon, 1 | 2 | 3][] = [[Swords, 1], [TrendingUp, 2], [Globe, 3]]
  return (
    <div className="page">
      <PageHead title={t('objetivos.titulo')} />
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
        <Reveal><p className="text-2xl font-semibold leading-snug md:text-3xl">{t('objetivos.texto')}</p></Reveal>
        <Reveal delay={100}><Photo src={t('objetivos.imagen')} alt="" className="aspect-[4/3] w-full rounded-card" /></Reveal>
      </div>
      <ul className="mt-12 grid gap-4 md:grid-cols-3 md:gap-5">
        {blocks.map(([Icon, n]) => (
          <Reveal as="li" key={n} delay={n * 80} className="flex"><article className="card card-hover w-full p-6 md:p-8">
            <Icon className="size-9 text-lime" strokeWidth={1.75} aria-hidden />
            <h2 className="mt-6 text-2xl">{t(`objetivos.${n}.titulo`)}</h2>
            <p className="mt-3 leading-relaxed text-muted">{t(`objetivos.${n}.texto`)}</p>
          </article></Reveal>
        ))}
      </ul>
    </div>
  )
}

export function Finals() {
  const { t, s } = useContent()
  const q = useFinalists()
  useMeta('Master Finals', t('finals.texto'))
  const steps: [LucideIcon, 1 | 2 | 3 | 4, number | null][] = [[CalendarDays, 1, s.events_count], [Medal, 2, null], [Users, 3, s.qualified_pairs], [Trophy, 4, null]]
  return (
    <>
      <section className="relative overflow-hidden">
        <Photo src={t('finals.imagen')} alt="" eager sizes="100vw" className="hero-img absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/70 to-bg/25" />
        <div className="page relative flex min-h-[62dvh] flex-col justify-end pb-10 pt-32">
          <h1 className="hero-item text-5xl md:text-8xl">{t('finals.titulo')}</h1>
          <p className="hero-item mt-5 max-w-3xl text-lg font-medium leading-relaxed md:text-2xl md:leading-snug" style={{ '--d': '120ms' } as never}>{t('finals.texto')}</p>
        </div>
      </section>
      <div className="page">
        <h2 className="mb-6 mt-10 text-3xl">Cómo se llega</h2>
        <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {steps.map(([Icon, n, count], i) => (
            <Reveal as="li" key={n} delay={i * 110} className="relative flex">
              <div className="card w-full p-6">
                <div className="flex h-14 items-center gap-3 text-lime"><Icon className="size-9" strokeWidth={1.75} aria-hidden />{count !== null && <span className="text-5xl font-extrabold tracking-tight"><Counter value={count} /></span>}</div>
                <h3 className="mt-5 text-xl">{t(`finals.${n}.titulo`)}</h3><p className="mt-2 text-muted">{t(`finals.${n}.texto`)}</p>
              </div>
              {i < 3 && <ArrowRight aria-hidden className="absolute -right-[25px] top-1/2 z-10 hidden size-8 -translate-y-1/2 rounded-full bg-lime p-1.5 text-black lg:block" />}
            </Reveal>
          ))}
        </ol>
        <h2 className="mb-6 mt-16 text-3xl">Parejas clasificadas</h2>
        <Query q={q}>{(data) => (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...CATEGORIES].reverse().map((c, i) => (
              <Reveal as="li" key={c.id} delay={(i % 3) * 70} className="flex"><section className="card w-full p-6">
                <h3 className="text-xl">{c.label}</h3>
                {data[c.id]?.length ? (
                  <ol className="mt-4 divide-y divide-line">{data[c.id]!.map((p, k) => (
                    <li key={k} className="flex gap-4 py-3"><span className="w-6 font-extrabold text-lime">{k + 1}</span><span className="min-w-0 font-semibold leading-snug">{p.player1}<br />{p.player2}</span></li>))}</ol>
                ) : <p className="mt-3 text-muted">Próximamente</p>}
              </section></Reveal>
            ))}
          </ul>)}</Query>
      </div>
    </>
  )
}

export function Sponsors() {
  const { t } = useContent()
  const q = useSponsors()
  useMeta('Patrocinadores', t('patrocinadores.texto'))
  return (
    <div className="page">
      <PageHead title={t('patrocinadores.titulo')} text={t('patrocinadores.texto')} />
      <Query q={q}>{(list) => list.length ? (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 lg:grid-cols-4">
          {list.map((x, i) => {
            const body = <>
              <span className="grid h-24 w-full place-items-center">{x.logo_url ? <img src={x.logo_url} alt="" loading="lazy" decoding="async" className="max-h-24 max-w-full object-contain" /> : <Handshake className="size-10 text-[#777]" strokeWidth={1.5} aria-hidden />}</span>
              <span className="font-bold leading-tight">{x.name}</span></>
            const c = 'card flex h-full min-h-44 flex-col items-center justify-between gap-4 p-4 text-center text-[15px]'
            return <Reveal as="li" key={i} delay={(i % 4) * 60}>{x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer sponsored" className={c + ' card-hover'}>{body}</a> : <div className={c}>{body}</div>}</Reveal>
          })}
        </ul>) : <Empty icon={Handshake} title="Próximamente" />}</Query>
    </div>
  )
}

export function Contact() {
  const { t } = useContent()
  const [open, setOpen] = useState(false)
  useMeta('Contacto', t('contacto.texto'))
  return (
    <div className="page">
      <PageHead title={t('contacto.titulo')} />
      <section className="relative overflow-hidden rounded-card border border-line">
        <Photo src={t('contacto.imagen')} alt="" eager className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/75 to-bg/30" />
        <div className="relative flex min-h-[380px] flex-col items-start justify-end gap-7 p-6 md:p-12">
          <p className="max-w-xl text-2xl font-bold leading-snug md:text-3xl">{t('contacto.texto')}</p>
          <Button onClick={() => setOpen(true)}><Phone className="size-5" aria-hidden />Contáctanos</Button>
        </div>
      </section>
      <ContactModal open={open} onClose={() => setOpen(false)} />
    </div>
  )
}

export function SettingsPage() {
  const { t, s } = useContent()
  const navigate = useNavigate()
  const taps = useRef<number[]>([])
  useMeta('Ajustes')
  const tap = () => {
    const now = Date.now()
    taps.current = [...taps.current.filter((x) => now - x < 3000), now]
    if (taps.current.length >= 5) { taps.current = []; navigate('/gestion') }
  }
  return (
    <div className="page max-w-3xl">
      <PageHead title={t('ajustes.titulo')} />
      <Reveal><section className="card p-6 md:p-8">
        <h2 className="text-xl">Redes sociales</h2><p className="mt-2 text-muted">{t('ajustes.texto')}</p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4"><Instagram className="size-11 text-lime" /><div><p className="text-sm text-muted">Instagram</p><p className="text-lg font-bold">{s.instagram_handle}</p></div></div>
          {s.instagram_url && <a className={btn()} href={s.instagram_url} target="_blank" rel="noopener noreferrer">Ver perfil</a>}
        </div>
      </section></Reveal>
      <Reveal delay={80}><section className="card mt-4 p-6 md:p-8">
        <h2 className="text-xl">Información legal</h2>
        <ul className="mt-3 divide-y divide-line">
          {[['/aviso-legal', 'Aviso legal'], ['/privacidad', 'Política de privacidad'], ['/cookies', 'Política de cookies']].map(([to, l]) =>
            <li key={to}><Link to={to} className="flex min-h-13 items-center justify-between font-semibold hover:text-lime">{l}<ArrowRight className="size-5 text-lime" aria-hidden /></Link></li>)}
        </ul>
      </section></Reveal>
      <p className="mt-10 select-none text-center text-sm text-muted"><Logo className="text-base" /><br /><span data-version onClick={tap} className="inline-block px-6 py-3">Versión {__VERSION__}</span></p>
    </div>
  )
}

export function Legal({ page }: { page: 'aviso' | 'privacidad' | 'cookies' }) {
  const { t } = useContent()
  const title = { aviso: 'Aviso legal', privacidad: 'Política de privacidad', cookies: 'Política de cookies' }[page]
  const [allowed, setAllowed] = useState(() => localStorage.getItem('levex-mapa') === '1')
  useMeta(title)
  return (
    <div className="page max-w-3xl">
      <PageHead title={title} />
      <div className="space-y-4 leading-relaxed text-[#d0d0d0]">
        {t(`legal.${page}`).split(/\n+/).filter(Boolean).map((l, i) => l.startsWith('## ') ? <h2 key={i} className="pt-5 text-xl text-white">{l.slice(3)}</h2> : <p key={i}>{l}</p>)}
      </div>
      {page === 'cookies' && <div className="card mt-8 p-6"><p className="font-semibold">Mapa de Google: {allowed ? 'autorizado' : 'no autorizado'}</p>
        {allowed && <Button variant="ghost" className="mt-4" onClick={() => { localStorage.removeItem('levex-mapa'); setAllowed(false) }}>Retirar autorización</Button>}</div>}
    </div>
  )
}

export function NotFound() {
  useMeta('Página no encontrada', undefined, true)
  return <div className="page pt-16"><Empty icon={MessageCircle} title="Esta página no existe"><p>Puede que el enlace esté mal escrito.</p><Link to="/" className={btn('primary', 'mt-6')}>Volver al inicio</Link></Empty></div>
}
