// Pruebas de servidor contra un Supabase LOCAL recién reiniciado (supabase db reset).
// Variables: SUPABASE_URL, ANON_KEY, SERVICE_KEY
import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'

const { SUPABASE_URL: URL, ANON_KEY, SERVICE_KEY } = process.env
if (!/127\.0\.0\.1|localhost/.test(URL ?? '')) throw new Error('Estas pruebas solo se ejecutan contra un Supabase local')
const opts = { auth: { persistSession: false, autoRefreshToken: false } }
let ip = 0
const visitor = () => createClient(URL, ANON_KEY, { ...opts, global: { headers: { 'cf-connecting-ip': `10.0.0.${++ip}` } } })
const service = createClient(URL, SERVICE_KEY, opts)
const anon = visitor()
const admin = createClient(URL, ANON_KEY, opts)
const outsider = createClient(URL, ANON_KEY, opts)
const pass = 'Prueba-' + randomUUID()
const ok = ({ data, error }) => { assert.equal(error, null, error?.message); return data }
const fails = ({ error }, code) => { assert.ok(error, 'debía fallar'); if (code) assert.match(error.message, new RegExp(code)) }
const letters = 'abcdefghijklmnopqrstuvwxyz'
const nm = (n) => letters[Math.floor(n / 26) % 26] + letters[n % 26]
const reg = (t, category, n, extra = {}) => ({
  p_tournament: t, p_category: category, p_player1: `Uno ${nm(n)}`, p_player2: `Dos ${nm(n)}`,
  p_phone: '600 000 000', p_email: 'a@b.es', p_privacy: true, ...extra,
})
const TABLES = ['site_settings', 'site_content', 'tournaments', 'tournament_categories', 'registrations', 'ranking_config',
  'ranking_players', 'final_pairs', 'brackets', 'bracket_entries', 'matches', 'finance_movements', 'reviews', 'sponsors', 'staff_signals']
let ts

test.before(async () => {
  for (const [c, email] of [[admin, 'jefe@test.es'], [outsider, 'otro@test.es']]) {
    const password = ok(await service.rpc('session_key', { p_email: email, p_password: pass }))
    await service.auth.admin.createUser({ email, password, email_confirm: true })
    if (c === admin) ok(await service.rpc('grant_admin', { p_email: email }))
    ok(await c.auth.signInWithPassword({ email, password }))
  }
  ts = ok(await anon.rpc('get_tournaments'))
})

test('datos iniciales públicos', async () => {
  assert.equal(ts.length, 8)
  assert.equal(ts[0].categories.length, 7)
  assert.equal(ts[0].categories[0].places_left, 16)
  const site = ok(await anon.rpc('get_site'))
  assert.equal(site.settings.season, 2027)
  assert.ok(!Object.keys(site.settings).some((k) => k.startsWith('default_')))
})

test('un visitante o un usuario sin permisos no accede a ninguna tabla ni operación', async () => {
  for (const t of TABLES) {
    fails(await anon.from(t).select('*').limit(1), 'permission denied')
    assert.deepEqual(ok(await outsider.from(t).select('*').limit(1)), [], t)
    assert.ok((await anon.from(t).delete().not('ctid', 'is', null)).error, t)
  }
  fails(await anon.from('registrations').insert({}))
  fails(await anon.from('reviews').insert({ first_name: 'a', last_name: 'b', rating: 5, comment: 'x' }))
  fails(await outsider.from('site_content').insert({ key: 'x', value: 'y' }))
  assert.equal(ok(await outsider.rpc('is_admin')), false)
  for (const c of [anon, outsider]) {
    fails(await c.rpc('admin_finance_summary'))
    fails(await c.rpc('admin_generate_bracket', { p_tournament: ts[0].id, p_category: 'masculino_oro' }))
    fails(await c.rpc('admin_save_tournament', { p: { club: 'x' } }))
    fails(await c.rpc('admin_duplicate_tournament', { p_id: ts[0].id }))
    fails(await c.rpc('admin_set_winner', { p_match: ts[0].id, p_winner: 1 }))
    fails(await c.rpc('grant_admin', { p_email: 'otro@test.es' }))
    assert.ok((await c.storage.from('media').upload(`${randomUUID()}.png`, new Blob(['x'], { type: 'image/png' }))).error)
  }
  fails(await anon.auth.signUp({ email: 'nuevo@test.es', password: pass }))
})

