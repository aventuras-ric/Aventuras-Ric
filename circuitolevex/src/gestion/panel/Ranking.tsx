import { ArrowDown, ArrowUp, GripVertical, Medal, Pencil, Plus, Trash2, Trophy } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button, Chips, cx, Empty, Field, Modal, Query } from '@/components/ui'
import { useContent } from '@/lib/content'
import { CATEGORIES, catLabel, type Category } from '@/lib/domain'
import { run, supabase } from '@/lib/supabase'
import { Head, IconBtn, must, orderPlayers, useAction, usePairs, usePlayers, useRankingConfig, useUi, type FinalPair, type Player, type RankingConfig } from './kit'

function PlayerForm({ player, category, count, onClose }: { player?: Player; category: Category; count: number; onClose: () => void }) {
  const { act, busy } = useAction('ranking')
  const [name, setName] = useState(player?.name ?? '')
  const [points, setPoints] = useState(String(player?.points ?? 0))
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const v = { name: name.trim().replace(/\s+/g, ' '), points: Number(points) }
    if (await act(() => player ? must(supabase.from('ranking_players').update(v).eq('id', player.id).select('id'))
      : must(supabase.from('ranking_players').insert({ ...v, category, manual_position: count + 1 }).select('id')))) onClose()
  }
  return <form onSubmit={submit} className="space-y-5">
    <Field label="Nombre y apellidos"><input required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></Field>
    <Field label="Puntos"><input required type="number" inputMode="numeric" min={0} max={10000000} step={1} value={points} onChange={(e) => setPoints(e.target.value)} /></Field>
    <Button type="submit" loading={busy} className="w-full">Guardar</Button>
  </form>
}

function RankingList({ config, players }: { config: RankingConfig; players: Player[] }) {
  const cat = config.category
  const { confirm } = useUi()
  const { act, busy } = useAction('ranking')
  const [form, setForm] = useState<Player | 'new'>()
  const [visible, setVisible] = useState(String(config.visible_count))
  const [drag, setDrag] = useState<number>()
  const list = orderPlayers(players, config)
  const manual = config.order_mode === 'manual'
  const saveOrder = (ids: string[], ok = 'Guardado') => act(() => run(supabase.rpc('admin_set_ranking_order', { p_category: cat, p_ids: ids })), ok)
  const move = (from: number, to: number) => { if (to < 0 || to >= list.length || from === to) return; const ids = list.map((p) => p.id); ids.splice(to, 0, ...ids.splice(from, 1)); saveOrder(ids) }
  return <>
    <section className="card mb-5 grid items-end gap-5 p-5 md:grid-cols-2">
      <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); act(() => must(supabase.from('ranking_config').update({ visible_count: Number(visible) }).eq('category', cat).select('category'))) }}>
        <Field label="Jugadores visibles en la web" className="flex-1"><input required type="number" inputMode="numeric" min={0} max={100000} value={visible} onChange={(e) => setVisible(e.target.value)} /></Field>
        <Button type="submit" variant="ghost" loading={busy} disabled={visible === String(config.visible_count)}>Guardar</Button>
      </form>
      <div><p className="mb-2 text-sm font-semibold">Orden</p><Chips label="Orden" value={config.order_mode} options={[{ id: 'puntos', label: 'Por puntos' }, { id: 'manual', label: 'Manual' }]}
        onChange={(m) => { if (m === config.order_mode || busy) return; if (m === 'manual') saveOrder(list.map((p) => p.id), 'Orden manual activado'); else act(() => must(supabase.from('ranking_config').update({ order_mode: 'puntos' }).eq('category', cat).select('category')), 'Orden por puntos activado') }} /></div>
    </section>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl">{catLabel(cat)} <span className="text-base font-semibold text-muted">({list.length})</span></h2><Button onClick={() => setForm('new')}><Plus className="size-5" aria-hidden />Añadir jugador</Button></div>
    {list.length ? <ol className="card divide-y divide-line">{list.map((p, i) => (
      <li key={p.id} draggable={manual} onDragStart={() => setDrag(i)} onDragOver={(e) => manual && e.preventDefault()} onDrop={() => { if (drag !== undefined) move(drag, i); setDrag(undefined) }} onDragEnd={() => setDrag(undefined)}
        className={cx('flex flex-wrap items-center gap-x-3 px-4 py-2', drag === i && 'opacity-40', i >= config.visible_count && 'bg-black/25')}>
        {manual && <GripVertical className="hidden size-5 cursor-grab text-muted lg:block" aria-hidden />}
        <span className="w-9 font-extrabold tabular-nums text-lime">{i + 1}</span>
        <span className="min-w-0 flex-1 basis-32 font-semibold leading-snug">{p.name}{i >= config.visible_count && <span className="block text-xs font-normal text-muted">No visible en la web</span>}</span>
        <span className="font-extrabold tabular-nums">{p.points.toLocaleString('es-ES')}</span>
        <span className="ml-auto flex">
          {manual && <><IconBtn label={`Subir a ${p.name}`} disabled={busy || !i} onClick={() => move(i, i - 1)}><ArrowUp className="size-5" /></IconBtn><IconBtn label={`Bajar a ${p.name}`} disabled={busy || i === list.length - 1} onClick={() => move(i, i + 1)}><ArrowDown className="size-5" /></IconBtn></>}
          <IconBtn label={`Editar a ${p.name}`} onClick={() => setForm(p)}><Pencil className="size-5" /></IconBtn>
          <IconBtn label={`Eliminar a ${p.name}`} danger disabled={busy} onClick={async () => { if (await confirm({ title: `Eliminar a ${p.name}`, text: `Se quitará del ranking de ${catLabel(cat)} junto con sus puntos.`, action: 'Eliminar', danger: true })) act(() => must(supabase.from('ranking_players').delete().eq('id', p.id).select('id')), 'Jugador eliminado') }}><Trash2 className="size-5" /></IconBtn>
        </span>
      </li>))}</ol> : <Empty icon={Medal} title="Sin jugadores">Añade el primero de esta categoría.</Empty>}
    <Modal open={!!form} onClose={() => setForm(undefined)} title={form === 'new' ? 'Añadir jugador' : 'Editar jugador'}><PlayerForm player={form === 'new' ? undefined : form} category={cat} count={list.length} onClose={() => setForm(undefined)} /></Modal>
  </>
}

