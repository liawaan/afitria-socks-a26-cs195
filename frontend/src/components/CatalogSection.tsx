import { useCallback, useEffect, useMemo, useState } from 'react'
import { site } from '../data/site'
import { api } from '../lib/api'
import type { CatalogItem } from '../lib/api'
import { filterItems, formatRupiah } from '../lib/catalog'
import type { CatalogFilter } from '../lib/catalog'

type CatalogState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; items: CatalogItem[] }

const FILTERS: Array<{ id: CatalogFilter; label: string }> = [
  { id: 'all', label: site.katalog.filterAll },
  { id: 'muslimah', label: site.katalog.filterLabels.muslimah },
  { id: 'anak', label: site.katalog.filterLabels.anak },
  { id: 'lainnya', label: site.katalog.filterLabels.lainnya },
]

function materialText(item: CatalogItem): string {
  return item.confirmed && item.material ? item.material : site.katalog.unconfirmed
}

function sizeText(item: CatalogItem): string {
  return item.confirmed && item.sizeCm !== null ? `${item.sizeCm} cm` : site.katalog.unconfirmed
}

export default function CatalogSection() {
  const [state, setState] = useState<CatalogState>({ status: 'loading' })
  const [filter, setFilter] = useState<CatalogFilter>('all')
  const [query, setQuery] = useState('')

  const load = useCallback(() => {
    setState({ status: 'loading' })
    api
      .catalog()
      .then((data) => setState({ status: 'ready', items: data.items }))
      .catch(() => setState({ status: 'error' }))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const shown = useMemo(
    () => (state.status === 'ready' ? filterItems(state.items, filter, query) : []),
    [state, filter, query],
  )

  return (
    <section id="katalog" className="border-t border-line py-14 sm:py-20">
      <div className="page">
        <h2 className="text-display-s">{site.katalog.title}</h2>

        {state.status === 'loading' && (
          <div className="mt-8 max-w-3xl" aria-busy="true">
            <p className="text-sm text-muted" role="status">
              {site.katalog.loading}
            </p>
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="border-b border-line py-4" aria-hidden="true">
                <div className="skeleton-line w-1/3" />
                <div className="skeleton-line mt-2 w-2/3" />
              </div>
            ))}
          </div>
        )}

        {state.status === 'error' && (
          <div className="rule-heading mt-8 max-w-[60ch]">
            <p className="text-md">{site.katalog.error}</p>
            <button type="button" className="btn btn-quiet mt-4" onClick={load}>
              {site.katalog.retry}
            </button>
          </div>
        )}

        {state.status === 'ready' && (
          <>
            <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
              <div className="min-w-0">
                <label className="field-label" htmlFor="katalog-cari">
                  {site.katalog.searchLabel}
                </label>
                <input
                  id="katalog-cari"
                  className="field-input"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={site.katalog.searchPlaceholder}
                  autoComplete="off"
                />
              </div>
              <div className="min-w-0">
                <span className="field-label" id="katalog-filter-label">
                  {site.katalog.filterGroupLabel}
                </span>
                <div className="flex flex-wrap gap-2" role="group" aria-labelledby="katalog-filter-label">
                  {FILTERS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      className="chip"
                      aria-pressed={filter === option.id}
                      onClick={() => setFilter(option.id)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <p className="mt-6 text-sm text-muted" role="status" aria-live="polite">
              {shown.length} {site.katalog.resultPrefix}
            </p>

            {shown.length === 0 ? (
              <div className="rule-heading mt-2 max-w-[60ch]">
                <p className="text-md">{site.katalog.empty}</p>
                <button
                  type="button"
                  className="btn btn-quiet mt-4"
                  onClick={() => {
                    setFilter('all')
                    setQuery('')
                  }}
                >
                  {site.katalog.reset}
                </button>
              </div>
            ) : (
              <ul className="mt-2 divide-y divide-line border-b border-line">
                {shown.map((item) => (
                  <li key={item.id} className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-8">
                    <div className="min-w-0">
                      <p className="text-sm text-muted">{site.katalog.filterLabels[item.variant]}</p>
                      <h3 className="mt-1 line-clamp-2 text-md font-medium">{item.name}</h3>
                      <details className="mt-1">
                        <summary className="inline-flex min-h-[44px] items-center text-sm underline decoration-line-strong underline-offset-4">
                          {site.katalog.detailLabel}
                        </summary>
                        <dl className="mt-1 grid gap-1 text-sm">
                          <div className="flex flex-wrap gap-x-2">
                            <dt className="text-muted">{site.katalog.detailMaterialLabel}</dt>
                            <dd>{materialText(item)}</dd>
                          </div>
                          <div className="flex flex-wrap gap-x-2">
                            <dt className="text-muted">{site.katalog.detailSizeLabel}</dt>
                            <dd>{sizeText(item)}</dd>
                          </div>
                        </dl>
                      </details>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:flex-col sm:items-end sm:gap-y-1">
                      <p className="tabular-nums">{formatRupiah(item.priceIdr)}</p>
                      <a
                        className="link inline-flex min-h-[44px] items-center text-sm"
                        href={item.shopeeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {site.katalog.buyLabel}
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <p className="mt-4 max-w-[70ch] text-sm text-muted">{site.katalog.priceNote}</p>
          </>
        )}
      </div>
    </section>
  )
}
