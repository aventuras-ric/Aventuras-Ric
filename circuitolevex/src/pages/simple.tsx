import { ArrowRight, CalendarDays, Globe, Handshake, Medal, MessageCircle, Phone, Swords, TrendingUp, Trophy, Users, type LucideIcon } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ContactModal } from '@/components/Contact'
import { btn, Button, Counter, cx, Empty, Instagram, Logo, PageHead, Photo, Query, Reveal, SectionTitle } from '@/components/ui'
import { useFinalists, useSponsors } from '@/lib/api'
import { useMeta } from '@/lib/app'
import { useContent } from '@/lib/content'
import { CATEGORIES } from '@/lib/domain'

export function Goals() {
  const { t } = useContent()
  useMeta('Objetivos', t('objetivos.texto'))
  const blocks: [LucideIcon, 1 | 2 | 3][] = [[Swords, 1], [TrendingUp, 2], [Globe, 3]]
  return <>
    <PageHead title={t('objetivos.titulo')} image={t('objetivos.imagen')} />
    <div className="page">
      <Reveal><p className="display max-w-5xl text-[clamp(2.5rem,8vw,5.5rem)]">{t('objetivos.texto')}</p></Reveal>
      <ul className="mt-14 border-t border-line md:mt-20">
        {blocks.map(([Icon, n]) => (
          <Reveal as="li" key={n}><article className="group grid gap-4 border-b border-line py-10 md:grid-cols-[88px_1fr_1.2fr] md:items-start md:gap-8 md:py-14">
            <span className="grid size-16 place-items-center rounded-full border border-line bg-card text-lime transition-colors duration-300 group-hover:bg-lime group-hover:text-black"><Icon className="size-7" strokeWidth={1.75} aria-hidden /></span>
            <h2 className="text-5xl md:text-6xl">{t(`objetivos.${n}.titulo`)}</h2>
            <p className="max-w-xl leading-relaxed text-[#cfcfcf] md:text-lg">{t(`objetivos.${n}.texto`)}</p>
          </article></Reveal>
        ))}
      </ul>
    </div>
  </>
}