export function RankingAdmin() {
  const [cat, setCat] = useState<Category>('masculino_bronce')
  const config = useRankingConfig(), players = usePlayers()
  return <>
    <Head title="Ranking" />
    <div className="mb-5"><Chips label="Categoría" value={cat} onChange={setCat} options={CATEGORIES} /></div>
    <Query q={config}>{(c) => <Query q={players}>{(p) => { const x = c.find((y) => y.category === cat); return x && <RankingList key={cat + x.visible_count} config={x} players={p} /> }}</Query>}</Query>
  </>
}

function PairForm({ pair, options, category, next, onClose }: { pair?: FinalPair; options: Player[]; category: Category; next: number; onClose: () => void }) {
  const { act, busy } = useAction('finals')
  const [a, setA] = useState(pair?.player1_id ?? ''), [b, setB] = useState(pair?.player2_id ?? '')
  const pts = (id: string) => options.find((p) => p.id === id)?.points ?? 0
  const opts = (other: string) => <><option value="">Elige un jugador</option>{options.filter((p) => p.id !== other).map((p) => <option key={p.id} value={p.id}>{p.name} ({p.points.toLocaleString('es-ES')})</option>)}</>
  return <form className="space-y-5" onSubmit={async (e) => {
    e.preventDefault()
    const v = { player1_id: a, player2_id: b }
    if (await act(() => pair ? must(supabase.from('final_pairs').update(v).eq('id', pair.id).select('id')) : must(supabase.from('final_pairs').insert({ ...v, category, position: next }).select('id')))) onClose()
  }}>
    <Field label="Jugador 1"><select required value={a} onChange={(e) => setA(e.target.value)}>{opts(b)}</select></Field>
    <Field label="Jugador 2"><select required value={b} onChange={(e) => setB(e.target.value)}>{opts(a)}</select></Field>
    <p className="rounded-2xl bg-black/30 p-4 text-muted">Suma de puntos: <strong className="text-xl text-white">{(pts(a) + pts(b)).toLocaleString('es-ES')}</strong></p>
    <Button type="submit" loading={busy} className="w-full">Guardar pareja</Button>
  </form>
}

