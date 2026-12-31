import { useSite } from './api'
import type { Site } from './domain'

/** Textos e imágenes de serie. {temporada}, {pruebas} y {parejas} se sustituyen por los valores vigentes. */
export const DEFAULTS = {
  'hero.eslogan': 'El respeto se gana en la pista',
  'hero.boton': 'Ver torneos',
  'hero.imagen': '/img/portada.webp',

  'objetivos.titulo': 'Objetivos',
  'objetivos.texto': 'Nuestro objetivo es ayudar a los jugadores a competir a nivel internacional y a mejorar su experiencia competitiva.',
  'objetivos.imagen': '/img/objetivos.webp',
  'objetivos.1.titulo': 'Competir',
  'objetivos.1.texto': 'Partidos con ritmo y rivales de tu categoría. Cada torneo es una ocasión para medirte de verdad y aprender a gestionar la presión de la pista.',
  'objetivos.2.titulo': 'Progresar',
  'objetivos.2.texto': 'Un ranking individual por categoría para seguir tu evolución prueba a prueba, saber dónde estás y qué te falta para dar el siguiente paso.',
  'objetivos.3.titulo': 'Dar el salto internacional',
  'objetivos.3.texto': 'Acumular experiencia competitiva es la mejor preparación para jugar fuera. Queremos acompañar a quienes aspiran a competir a nivel internacional.',

  'torneos.titulo': 'Torneos',
  'torneos.texto': 'Elige tu prueba, revisa los horarios e inscribe a tu pareja.',
  'torneos.imagen': '',
  'torneos.pago': 'No tienes que pagar ahora. La organización contactará con vosotros para confirmar el pago.',

  'finals.titulo': 'Master Finals',
  'finals.texto': 'Al finalizar las {pruebas} pruebas de {temporada}, las {parejas} mejores parejas del ranking de cada categoría jugarán un torneo totalmente GRATUITO con muchas sorpresas.',
  'finals.imagen': '/img/finals.webp',
  'finals.1.titulo': 'Pruebas',
  'finals.1.texto': 'Juega los torneos del circuito durante la temporada {temporada}.',
  'finals.2.titulo': 'Ranking',
  'finals.2.texto': 'Suma puntos y escala posiciones en tu categoría.',
  'finals.3.titulo': 'Parejas',
  'finals.3.texto': 'Las mejores parejas de cada categoría consiguen plaza.',
  'finals.4.titulo': 'Master Finals',
  'finals.4.texto': 'Un torneo final gratuito, con muchas sorpresas.',

  'ranking.titulo': 'Ranking',
  'ranking.texto': 'Clasificación individual de la temporada {temporada}.',
  'ranking.imagen': '/img/jugadores.webp',
  'ranking.vacio': 'La clasificación arranca con los primeros partidos. Muy pronto verás aquí a los protagonistas de esta categoría.',

  'jugadores.titulo': 'Jugadores',
  'jugadores.texto': 'Perfiles, resultados e historial de quienes compiten en el circuito.',
  'jugadores.imagen': '/img/portada.webp',
  'jugadores.vacio': 'Los perfiles aparecerán con los primeros cuadros y rankings.',

  'resenas.titulo': 'Reseñas',
  'resenas.texto': 'Cuéntanos cómo ha sido tu experiencia en el circuito.',
  'resenas.imagen': '/img/comunidad.webp',
  'resenas.vacio': 'Sé el primero en dejar tu reseña',
  'resenas.aviso': 'Las reseñas las escriben los propios usuarios. Las revisamos antes de publicarlas, pero no están verificadas.',

  'patrocinadores.titulo': 'Patrocinadores',
  'patrocinadores.texto': 'Gracias a quienes hacen posible el circuito.',

  'contacto.titulo': 'Contacto',
  'contacto.texto': '¿Tienes dudas sobre un torneo o una inscripción? Habla directamente con nosotros.',
  'contacto.imagen': '/img/contacto.webp',

  'ajustes.titulo': 'Ajustes',
  'ajustes.texto': 'Síguenos para no perderte ninguna novedad del circuito.',

  'legal.aviso': `## Titular del sitio web
Titular: {titular}
NIF/CIF: {nif}
Domicilio: {domicilio}
Correo electrónico: {email}

## Objeto
Este sitio web ofrece información sobre los torneos de pádel de CIRCUITOLEVEX y permite solicitar la inscripción en ellos.

## Condiciones de uso
La persona usuaria se compromete a utilizar el sitio de forma lícita, a facilitar datos veraces y a no publicar contenidos ofensivos, falsos o que vulneren derechos de terceros. La organización puede retirar las reseñas que incumplan estas condiciones.

## Inscripciones
Enviar el formulario supone una solicitud de plaza. El pago no se realiza en esta web: la organización contacta con la pareja para confirmarlo.

## Propiedad intelectual
Los textos, el diseño y la marca de este sitio pertenecen a su titular o se utilizan con autorización. Las marcas de clubes y patrocinadores pertenecen a sus respectivos propietarios.

## Legislación aplicable
Este sitio se rige por la legislación española.`,

  'legal.privacidad': `## Responsable del tratamiento
Responsable: {titular}
NIF/CIF: {nif}
Domicilio: {domicilio}
Correo electrónico: {email}

## Qué datos tratamos
En la inscripción: nombre y apellidos de los dos jugadores, teléfono, correo electrónico, categoría y torneo. En las reseñas: nombre, apellido, valoración y comentario; se publican después de una revisión. Para evitar abusos en los formularios guardamos durante un máximo de 48 horas un identificador cifrado de la conexión, que no permite conocer la dirección IP.

## Para qué los usamos
Para gestionar la inscripción, contactar con la pareja, organizar los cuadros y el ranking, y publicar las reseñas que se envían voluntariamente. No enviamos publicidad ni tomamos decisiones automatizadas.

## Base legal
El consentimiento que se presta al enviar cada formulario y la gestión de la inscripción solicitada. Si inscribes a otra persona, debes contar con su permiso para facilitar sus datos.

## Qué se publica
Los nombres de los jugadores pueden aparecer en los cuadros, en el ranking, en la lista de clasificados y en un perfil deportivo con sus resultados. El teléfono y el correo electrónico nunca se publican.

## Conservación
Conservamos los datos de inscripción mientras sean necesarios para gestionar la temporada y durante los plazos que exija la ley.

## Destinatarios
No cedemos datos a terceros, salvo obligación legal. Los proveedores que alojan la web y su base de datos los tratan por cuenta del responsable. Proveedores y ubicación de los datos: [Por confirmar].

## Tus derechos
Puedes solicitar el acceso, la rectificación, la supresión, la oposición, la limitación o la portabilidad de tus datos escribiendo a {email}. También puedes reclamar ante la Agencia Española de Protección de Datos (www.aepd.es).`,

  'legal.cookies': `## Qué utilizamos
Esta web no usa cookies de publicidad ni de análisis. Solo guarda en tu dispositivo datos técnicos imprescindibles, como un identificador aleatorio que evita el envío masivo de reseñas.

## Enlaces externos
El botón Cómo llegar abre Google Maps, y otros enlaces llevan a WhatsApp o Instagram. Al abrirlos se aplican las políticas de esos servicios.

## Cómo borrar estos datos
Puedes borrar los datos del sitio desde los ajustes de tu navegador.`,
} as const
export type ContentKey = keyof typeof DEFAULTS

const fill = (text: string, { settings: s }: Site) =>
  text.replaceAll('{temporada}', String(s.season)).replaceAll('{pruebas}', String(s.events_count)).replaceAll('{parejas}', String(s.qualified_pairs))
    .replaceAll('{titular}', s.legal_name || '[Por confirmar]').replaceAll('{nif}', s.legal_id || '[Por confirmar]')
    .replaceAll('{domicilio}', s.legal_address || '[Por confirmar]').replaceAll('{email}', s.legal_email || '[Por confirmar]')

/** t('clave') devuelve el texto vigente de la web. */
export function useContent() {
  const site = useSite()
  return { t: (key: ContentKey) => fill(site.content[key] ?? DEFAULTS[key], site), s: site.settings }
}

const CLUB_PHOTOS = ['/img/club-1.webp', '/img/club-2.webp', '/img/club-3.webp', '/img/club-4.webp', '/img/club-5.webp', '/img/club-6.webp']
export function useClubPhoto() {
  const { t } = useContent()
  // Según su posición en la lista, para que las tarjetas vecinas no repitan foto
  return (c: { photo_url: string | null }, i = 0) => c.photo_url || t('torneos.imagen') || CLUB_PHOTOS[i % CLUB_PHOTOS.length]
}
