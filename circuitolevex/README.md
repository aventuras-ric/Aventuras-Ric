# CIRCUITOLEVEX

Web app (PWA) del circuito de torneos de pádel: torneos, inscripciones, cuadros, ranking y panel privado.

React, TypeScript, Vite, Tailwind CSS y Supabase (base de datos, autenticación, imágenes y tiempo real).

## Publicarla paso a paso

Necesitas [Node.js 22](https://nodejs.org) o superior, una cuenta en [Supabase](https://supabase.com) y otra en un alojamiento como Netlify.

### 1. Crear la base de datos

1. En Supabase crea un proyecto. Elige una región de la Unión Europea.
2. Abre **SQL Editor** y ejecuta, en este orden, el contenido completo de:
   - `supabase/migrations/20270101000001_esquema.sql`
   - `supabase/migrations/20270101000002_datos_iniciales.sql`
3. En la configuración de **Authentication** desactiva el registro de usuarios nuevos (*Allow new users to sign up*).

Con la CLI de Supabase también vale `supabase link` y `supabase db push`.

### 2. Configurar las claves

```bash
cd circuitolevex
npm install
cp .env.example .env
```

Rellena `.env` con los datos de **Project Settings > API Keys**:

| Variable | Qué es |
| --- | --- |
| `VITE_SUPABASE_URL` | Dirección del proyecto |
| `VITE_SUPABASE_ANON_KEY` | Clave pública (*publishable* o *anon*) |
| `VITE_SITE_URL` | Dirección final de la web |
| `SUPABASE_SERVICE_ROLE_KEY` | Clave secreta. Solo para el paso 3, en tu ordenador |

La clave secreta da acceso a todo. No la subas a GitHub ni la pongas en el alojamiento.

### 3. Crear tu usuario

```bash
npm run crear-admin
```

Pide tu email y una contraseña de al menos 4 caracteres. Cuanto más larga, más segura: detrás están los teléfonos y emails de los jugadores. Si algún día la olvidas, ejecútalo otra vez con el mismo email y pon una nueva.

No crees el usuario ni cambies su contraseña desde Supabase: no podrías entrar, porque se guarda una clave derivada (ver Seguridad).

Después, borra `SUPABASE_SERVICE_ROLE_KEY` de tu `.env`.

### 4. Publicar la web

En Netlify, importa el repositorio y configura:

- **Base directory:** `circuitolevex`
- **Variables de entorno:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y `VITE_SITE_URL`

El resto ya está en `netlify.toml`. En cualquier otro alojamiento estático: comando `npm run build`, carpeta `dist` y todas las rutas dirigidas a `index.html`. La web debe estar en la raíz de un dominio o subdominio, con HTTPS.

### 5. Entrar al panel

Pulsa 5 veces seguidas el número de versión al final de Ajustes, o abre `/gestion`.

## Publicar una versión nueva

Sube el número de `version` en `package.json` y publica. Las apps instaladas se actualizan solas al abrirse o al volver a ellas. Si alguien está rellenando un formulario, esperan a que termine.

## Desarrollo local

```bash
npx supabase start          # necesita Docker
npm run dev
npm run build               # comprueba tipos y compila en dist/
```

Pruebas de servidor, siempre con la base local recién reiniciada:

```bash
npx supabase db reset
SUPABASE_URL=http://127.0.0.1:54321 ANON_KEY=... SERVICE_KEY=... npm run test:servidor
```

## Seguridad

- Un visitante no tiene permiso sobre ninguna tabla de gestión. Solo puede llamar a las funciones públicas del apartado 6 del esquema, que devuelven únicamente lo que un jugador puede ver.
- Las plazas y los duplicados se comprueban en la base de datos, con bloqueo, aunque lleguen varios envíos a la vez.
- La contraseña no se guarda tal cual en Supabase Auth, sino como una clave derivada con un secreto de la base de datos. Cada intento pasa por la función `session_key`, limitada a 10 intentos cada 15 minutos por conexión y a 20 por hora en total para cada email.
- Al cerrar sesión, el acceso se corta en el servidor al momento.
- El código del panel se descarga solo tras iniciar sesión y no se guarda en la caché de la app.
- Si restauras una copia de la base de datos en otro proyecto, incluye el esquema `private` o vuelve a ejecutar `npm run crear-admin`.

## Cómo funcionan algunos detalles

- **Perfiles de jugadores:** se crean solos con los rankings visibles y los cuadros publicados. Se identifican por el nombre, así que escríbelo igual en el ranking y en las inscripciones. No se ofrecen a los buscadores.
- **Evolución del ranking:** compara con la clasificación que había antes del primer cambio del último día en que se modificó.
- **Premios:** campo opcional de cada torneo. Vacío, no se muestra.
- **Reseñas:** llegan al panel como pendientes y solo se ven en la web cuando se aprueban.
- **Fecha pasada:** el torneo aparece como Finalizado y deja de admitir inscripciones.
- **Completo:** se muestra solo cuando se llenan todas las categorías, y vuelve a abrirse si se libera una plaza.
- **0 plazas:** la categoría no se ofrece en ese torneo.
- **Inscripción pagada y cancelada:** deja de contar como ingreso. Si no devuelves el dinero, añádelo como ingreso manual.
- **Formato de cada categoría:** eliminatoria directa, grupos y fase final, o solo grupos. Se elige al generar el cuadro.
- **Fase final tras los grupos:** se genera cuando quieras, con las parejas que elijas, y se publica u oculta por separado.
- **Clasificación de un grupo:** victorias, enfrentamiento directo si empatan dos, diferencia de sets y de juegos. También se puede ordenar a mano.
- **Volver a generar un cuadro:** el cuadro nuevo queda oculto hasta que lo publiques.