export function Finals() {
  const { t, s } = useContent()
  const q = useFinalists()
  useMeta('Master Finals', t('finals.texto'))
  const steps: [LucideIcon, 1 | 2 | 3 | 4, number | null][] = [[CalendarDays, 1, s.events_count], [Medal, 2, null], [Users, 3, s.qualified_pairs], [Trophy, 4, null]]
  return (
    <>
      <section className="relative -mt-[calc(4rem+env(safe-area-inset-top))] overflow-hidden lg:-mt-20">
        <Photo src={t('finals.imagen')} alt="" eager sizes="100vw" className="hero-img absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/70 to-bg/25" />
        <div className="page relative flex min-h-[82dvh] flex-col justify-end pb-12 pt-32">
          <div aria-hidden className="hatch hero-item mb-5 h-3 w-24 text-lime" /><h1 className="hero-item text-[clamp(4.6rem,20vw,14rem)] leading-[.82]">{t('finals.titulo')}</h1>
          <p className="hero-item mt-5 max-w-3xl text-lg font-medium leading-relaxed md:text-2xl md:leading-snug" style={{ '--d': '120ms' } as never}>{t('finals.texto')}</p>
        </div>
      </section>
      <div className="page">
        <div className="mt-14"><SectionTitle>Cómo se llega</SectionTitle></div>
        <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {steps.map(([Icon, n, count], i) => (
            <Reveal as="li" key={n} delay={i * 110} className="relative flex">
              <div className={cx('relative w-full overflow-hidden rounded-card border p-6', n === 4 ? 'border-lime bg-lime text-black' : 'card')}>
                {n === 4 && <span aria-hidden className="hatch slant absolute inset-y-0 right-0 w-1/2 text-black/12" />}
                <div className={cx('flex h-20 items-center gap-3', n === 4 ? 'text-black' : 'text-lime')}><Icon className="size-10" strokeWidth={1.75} aria-hidden />{count !== null && <span className="num text-8xl"><Counter value={count} /></span>}</div>
                <h3 className="mt-5 text-3xl">{t(`finals.${n}.titulo`)}</h3><p className={cx('relative mt-2', n === 4 ? 'font-semibold' : 'text-muted')}>{t(`finals.${n}.texto`)}</p>
              </div>
              {i < 3 && <ArrowRight aria-hidden className="absolute -right-[25px] top-1/2 z-10 hidden size-8 -translate-y-1/2 rounded-full border border-line bg-bg p-1.5 text-lime lg:block" />}
            </Reveal>
          ))}
        </ol>
        <div className="mt-20"><SectionTitle>Parejas clasificadas</SectionTitle></div>
        <Query q={q}>{(data) => (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...CATEGORIES].reverse().map((c, i) => (
              <Reveal as="li" key={c.id} delay={(i % 3) * 70} className="flex"><section className="card w-full p-6">
                <h3 className="text-3xl">{c.label}</h3>
                {data[c.id]?.length ? (
                  <ol className="mt-4 divide-y divide-line">{data[c.id]!.map((p, k) => (
                    <li key={k} className="flex gap-4 py-3"><span className="num w-7 text-3xl text-lime">{k + 1}</span><span className="min-w-0 font-semibold leading-snug">{p.player1}<br />{p.player2}</span></li>))}</ol>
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
    <><PageHead title={t('patrocinadores.titulo')} text={t('patrocinadores.texto')} />
    <div className="page">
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
    </div></>
  )
}

export function Contact() {
  const { t } = useContent()
  const [open, setOpen] = useState(false)
  useMeta('Contacto', t('contacto.texto'))
  return (
    <><PageHead title={t('contacto.titulo')} />
    <div className="page">
      <section className="group relative overflow-hidden rounded-card border border-line">
        <Photo src={t('contacto.imagen')} alt="" eager className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/75 to-bg/30" />
        <div className="relative flex min-h-[480px] flex-col items-start justify-end gap-7 p-6 md:p-12">
          <p className="display max-w-4xl text-[clamp(2.4rem,7vw,5rem)]">{t('contacto.texto')}</p>
          <Button onClick={() => setOpen(true)}><Phone className="size-5" aria-hidden />Contáctanos</Button>
        </div>
      </section>
      <ContactModal open={open} onClose={() => setOpen(false)} />
    </div></>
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
    <><PageHead title={t('ajustes.titulo')} />
    <div className="page max-w-3xl">
      <Reveal><section className="card p-6 md:p-8">
        <h2 className="text-3xl">Redes sociales</h2><p className="mt-2 text-muted">{t('ajustes.texto')}</p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4"><Instagram className="size-11 text-lime" /><div><p className="text-sm text-muted">Instagram</p><p className="text-lg font-bold">{s.instagram_handle}</p></div></div>
          {s.instagram_url && <a className={btn()} href={s.instagram_url} target="_blank" rel="noopener noreferrer">Ver perfil</a>}
        </div>
      </section></Reveal>
      <Reveal delay={80}><section className="card mt-4 p-6 md:p-8">
        <h2 className="text-3xl">Información legal</h2>
        <ul className="mt-3 divide-y divide-line">
          {[['/aviso-legal', 'Aviso legal'], ['/privacidad', 'Política de privacidad'], ['/cookies', 'Política de cookies']].map(([to, l]) =>
            <li key={to}><Link to={to} className="flex min-h-13 items-center justify-between font-semibold hover:text-lime">{l}<ArrowRight className="size-5 text-lime" aria-hidden /></Link></li>)}
        </ul>
      </section></Reveal>
      <div className="mt-10 select-none text-center text-sm text-muted"><Logo className="mx-auto mb-3 h-16" /><span data-version onClick={tap} className="inline-block px-6 py-3">Versión {__VERSION__}</span></div>
    </div></>
  )
}

export function Legal({ page }: { page: 'aviso' | 'privacidad' | 'cookies' }) {
  const { t } = useContent()
  const title = { aviso: 'Aviso legal', privacidad: 'Política de privacidad', cookies: 'Política de cookies' }[page]
  useMeta(title)
  return (
    <><PageHead title={title} />
    <div className="page max-w-3xl">
      <div className="space-y-4 leading-relaxed text-[#d0d0d0]">
        {t(`legal.${page}`).split(/\n+/).filter(Boolean).map((l, i) => l.startsWith('## ') ? <h2 key={i} className="pt-7 text-3xl text-white">{l.slice(3)}</h2> : <p key={i}>{l}</p>)}
      </div>
    </div></>
  )
}

export function NotFound() {
  useMeta('Página no encontrada', undefined, true)
  return <div className="page pt-16"><h1 className="sr-only">Página no encontrada</h1><Empty icon={MessageCircle} title="Esta página no existe"><p>Puede que el enlace esté mal escrito.</p><Link to="/" className={btn('primary', 'mt-6')}>Volver al inicio</Link></Empty></div>
}