test('la descripción de la API no revela la gestión a un visitante', async () => {
  const txt = await (await fetch(`${URL}/rest/v1/`, { headers: { apikey: ANON_KEY } })).text()
  assert.doesNotMatch(txt, /admin|finance|registrations"|internal_note|final_pairs/)
})

test('inscripciones: validación, duplicados, plazas y envíos simultáneos', async () => {
  const [a, , , d] = ts
  fails(await visitor().rpc('submit_registration', reg(d.id, 'masculino_oro', 1)), 'tournament_closed')
  fails(await visitor().rpc('submit_registration', reg(randomUUID(), 'masculino_oro', 1)), 'tournament_not_found')
  fails(await visitor().rpc('submit_registration', reg(a.id, 'masculino_oro', 1, { p_privacy: false })), 'privacy_required')
  fails(await visitor().rpc('submit_registration', reg(a.id, 'masculino_oro', 1, { p_email: 'mal' })), 'invalid_email')
  fails(await visitor().rpc('submit_registration', reg(a.id, 'masculino_oro', 1, { p_phone: '123' })), 'invalid_phone')
  fails(await visitor().rpc('submit_registration', reg(a.id, 'masculino_oro', 1, { p_player1: 'Solo' })), 'invalid_name')
  fails(await visitor().rpc('submit_registration', reg(a.id, 'masculino_oro', 1, { p_website: 'spam' })), 'rejected')
  const r = ok(await visitor().rpc('submit_registration', reg(a.id, 'masculino_oro', 1, { p_player1: 'José  Pérez' })))
  assert.equal(r.club, a.club); assert.equal(r.start_time, '16:00'); assert.equal(r.price_cents, 2500)
  fails(await visitor().rpc('submit_registration', reg(a.id, 'masculino_oro', 2, { p_player2: 'jose perez' })), 'duplicate_registration')
  ok(await visitor().rpc('submit_registration', reg(a.id, 'masculino_plata', 2, { p_player2: 'jose perez' })))

  const res = await Promise.all(Array.from({ length: 24 }, (_, i) => visitor().rpc('submit_registration', reg(a.id, 'femenino_oro', i + 10))))
  assert.equal(res.filter((x) => !x.error).length, 16)
  assert.ok(res.filter((x) => x.error).every((x) => x.error.message === 'category_full'))
  const now = ok(await anon.rpc('get_tournaments'))[0]
  assert.equal(now.categories.find((c) => c.category === 'femenino_oro').places_left, 0)

  const rows = ok(await admin.from('registrations').select('*').eq('tournament_id', a.id).eq('category', 'femenino_oro'))
  assert.equal(rows.length, 16)
  ok(await admin.from('registrations').update({ status: 'cancelada' }).eq('id', rows[0].id).select().single())
  ok(await visitor().rpc('submit_registration', reg(a.id, 'femenino_oro', 60)))
  fails(await admin.from('registrations').update({ status: 'activa' }).eq('id', rows[0].id).select().single(), 'category_full')
  assert.equal(ok(await admin.from('registrations').select('status').eq('id', rows[0].id).single()).status, 'cancelada')
})

test('reducir plazas no borra inscripciones y cambiar el precio no altera las anteriores', async () => {
  const t = ok(await admin.from('tournaments').select('*, categories:tournament_categories(*)').eq('id', ts[0].id).single())
  ok(await admin.rpc('admin_save_tournament', { p: { ...t, price_cents: 9900, price_type: 'jugador',
    categories: t.categories.map((c) => c.category === 'femenino_oro' ? { ...c, capacity: 4 } : c) } }))
  const rows = ok(await admin.from('registrations').select('*').eq('tournament_id', t.id).eq('category', 'femenino_oro').eq('status', 'activa'))
  assert.equal(rows.length, 16)
  assert.ok(rows.every((r) => r.price_cents === 2500 && r.price_type === 'pareja'))
  ok(await admin.from('registrations').update({ phone: '611 111 111' }).eq('id', rows[0].id).select().single())
})

test('límite de envíos por conexión', async () => {
  const v = visitor()
  const res = []
  for (let i = 0; i < 21; i++) res.push(await v.rpc('submit_registration', reg(ts[1].id, i < 12 ? 'masculino_oro' : 'masculino_plata', i)))
  assert.ok(res.slice(0, 20).every((r) => !r.error))
  fails(res[20], 'rate_limited')
})

test('cuadros con 2, 5, 8, 13, 16 y 33 parejas', async () => {
  const sizes = { 2: 'masculino_bronce', 5: 'masculino_plata', 8: 'masculino_oro', 13: 'masculino_diamante', 16: 'femenino_plata', 33: 'femenino_oro' }
  const base = ok(await admin.from('tournaments').select('*').eq('id', ts[2].id).single())
  const t = ok(await admin.rpc('admin_save_tournament', { p: { ...base, id: '', club: 'Cuadros', categories:
    [...Object.values(sizes), 'femenino_diamante'].map((category) => ({ category, capacity: 40, start_time: '09:00' })) } }))
  for (const [n, category] of Object.entries(sizes)) {
    ok(await admin.from('registrations').insert(Array.from({ length: +n }, (_, i) => ({ tournament_id: t, category, player1: `Uno ${nm(i)}`,
      player2: `Dos ${nm(i)}`, phone: '600000000', email: 'a@b.es', price_cents: 0, price_type: 'pareja', source: 'manual' }))))
    const id = ok(await admin.rpc('admin_generate_bracket', { p_tournament: t, p_category: category }))
    const get = async () => ok(await admin.from('matches').select('*').eq('bracket_id', id).order('round').order('slot'))
    let m = await get()
    const size = 2 ** Math.ceil(Math.log2(n))
    const first = m.filter((x) => x.round === 1)
    assert.equal(m.length, size - 1)
    assert.equal(first.filter((x) => x.is_bye).length, size - n)
    assert.ok(first.every((x) => x.entry1_id || x.entry2_id), 'sin dos BYE')
    assert.equal(new Set(first.flatMap((x) => [x.entry1_id, x.entry2_id]).filter(Boolean)).size, +n)
    const rounds = Math.log2(size)
    for (let r = 1; r <= rounds; r++) {
      for (const x of (m = await get()).filter((x) => x.round === r && !x.is_bye)) {
        assert.ok(x.entry1_id && x.entry2_id, `n=${n} ronda ${r}`)
        assert.ok(ok(await admin.rpc('admin_set_winner', { p_match: x.id, p_winner: 1 + (x.slot % 2) })).ok)
      }
    }
    m = await get()
    for (const x of m.filter((x) => x.round < rounds)) {
      const next = m.find((y) => y.round === x.round + 1 && y.slot === Math.floor(x.slot / 2))
      assert.equal(x.slot % 2 ? next.entry2_id : next.entry1_id, x.winner === 1 ? x.entry1_id : x.entry2_id)
    }
    // Corregir un ganador de primera ronda
    const fix = m.find((x) => x.round === 1 && !x.is_bye)
    const other = 3 - fix.winner
    if (n > 2) {
      const warn = ok(await admin.rpc('admin_set_winner', { p_match: fix.id, p_winner: other }))
      assert.equal(warn.ok, false); assert.ok(warn.affected >= 1)
      assert.deepEqual(await get(), m, 'sin confirmar no cambia nada')
    }
    ok(await admin.rpc('admin_set_winner', { p_match: fix.id, p_winner: other, p_confirm: true }))
    const after = await get()
    if (n > 2) {
      const next = after.find((y) => y.round === 2 && y.slot === Math.floor(fix.slot / 2))
      assert.equal(fix.slot % 2 ? next.entry2_id : next.entry1_id, other === 1 ? fix.entry1_id : fix.entry2_id)
      assert.equal(next.winner, null)
      const ids = (x) => [x.entry1_id, x.entry2_id].filter(Boolean)
      for (const x of after.filter((x) => x.round > 1)) for (const e of ids(x))
        assert.ok(after.some((p) => p.round === x.round - 1 && (p.winner === 1 ? p.entry1_id : p.winner === 2 ? p.entry2_id : null) === e), 'nadie avanza sin ganar')
    }
  }
  fails(await admin.rpc('admin_generate_bracket', { p_tournament: t, p_category: 'femenino_diamante' }), 'not_enough_pairs')
  fails(await admin.rpc('admin_generate_bracket', { p_tournament: t, p_category: 'masculino_oro' }), 'bracket_exists')

  // Intercambios con BYE
  const id = ok(await admin.rpc('admin_generate_bracket', { p_tournament: t, p_category: 'masculino_diamante', p_replace: true }))
  const f = ok(await admin.from('matches').select('*').eq('bracket_id', id).eq('round', 1).order('slot'))
  const bye = f.filter((x) => x.is_bye), full = f.filter((x) => !x.is_bye)
  fails(await admin.rpc('admin_swap_positions', { p_match_a: bye[0].id, p_side_a: 1, p_match_b: bye[1].id, p_side_b: 2, p_confirm: true }), 'double_bye')
  assert.ok(ok(await admin.rpc('admin_swap_positions', { p_match_a: bye[0].id, p_side_a: 2, p_match_b: full[0].id, p_side_b: 1 })).ok)
  const g = ok(await admin.from('matches').select('*').eq('bracket_id', id).order('round').order('slot'))
  const now = g.find((x) => x.id === full[0].id), was = g.find((x) => x.id === bye[0].id)
  assert.ok(now.is_bye && now.winner === 2 && !was.is_bye && was.winner === null && was.entry2_id === full[0].entry1_id)
  const next = g.find((x) => x.round === 2 && x.slot === Math.floor(now.slot / 2))
  assert.equal(now.slot % 2 ? next.entry2_id : next.entry1_id, full[0].entry2_id)
  const wasNext = g.find((x) => x.round === 2 && x.slot === Math.floor(was.slot / 2))
  assert.equal(was.slot % 2 ? wasNext.entry2_id : wasNext.entry1_id, null)

  // Publicación
  assert.deepEqual(ok(await anon.rpc('get_brackets', { p_tournament: t })), {})
  ok(await admin.from('brackets').update({ published: true }).eq('id', id).select().single())
  const pub = ok(await anon.rpc('get_brackets', { p_tournament: t }))
  assert.deepEqual(Object.keys(pub), ['masculino_diamante'])
  assert.doesNotMatch(JSON.stringify(pub), /600000000|a@b\.es|registration|_id/)
  fails(await admin.from('matches').update({ winner: 1 }).eq('id', f[0].id).select().single())
})

test('fase de grupos: reparto, todos contra todos y fase final', async () => {
  const base = ok(await admin.from('tournaments').select('*').eq('id', ts[2].id).single())
  const cats = ['masculino_bronce', 'masculino_plata', 'masculino_oro']
  const t = ok(await admin.rpc('admin_save_tournament', { p: { ...base, id: '', club: 'Grupos', categories: cats.map((category) => ({ category, capacity: 64, start_time: '09:00' })) } }))
  const fill = async (category, n) => ok(await admin.from('registrations').insert(Array.from({ length: n }, (_, i) => ({ tournament_id: t, category, player1: `Uno ${nm(i)}`,
    player2: `Dos ${nm(i)}`, phone: '600000000', email: 'a@b.es', price_cents: 0, price_type: 'pareja', source: 'manual' }))))
  const gen = (p_category, p_format, p_groups, p_qualifiers) => admin.rpc('admin_generate_bracket', { p_tournament: t, p_category, p_replace: true, p_format, p_groups, p_qualifiers })
  await fill(cats[0], 13); await fill(cats[1], 6); await fill(cats[2], 5)
  fails(await gen(cats[0], 'grupos', 7, 0), 'invalid_groups')
  fails(await gen(cats[0], 'grupos_eliminatoria', 4, 4), 'invalid_qualifiers')

  for (const [category, n, groups, q] of [[cats[0], 13, 4, 2], [cats[1], 6, 3, 2], [cats[1], 6, 2, 2], [cats[2], 5, 1, 2], [cats[0], 13, 3, 3]]) {
    const id = ok(await gen(category, 'grupos_eliminatoria', groups, q))
    const e = ok(await admin.from('bracket_entries').select('*').eq('bracket_id', id))
    const m = ok(await admin.from('matches').select('*').eq('bracket_id', id))
    const by = Array.from({ length: groups }, (_, g) => e.filter((x) => x.group_no === g + 1))
    assert.ok(Math.max(...by.map((x) => x.length)) - Math.min(...by.map((x) => x.length)) <= 1)
    assert.equal(e.length, n)
    for (const [g, team] of by.entries()) {
      const own = m.filter((x) => x.group_no === g + 1)
      assert.equal(own.length, team.length * (team.length - 1) / 2)
      assert.equal(new Set(own.map((x) => [x.entry1_id, x.entry2_id].sort().join())).size, own.length, 'nadie repite rival')
      for (const d of new Set(own.map((x) => x.matchday))) {
        const ids = own.filter((x) => x.matchday === d).flatMap((x) => [x.entry1_id, x.entry2_id])
        assert.equal(new Set(ids).size, ids.length, 'un partido por jornada')
      }
    }
    assert.ok(ok(await admin.rpc('admin_set_winner', { p_match: m[0].id, p_winner: 2 })).ok)
    const seeds = Array.from({ length: q }, (_, k) => by.map((x) => x[k].id)).flat()
    ok(await admin.rpc('admin_generate_final', { p_bracket: id, p_entries: seeds }))
    fails(await admin.rpc('admin_generate_final', { p_bracket: id, p_entries: seeds }), 'bracket_exists')
    const f = ok(await admin.from('matches').select('*').eq('bracket_id', id).eq('round', 1))
    assert.equal(f.flatMap((x) => [x.entry1_id, x.entry2_id]).filter(Boolean).length, groups * q)
    const grp = (i) => e.find((x) => x.id === i)?.group_no
    if (groups > 1) assert.ok(f.every((x) => !x.entry2_id || grp(x.entry1_id) !== grp(x.entry2_id)), `sin rivales del mismo grupo (${groups}x${q})`)
    assert.equal(ok(await admin.from('matches').select('id').eq('bracket_id', id).eq('round', 0).eq('winner', 2)).length, 1, 'los grupos se conservan')
  }

  // Publicación por fases y cambio de grupo
  const id = ok(await gen(cats[1], 'grupos_eliminatoria', 2, 2))
  const e = ok(await admin.from('bracket_entries').select('*').eq('bracket_id', id))
  const a = e.find((x) => x.group_no === 1), b = e.find((x) => x.group_no === 2)
  const ma = ok(await admin.from('matches').select('*').eq('bracket_id', id).or(`entry1_id.eq.${a.id},entry2_id.eq.${a.id}`))
  ok(await admin.rpc('admin_set_winner', { p_match: ma[0].id, p_winner: 1 }))
  assert.equal(ok(await admin.rpc('admin_swap_groups', { p_entry_a: a.id, p_entry_b: b.id })).affected, 1)
  assert.ok(ok(await admin.rpc('admin_swap_groups', { p_entry_a: a.id, p_entry_b: b.id, p_confirm: true })).ok)
  const mm = ok(await admin.from('matches').select('*').eq('bracket_id', id)), ee = ok(await admin.from('bracket_entries').select('*').eq('bracket_id', id))
  assert.ok(mm.every((x) => ee.find((y) => y.id === x.entry1_id).group_no === x.group_no && ee.find((y) => y.id === x.entry2_id).group_no === x.group_no))
  ok(await admin.rpc('admin_set_group_order', { p_bracket: id, p_group: 1, p_entries: ee.filter((x) => x.group_no === 1).map((x) => x.id) }))
  ok(await admin.rpc('admin_generate_final', { p_bracket: id, p_entries: ee.map((x) => x.id) }))
  const pub = async () => ok(await anon.rpc('get_brackets', { p_tournament: t }))[cats[1]]
  assert.equal(await pub(), undefined)
  ok(await admin.from('brackets').update({ published: true }).eq('id', id).select().single())
  let p = await pub()
  assert.equal(p.size, 0); assert.ok(p.matches.every((x) => x.round === 0), 'la fase final sigue oculta'); assert.equal(p.entries.length, 6)
  ok(await admin.from('brackets').update({ final_published: true }).eq('id', id).select().single())
  p = await pub()
  assert.equal(p.size, 8); assert.ok(p.matches.some((x) => x.round === 3))
  for (const f of ['admin_generate_final', 'admin_swap_groups', 'admin_set_group_order']) fails(await anon.rpc(f, f === 'admin_swap_groups' ? { p_entry_a: a.id, p_entry_b: b.id } : f === 'admin_generate_final' ? { p_bracket: id, p_entries: [] } : { p_bracket: id, p_group: 1, p_entries: [] }))
})

test('portada y perfiles: solo datos publicados, bien contados', async () => {
  const base = ok(await admin.from('tournaments').select('*').eq('id', ts[2].id).single())
  const t = ok(await admin.rpc('admin_save_tournament', { p: { ...base, id: '', club: 'Perfiles', prizes: 'Trofeo', categories: [{ category: 'masculino_diamante', capacity: 8, start_time: '09:00' }] } }))
  ok(await admin.from('registrations').insert(['Ana', 'Bea', 'Cruz', 'Dora'].map((n) => ({ tournament_id: t, category: 'masculino_diamante', player1: `${n} Perfil`, player2: `${n} Pareja`, phone: '600000000', email: 'a@b.es', price_cents: 0, price_type: 'pareja', source: 'manual' }))))
  const id = ok(await admin.rpc('admin_generate_bracket', { p_tournament: t, p_category: 'masculino_diamante' }))
  const m = ok(await admin.from('matches').select('*').eq('bracket_id', id).eq('round', 1).order('slot'))
  ok(await admin.rpc('admin_set_winner', { p_match: m[0].id, p_winner: 1 }))
  ok(await admin.from('matches').update({ score: '6-4 6-3' }).eq('id', m[0].id).select('id').single())
  const pub = ok(await anon.rpc('get_tournaments')).find((x) => x.id === t)
  assert.equal(pub.pairs, 4); assert.equal(pub.categories[0].pairs, 4); assert.equal(pub.prizes, 'Trofeo')
  const mine = async () => ok(await anon.rpc('get_players')).filter((p) => / Perfil$/.test(p.name))
  assert.deepEqual(await mine(), [], 'sin publicar no hay perfiles')
  assert.ok(!JSON.stringify(ok(await anon.rpc('get_home'))).includes('Perfil'))
  assert.equal((await anon.rpc('get_player', { p_key: 'ana perfil' })).data, null)
  ok(await admin.from('brackets').update({ published: true }).eq('id', id).select('id').single())
  assert.equal((await mine()).length, 4)
  assert.deepEqual((await mine()).map((p) => [p.wins, p.losses].join()).sort(), ['0,0', '0,0', '0,1', '1,0'])
  const home = ok(await anon.rpc('get_home'))
  const r = home.results[0]
  assert.equal(r.club, 'Perfiles'); assert.equal(r.score, '6-4 6-3'); assert.ok(home.results.every((x) => x.winner)); assert.ok(home.upcoming.every((x) => !x.winner))
  const winner = ok(await anon.rpc('get_player', { p_key: r.pair1[0].toLowerCase() }))
  assert.equal(winner.wins, 1); assert.equal(winner.history.length, 1); assert.equal(winner.history[0].partner, r.pair1[1])
  assert.ok(winner.matches.length >= 1)
  assert.doesNotMatch(JSON.stringify([home, winner, ok(await anon.rpc('get_players'))]), /600000000|a@b\.es/)
  // Evolución: hoy se compara con la clasificación guardada antes del primer cambio
  const three = ok(await admin.from('ranking_players').insert(['Ana Perfil', 'Bea Perfil', 'Cruz Perfil'].map((name, i) => ({ category: 'masculino_diamante', name, points: 30 - i * 10 }))).select())
  const rank = async () => ok(await anon.rpc('get_ranking', { p_category: 'masculino_diamante' }))
  assert.ok((await rank()).every((x) => x.change === null && !x.has_history))
  assert.equal((await rank()).reduce((n, x) => n + x.wins + x.losses, 0) <= 2, true)
  ok(await admin.from('ranking_players').delete().in('id', three.map((x) => x.id)).select())
})

test('ranking: visibles, orden y clasificados', async () => {
  const p = ok(await admin.from('ranking_players').insert(Array.from({ length: 14 }, (_, i) => ({ category: 'masculino_oro', name: `Jugador ${nm(i)}`, points: i * 10 }))).select())
  let r = ok(await anon.rpc('get_ranking', { p_category: 'masculino_oro' }))
  assert.equal(r.length, 10); assert.equal(r[0].points, 130)
  assert.deepEqual(Object.keys(r[0]).sort(), ['change', 'has_history', 'is_new', 'key', 'losses', 'name', 'points', 'position', 'wins'])
  ok(await admin.from('ranking_config').update({ visible_count: 3 }).eq('category', 'masculino_oro').select().single())
  ok(await admin.rpc('admin_set_ranking_order', { p_category: 'masculino_oro', p_ids: p.map((x) => x.id) }))
  r = ok(await anon.rpc('get_ranking', { p_category: 'masculino_oro' }))
  assert.deepEqual(r.map((x) => x.points), [0, 10, 20])
  const pair = (a, b) => admin.from('final_pairs').insert({ category: 'masculino_oro', player1_id: a.id, player2_id: b.id })
  ok(await pair(p[0], p[1]))
  fails(await pair(p[2], p[1]), 'player_already_paired')
  assert.deepEqual(ok(await anon.rpc('get_finalists')), {})
  ok(await admin.from('ranking_config').update({ finals_published: true }).eq('category', 'masculino_oro').select().single())
  assert.deepEqual(ok(await anon.rpc('get_finalists')), { masculino_oro: [{ player1: p[0].name, player2: p[1].name }] })
})

test('finanzas cuadran al añadir, editar y eliminar', async () => {
  const sum = async (id) => ok(await admin.rpc('admin_finance_summary')).find((x) => x.tournament_id === id)
  const t = ts[0].id
  const rows = ok(await admin.from('registrations').select('id').eq('tournament_id', t).eq('category', 'femenino_oro').eq('status', 'activa').limit(3))
  ok(await admin.from('registrations').update({ payment: 'pagada' }).in('id', rows.map((x) => x.id)).select())
  const j = ok(await admin.from('registrations').insert({ tournament_id: t, category: 'masculino_diamante', player1: 'Pa Ga', player2: 'Do Ble', phone: '600000000', email: 'a@b.es', price_cents: 0, price_type: 'pareja', payment: 'pagada', source: 'manual' }).select().single())
  assert.equal(j.price_cents, 9900) // precio nuevo, por jugador
  let s = await sum(t)
  assert.equal(s.registration_income, 3 * 2500 + 9900 * 2)
  assert.equal(s.pending_income, 2500 * (13 + 2))
  const g = ok(await admin.from('finance_movements').insert({ tournament_id: t, type: 'gasto', category: 'Pistas', concept: 'Alquiler', amount_cents: 5000 }).select().single())
  assert.equal((await sum(t)).expenses, 5000)
  ok(await admin.from('finance_movements').update({ amount_cents: 7000 }).eq('id', g.id).select().single())
  assert.equal((await sum(t)).expenses, 7000)
  ok(await admin.from('finance_movements').delete().eq('id', g.id).select().single())
  assert.equal((await sum(t)).expenses, 0)
  ok(await admin.from('registrations').update({ status: 'cancelada' }).eq('id', j.id).select().single())
  assert.equal((await sum(t)).registration_income, 7500)
})

test('reseñas: solo se publican las aprobadas, media real, antispam y sin edición', async () => {
  const v = visitor()
  const send = (o = {}) => v.rpc('submit_review', { p_first_name: 'Ana', p_last_name: 'Gil', p_rating: 5, p_comment: 'Muy bien', p_device: 'd1', ...o })
  fails(await send({ p_website: 'x' }), 'rejected')
  fails(await send({ p_rating: 6 }), 'invalid_rating')
  fails(await send({ p_comment: 'x'.repeat(601) }), 'invalid_comment')
  assert.equal((await send()).error, null); assert.equal((await send({ p_rating: 2 })).error, null)
  fails(await send(), 'rate_limited')
  assert.deepEqual(ok(await anon.rpc('get_reviews')), { total: 0, average: null, items: [] })
  const all = ok(await admin.from('reviews').select('*').order('rating'))
  assert.equal(all.length, 2); assert.ok(all.every((x) => !x.approved))
  fails(await anon.from('reviews').update({ approved: true }).eq('id', all[0].id).select())
  assert.deepEqual(ok(await outsider.from('reviews').update({ approved: true }).eq('id', all[0].id).select('id')), [])
  ok(await admin.from('reviews').update({ approved: true }).eq('id', all[0].id).select('id').single())
  let r = ok(await anon.rpc('get_reviews'))
  assert.equal(r.total, 1); assert.equal(r.average, 2); assert.ok(!('approved' in r.items[0]))
  const id = all[1].id
  ok(await admin.from('reviews').update({ approved: true }).eq('id', id).select('id').single())
  r = ok(await anon.rpc('get_reviews'))
  assert.equal(r.total, 2); assert.equal(r.average, 3.5)
  fails(await admin.from('reviews').update({ rating: 1 }).eq('id', id).select())
  ok(await admin.from('reviews').delete().eq('id', id).select().single())
  assert.equal(ok(await anon.rpc('get_reviews')).total, 1)
})

test('tiempo real: el visitante recibe el aviso de un cambio, y no el de un borrador', async () => {
  const got = []
  const ready = (c) => new Promise((res) => c.on('system', {}, (e) => e.status === 'ok' && res()))
  const ch = anon.channel('t').on('postgres_changes', { event: '*', schema: 'public', table: 'signals' }, (e) => got.push(e.new.topic))
  anon.channel('privado').on('postgres_changes', { event: '*', schema: 'public', table: 'registrations' }, () => got.push('PRIVADO')).subscribe()
  const staff = []
  admin.realtime.setAuth((await admin.auth.getSession()).data.session.access_token)
  const ch2 = admin.channel('s').on('postgres_changes', { event: '*', schema: 'public', table: 'staff_signals' }, (e) => staff.push(e.new.topic))
  const both = Promise.all([ready(ch), ready(ch2)])
  ch.subscribe(); ch2.subscribe()
  await both
  const b = ok(await admin.from('brackets').select('*').eq('published', false).limit(1).single())
  const m = ok(await admin.from('matches').select('*').eq('bracket_id', b.id).limit(1).single())
  ok(await admin.from('matches').update({ match_time: '12:00' }).eq('id', m.id).select().single())
  ok(await admin.from('registrations').update({ internal_note: 'x' }).eq('tournament_id', ts[0].id).select())
  ok(await admin.from('site_content').upsert({ key: 'hero.eslogan', value: 'Prueba' }).select())
  await new Promise((r) => setTimeout(r, 3000))
  assert.ok(got.includes('site')); assert.ok(!got.includes('brackets')); assert.ok(!got.includes('PRIVADO'))
  assert.ok(staff.includes('brackets') && staff.includes('site'))
  await Promise.all([anon.removeAllChannels(), admin.removeAllChannels()])
})

test('al cerrar sesión el token deja de servir y los intentos de acceso están limitados', async () => {
  const token = (await admin.auth.getSession()).data.session.access_token
  const stolen = createClient(URL, ANON_KEY, { ...opts, global: { headers: { Authorization: `Bearer ${token}` } } })
  assert.ok(ok(await stolen.from('registrations').select('id').limit(1)).length)
  await admin.auth.signOut()
  assert.deepEqual(ok(await stolen.from('registrations').select('id').limit(1)), [])
  // Contraseñas: la clave directa no vale y los intentos están limitados
  fails(await outsider.auth.signInWithPassword({ email: 'jefe@test.es', password: pass }))
  const v = visitor()
  const tries = []
  for (let i = 0; i < 11; i++) tries.push(await v.rpc('session_key', { p_email: 'jefe@test.es', p_password: `incorrecta-${i}` }))
  assert.ok(tries.slice(0, 10).every((r) => !r.error))
  fails(tries[10], 'rate_limited')
  fails(await visitor().auth.signInWithPassword({ email: 'jefe@test.es', password: tries[0].data }))
  fails(await visitor().rpc('session_key', { p_email: 'corta@test.es', p_password: '123' }), 'weak_password')
  ok(await visitor().rpc('session_key', { p_email: 'corta@test.es', p_password: '1234' }))
  // Aunque se cambie de conexión, cada email admite 20 intentos por hora
  const many = []
  for (let i = 0; i < 21; i++) many.push(await visitor().rpc('session_key', { p_email: 'otro@test.es', p_password: `00${10 + i}` }))
  assert.ok(many.slice(0, 20).every((r) => !r.error))
  fails(many[20], 'rate_limited')
  const good = ok(await visitor().rpc('session_key', { p_email: 'JEFE@test.es', p_password: pass }))
  ok(await admin.auth.signInWithPassword({ email: 'jefe@test.es', password: good }))
  assert.equal(ok(await admin.rpc('is_admin')), true)
  ok(await admin.rpc('session_started'))
  for (let i = 0; i < 15; i++) ok(await visitor().rpc('session_key', { p_email: 'jefe@test.es', p_password: pass }))
})
