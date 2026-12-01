import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Connect, Plugin, UserConfig } from 'vite'

/**
 * The static v5 profile page lives at `public/profil/index.html` (copied verbatim from
 * `docs/design/previews/e.html`), so `/profil/` is that file in `dist/` and on any static host.
 * `vite dev` and `vite preview` are the exception: their SPA fallback answers `/profil/` with the
 * app shell before the public directory is consulted, and `/profil` without the trailing slash
 * would resolve the page's relative `assets/…` against the site root. This plugin points the route
 * at the file Vite already serves, and redirects the slashless form so the relative paths hold.
 */
const profilRoute: Connect.NextHandleFunction = (req, res, next) => {
  const [pathname, search] = (req.url ?? '/').split('?')
  const query = search ? `?${search}` : ''
  if (pathname === '/profil') {
    res.statusCode = 301
    res.setHeader('Location', `/profil/${query}`)
    res.end()
    return
  }
  if (pathname === '/profil/') {
    req.url = `/profil/index.html${query}`
  }
  next()
}

function profilPage(): Plugin {
  return {
    name: 'afitria-profil-page',
    configureServer(server) {
      server.middlewares.use(profilRoute)
    },
    configurePreviewServer(server) {
      server.middlewares.use(profilRoute)
    },
  }
}

/**
 * Vitest 2 ships config types pinned to Vite 5, while this app runs Vite 8.
 * The `test` block is typed locally so `tsc -b` stays green without importing
 * the mismatched type package. Vitest reads the same object at runtime.
 */
type VitestConfig = UserConfig & {
  test: {
    environment: string
    globals: boolean
    setupFiles: string[]
  }
}

const config: VitestConfig = {
  plugins: [react(), profilPage()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
}

export default defineConfig(config)
