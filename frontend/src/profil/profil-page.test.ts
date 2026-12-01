/// <reference types="node" />
import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * The profile page at /profil/ is a static page: `public/profil/index.html` plus the assets under
 * `public/profil/assets/`, copied from `docs/design/previews/e.html` (the audited v5 page). Vite
 * copies `public/` into `dist/` untouched, so a static host serves that exact file at /profil/.
 * Nothing in the React tree imports it, which is why this test reads the shipped bytes directly:
 * it is the only thing standing between the page and a silent regression.
 */
const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const repoDir = resolve(frontendDir, '..')
const sourceFile = join(repoDir, 'docs/design/previews/e.html')
const servedDir = join(frontendDir, 'public', 'profil')
const servedFile = join(servedDir, 'index.html')

/**
 * What the page also pulls once its modules run: assets/system.js dynamically imports
 * assets/moments/moments.js, which imports its own ./lib.js and links the dealt moment's CSS and
 * module (`data-moment="word-highlight"` in the page). These are not <link>/<script> tags in the
 * HTML, so a copy that skips them still looks complete in the source and 404s in the browser.
 */
const runtimeClosure = [
  'assets/moments/moments.js',
  'assets/moments/lib.js',
  'assets/moments/word-highlight/moment.css',
  'assets/moments/word-highlight/moment.js',
]

describe('halaman profil at /profil/', () => {
  it('ships the audited e.html verbatim and every local asset it requests', () => {
    expect(existsSync(servedFile), `${servedFile} is missing`).toBe(true)

    // Byte-for-byte, not "roughly": the page passed a design audit as written.
    const served = readFileSync(servedFile)
    expect(served.equals(readFileSync(sourceFile))).toBe(true)

    const html = served.toString('utf8')
    expect(html).toContain('<title>Afitria Socks')
    expect(html).toContain('data-moment="word-highlight"')

    // Every href/src the document requests itself: stylesheets, scripts, the modulepreload and
    // the store photos (external hosts and in-page anchors excluded).
    const refs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)]
      .map((match) => match[1])
      .filter((ref) => !/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(ref))
    expect(refs.length).toBeGreaterThan(8)

    for (const ref of refs.concat(runtimeClosure)) {
      // Relative to the page's own directory, so /profil/ and /profil/index.html both work.
      expect(ref.startsWith('/'), `${ref} is an absolute path`).toBe(false)
      const file = join(servedDir, ref)
      expect(file.startsWith(servedDir + sep), `${ref} escapes public/profil/`).toBe(true)
      expect(existsSync(file), `${ref} is missing from public/profil/`).toBe(true)
      expect(statSync(file).size, `${ref} is empty`).toBeGreaterThan(0)
    }
  })
})
