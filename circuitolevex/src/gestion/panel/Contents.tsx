import { ChevronDown, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Button, Field, Query } from '@/components/ui'
import { useFormGuard } from '@/lib/app'
import { DEFAULTS, type ContentKey } from '@/lib/content'
import { run, supabase } from '@/lib/supabase'
import { Head, ImageInput, useAction, useOverrides, useUi } from './kit'

const GROUPS: { title: string; keys: Partial<Record<ContentKey, string>> }[] = [
  { title: 'Portada', keys: { 'hero.imagen': 'Imagen de portada', 'hero.eslogan': 'Eslogan', 'hero.boton': 'Texto del botón' } },
  { title: 'Objetivos', keys: { 'objetivos.titulo': 'Título', 'objetivos.texto': 'Texto principal', 'objetivos.imagen': 'Imagen', 'objetivos.1.titulo': 'Bloque 1: título', 'objetivos.1.texto': 'Bloque 1: texto', 'objetivos.2.titulo': 'Bloque 2: título', 'objetivos.2.texto': 'Bloque 2: texto', 'objetivos.3.titulo': 'Bloque 3: título', 'objetivos.3.texto': 'Bloque 3: texto' } },
  { title: 'Torneos', keys: { 'torneos.titulo': 'Título', 'torneos.texto': 'Texto', 'torneos.imagen': 'Imagen para los clubes sin foto', 'torneos.pago': 'Aviso sobre el pago' } },
  { title: 'Master Finals', keys: { 'finals.titulo': 'Título', 'finals.texto': 'Texto principal', 'finals.imagen': 'Imagen', 'finals.1.titulo': 'Paso 1: título', 'finals.1.texto': 'Paso 1: texto', 'finals.2.titulo': 'Paso 2: título', 'finals.2.texto': 'Paso 2: texto', 'finals.3.titulo': 'Paso 3: título', 'finals.3.texto': 'Paso 3: texto', 'finals.4.titulo': 'Paso 4: título', 'finals.4.texto': 'Paso 4: texto' } },
  { title: 'Ranking', keys: { 'ranking.titulo': 'Título', 'ranking.texto': 'Texto', 'ranking.imagen': 'Imagen', 'ranking.vacio': 'Mensaje cuando no hay jugadores' } },
  { title: 'Jugadores', keys: { 'jugadores.titulo': 'Título', 'jugadores.texto': 'Texto', 'jugadores.imagen': 'Imagen', 'jugadores.vacio': 'Mensaje cuando no hay perfiles' } },
  { title: 'Reseñas', keys: { 'resenas.titulo': 'Título', 'resenas.texto': 'Texto', 'resenas.imagen': 'Imagen', 'resenas.vacio': 'Mensaje cuando no hay reseñas', 'resenas.aviso': 'Aviso de reseñas no verificadas' } },
  { title: 'Patrocinadores', keys: { 'patrocinadores.titulo': 'Título', 'patrocinadores.texto': 'Texto' } },
  { title: 'Contacto y ajustes', keys: { 'contacto.titulo': 'Contacto: título', 'contacto.texto': 'Contacto: texto', 'contacto.imagen': 'Contacto: imagen', 'ajustes.titulo': 'Ajustes: título', 'ajustes.texto': 'Ajustes: texto' } },
  { title: 'Textos legales', keys: { 'legal.aviso': 'Aviso legal', 'legal.privacidad': 'Política de privacidad', 'legal.cookies': 'Política de cookies' } },
]

function Group({ title, keys, saved }: { title: string; keys: Partial<Record<ContentKey, string>>; saved: Record<string, string> }) {
  const { act, busy } = useAction('site')
  const [draft, setDraft] = useState<Partial<Record<ContentKey, string>>>({})
  const list = Object.keys(keys) as ContentKey[]
  const now = (k: ContentKey) => saved[k] ?? DEFAULTS[k]
  const changed = list.filter((k) => draft[k] !== undefined && draft[k] !== now(k))
  useFormGuard(changed.length > 0)
  const save = async () => {
    const back = changed.filter((k) => draft[k] === DEFAULTS[k]), put = changed.filter((k) => draft[k] !== DEFAULTS[k])
    if (await act(async () => {
      if (put.length) await run(supabase.from('site_content').upsert(put.map((key) => ({ key, value: draft[key]!, updated_at: new Date().toISOString() }))).select('key'))
      if (back.length) await run(supabase.from('site_content').delete().in('key', back).select('key'))
    })) setTimeout(() => setDraft({}), 700)
  }
  return (
    <details className="card group">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 px-5 text-lg font-bold">{title}<span className="flex items-center gap-3">{changed.length > 0 && <span className="text-sm text-lime">Sin guardar</span>}<ChevronDown className="size-5 transition-transform group-open:rotate-180" aria-hidden /></span></summary>
      <div className="space-y-6 border-t border-line p-5">
        {list.map((k) => {
          const value = draft[k] ?? now(k), set = (v: string) => setDraft({ ...draft, [k]: v })
          if (k.endsWith('.imagen')) return <ImageInput key={k} label={keys[k]!} value={value === DEFAULTS[k] ? null : value} fallback={DEFAULTS[k] || '/img/club-1.webp'} onChange={(v) => set(v ?? DEFAULTS[k])} />
          const long = DEFAULTS[k].length > 70
          return <Field key={k} label={keys[k]!} hint={/\{\w+\}/.test(DEFAULTS[k]) ? `Se rellenan solos desde Configuración: ${[...new Set(DEFAULTS[k].match(/\{\w+\}/g))].join(', ')}` : undefined}>
            {long ? <textarea rows={k.startsWith('legal') ? 16 : 3} maxLength={30000} value={value} onChange={(e) => set(e.target.value)} /> : <input maxLength={300} value={value} onChange={(e) => set(e.target.value)} />}</Field>
        })}
        <Button onClick={save} loading={busy} disabled={!changed.length}>Guardar cambios</Button>
      </div>
    </details>
  )
}

export function Contents() {
  const q = useOverrides()
  const { confirm } = useUi()
  const { act, busy } = useAction('site')
  const [version, setVersion] = useState(0)
  const restore = async () => {
    if (await confirm({ title: 'Restaurar textos e imágenes', danger: true, action: 'Restaurar', text: 'Todos los textos e imágenes de las secciones volverán a ser los originales. No cambian los torneos, las inscripciones, el ranking, los cuadros, las reseñas, los patrocinadores, las finanzas ni la configuración.' }))
      if (await act(() => run(supabase.from('site_content').delete().neq('key', '').select('key')), 'Textos e imágenes restaurados')) setVersion(version + 1)
  }
  return <>
    <Head title="Textos e imágenes"><Button variant="danger" loading={busy} onClick={restore}><RotateCcw className="size-5" aria-hidden />Restaurar originales</Button></Head>
    <Query q={q}>{(saved) => <div key={version} className="space-y-3">{GROUPS.map((g) => <Group key={g.title} {...g} saved={saved} />)}</div>}</Query>
  </>
}
