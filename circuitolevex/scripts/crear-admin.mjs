// Crea el administrador (o cambia su contraseña si ya existe).
// Uso: npm run crear-admin
import { createClient } from '@supabase/supabase-js'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'

try { process.loadEnvFile('.env') } catch { /* también valen variables de entorno */ }
const url = process.env.VITE_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Faltan VITE_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en el archivo .env')
  process.exit(1)
}

let email = process.env.ADMIN_EMAIL
let password = process.env.ADMIN_PASSWORD
if (!email || !password) {
  let muted = false
  const output = new Writable({ write(chunk, _enc, cb) { if (!muted) process.stdout.write(chunk); cb() } })
  const rl = createInterface({ input: process.stdin, output, terminal: true })
  email ||= (await rl.question('Email del administrador: ')).trim()
  process.stdout.write('Contraseña (mínimo 10 caracteres, no se muestra al escribir): ')
  muted = true
  password ||= await rl.question('')
  rl.close()
  process.stdout.write('\n')
}
if (password.length < 10) { console.error('La contraseña debe tener al menos 10 caracteres'); process.exit(1) }

const db = createClient(url, key, { auth: { persistSession: false } })
const fail = (e) => { console.error('Error:', e.message); process.exit(1) }

// Supabase guarda una clave derivada, no la contraseña (ver session_key en el esquema)
const { data: key2, error: eKey } = await db.rpc('session_key', { p_email: email, p_password: password })
if (eKey) fail(eKey)
const { error } = await db.auth.admin.createUser({ email, password: key2, email_confirm: true })
if (error) {
  if (error.code !== 'email_exists') fail(error)
  let user
  for (let page = 1; !user; page++) {
    const { data, error: e } = await db.auth.admin.listUsers({ page, perPage: 200 })
    if (e) fail(e)
    user = data.users.find((u) => u.email === email.toLowerCase())
    if (!user && data.users.length < 200) fail(new Error('Usuario no encontrado'))
  }
  const { error: e } = await db.auth.admin.updateUserById(user.id, { password: key2 })
  if (e) fail(e)
}
const { error: e2 } = await db.rpc('grant_admin', { p_email: email })
if (e2) fail(e2)
console.log('Administrador listo. Ya puedes iniciar sesión.')