export function Finals() {
  const { s } = useContent()
  const [cat, setCat] = useState<Category>('masculino_bronce')
  const [form, setForm] = useState<FinalPair | 'new'>()
  const config = useRankingConfig(), players = usePlayers(), pairs = usePairs()
  const { confirm } = useUi()
  const { act, busy } = useAction('finals')
  return <>
    <Head title="Master Finals" />
    <p className="mb-5 max-w-2xl text-muted">Forma las parejas con jugadores del ranking. La suma de puntos es orientativa: tú decides quién se clasifica y cuándo se publica.</p>
    <div className="mb-5"><Chips label="Categoría" value={cat} onChange={setCat} options={CATEGORIES} /></div>
    <Query q={config}>{(cs) => <Query q={players}>{(ps) => <Query q={pairs}>{(all) => {
      const c = cs.find((x) => x.category === cat)!
      const list = all.filter((p) => p.category === cat)
      const get = (id: string) => ps.find((p) => p.id === id)
      const used = new Set(list.filter((p) => p !== form).flatMap((p) => [p.player1_id, p.player2_id]))
      const free = orderPlayers(ps, c).filter((p) => !used.has(p.id))
      const swap = (i: number, j: number) => act(() => Promise.all(list.map((p, k) => ({ p, pos: k === i ? j : k === j ? i : k })).filter((x) => x.p.position !== x.pos).map((x) => must(supabase.from('final_pairs').update({ position: x.pos }).eq('id', x.p.id).select('id')))))
      return <>
        <section className="card mb-5 flex flex-wrap items-center justify-between gap-4 p-5">
          <div><h2 className="text-xl">{catLabel(cat)}</h2><p className="mt-1 text-sm text-muted">{list.length} de {s.qualified_pairs} parejas · {c.finals_published ? 'Publicadas' : 'Ocultas'}</p></div>
          <div className="flex flex-wrap gap-2">
            <Button variant={c.finals_published ? 'ghost' : 'primary'} disabled={busy || (!list.length && !c.finals_published)} onClick={async () => {
              if (!c.finals_published && list.length !== s.qualified_pairs && !(await confirm({ title: 'Publicar clasificados', action: 'Publicar igualmente', text: `Hay ${list.length} parejas y la configuración indica ${s.qualified_pairs}.` }))) return
              act(() => must(supabase.from('ranking_config').update({ finals_published: !c.finals_published }).eq('category', cat).select('category')), c.finals_published ? 'Clasificados ocultos' : 'Clasificados publicados')
            }}>{c.finals_published ? 'Ocultar clasificados' : 'Publicar clasificados'}</Button>
            <Button variant={c.finals_published ? 'primary' : 'ghost'} disabled={free.length < 2} onClick={() => setForm('new')}><Plus className="size-5" aria-hidden />Añadir pareja</Button>
          </div>
        </section>
        {list.length ? <ol className="card divide-y divide-line">{list.map((p, i) => { const a = get(p.player1_id), b = get(p.player2_id); return (
          <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3"><span className="w-7 font-extrabold text-lime">{i + 1}</span><span className="min-w-0 flex-1 basis-40 font-semibold leading-snug">{a?.name}<br />{b?.name}</span>
            <span className="text-right text-sm text-muted">Suma<br /><strong className="text-lg text-white">{((a?.points ?? 0) + (b?.points ?? 0)).toLocaleString('es-ES')}</strong></span>
            <span className="ml-auto flex"><IconBtn label="Subir pareja" disabled={busy || !i} onClick={() => swap(i, i - 1)}><ArrowUp className="size-5" /></IconBtn><IconBtn label="Bajar pareja" disabled={busy || i === list.length - 1} onClick={() => swap(i, i + 1)}><ArrowDown className="size-5" /></IconBtn>
              <IconBtn label="Editar pareja" onClick={() => setForm(p)}><Pencil className="size-5" /></IconBtn>
              <IconBtn label="Eliminar pareja" danger disabled={busy} onClick={async () => { if (await confirm({ title: 'Eliminar pareja clasificada', text: 'Los jugadores seguirán en el ranking.', action: 'Eliminar', danger: true })) act(() => must(supabase.from('final_pairs').delete().eq('id', p.id).select('id')), 'Pareja eliminada') }}><Trash2 className="size-5" /></IconBtn></span>
          </li>) })}</ol> : <Empty icon={Trophy} title="Sin parejas clasificadas">{free.length < 2 ? 'Añade primero jugadores al ranking de esta categoría.' : 'Añade la primera pareja.'}</Empty>}
        <Modal open={!!form} onClose={() => setForm(undefined)} title={form === 'new' ? 'Añadir pareja' : 'Editar pareja'}><PairForm pair={form === 'new' ? undefined : form} options={free} category={cat} next={Math.max(-1, ...list.map((p) => p.position)) + 1} onClose={() => setForm(undefined)} /></Modal>
      </>
    }}</Query>}</Query>}</Query>
  </>
}
