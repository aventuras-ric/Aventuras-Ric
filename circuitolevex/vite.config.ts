import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

const version = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version as string

/** Genera sw.js, robots.txt y sitemap.xml, y completa las etiquetas para redes de index.html. */
function site(siteUrl: string): Plugin {
  return {
    name: 'circuitolevex-site',
    transformIndexHtml: (html) => html.replaceAll('%SITE%', siteUrl)
      // El logo va dentro del HTML para que la pantalla de carga se vea al instante
      .replace('%LOGO%', `data:image/webp;base64,${readFileSync(new URL('./public/img/logo-mini.webp', import.meta.url), 'base64')}`),
    generateBundle(_o, bundle) {
      const items = Object.values(bundle)
      // Solo se guardan en caché los archivos de la parte pública. El resto se pide siempre a la red.
      const initial = new Set<string>()
      const visit = (file: string) => {
        const c = bundle[file]
        if (!c || c.type !== 'chunk' || initial.has(file)) return
        initial.add(file)
        c.imports.forEach(visit)
        c.viteMetadata?.importedCss.forEach((f) => initial.add(f))
      }
      items.forEach((c) => c.type === 'chunk' && c.isEntry && visit(c.fileName))
      items.forEach((a) => a.type === 'asset' && /(latin-wght-normal|condensed-latin-\d+-normal).*woff2$/.test(a.fileName) && !/ext/.test(a.fileName) && initial.add(a.fileName))
      const files = [...initial].sort().map((f) => '/' + f)
      const template = readFileSync(new URL('./src/sw.template.js', import.meta.url), 'utf8')
      const id = createHash('sha256').update(items.map((i) => i.fileName).sort().join() + template + readFileSync(new URL('./public/img/logo.webp', import.meta.url), 'base64') + readFileSync(new URL('./public/offline.html', import.meta.url), 'utf8')).digest('hex').slice(0, 10)
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: template.replace('__ID__', id).replace('__FILES__', JSON.stringify(files)) })
      const pages = ['', 'objetivos', 'torneos', 'master-finals', 'ranking', 'jugadores', 'resenas', 'patrocinadores', 'contacto', 'aviso-legal', 'privacidad', 'cookies']
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n${siteUrl ? `Sitemap: ${siteUrl}/sitemap.xml\n` : ''}` })
      if (siteUrl) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source:
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${siteUrl}/${p}</loc></url>`).join('\n')}\n</urlset>\n` })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [react(), tailwind(), site((env.VITE_SITE_URL ?? '').replace(/\/$/, ''))],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    define: { __VERSION__: JSON.stringify(version) },
    build: {
      target: 'es2022',
      rollupOptions: { output: { entryFileNames: 'assets/[name]-[hash].js', chunkFileNames: 'assets/c-[hash].js' } },
    },
  }
})
