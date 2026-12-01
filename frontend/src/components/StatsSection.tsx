import { useCallback, useEffect, useState } from 'react'
import { site } from '../data/site'
import { api } from '../lib/api'
import type { StoreMetric } from '../lib/api'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; metrics: StoreMetric[]; harvestDate: string; source: string }

const HEADLINE = ['sold_total', 'rating', 'followers', 'variants']

const MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

/** "2026-11-08" -> "8 November 2026". No Intl dependency: the date is data, not locale output. */
function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-')
  const name = MONTHS[Number(month) - 1]
  if (!year || !name || !day) return iso
  return `${Number(day)} ${name} ${year}`
}

function valueOf(metric: StoreMetric): string {
  return metric.display ?? String(metric.value)
}

export default function StatsSection() {
  const [state, setState] = useState<State>({ status: 'loading' })

  const load = useCallback(() => {
    api
      .stats()
      .then((data) =>
        setState({ status: 'ready', metrics: data.metrics, harvestDate: data.harvestDate, source: data.source }),
      )
      .catch(() => setState({ status: 'error' }))
  }, [])

  // Initial state is already 'loading'; the effect must not set state synchronously.
  useEffect(load, [load])

  const retry = useCallback(() => {
    setState({ status: 'loading' })
    load()
  }, [load])

  return (
    <section id="toko" className="scroll-mt-4 border-t border-line py-14 sm:py-20" aria-labelledby="toko-h">
      <div className="page">
        <p className="eyebrow">{site.stats.eyebrow}</p>
        <h2 id="toko-h" className="mt-3 text-display-s">
          {site.stats.title}
        </h2>
        <p className="mt-4 max-w-[62ch] text-md text-muted">{site.stats.intro}</p>

        {state.status === 'loading' && <p className="mt-8 text-md text-muted">{site.stats.loading}</p>}

        {state.status === 'error' && (
          <div className="mt-8 rounded border border-line p-5">
            <p className="text-md">{site.stats.error}</p>
            <button type="button" className="btn btn-secondary mt-4" onClick={retry}>
              {site.stats.retry}
            </button>
          </div>
        )}

        {state.status === 'ready' && (
          <>
            <dl className="mt-8 grid grid-cols-2 gap-x-8 gap-y-8 lg:grid-cols-4">
              {HEADLINE.map((key) => state.metrics.find((metric) => metric.key === key))
                .filter((metric): metric is StoreMetric => Boolean(metric))
                .map((metric) => (
                  <div key={metric.key}>
                    <dd className="text-display-xs tabular-nums">{valueOf(metric)}</dd>
                    <dt className="mt-2 text-sm text-muted">{metric.label}</dt>
                  </div>
                ))}
            </dl>

            <ul className="mt-10 grid gap-3">
              {state.metrics
                .filter((metric) => !metric.verified)
                .map((metric) => (
                  <li key={metric.key} className="flex flex-wrap items-baseline gap-x-3 text-sm">
                    <span className="tabular-nums">{valueOf(metric)}</span>
                    <span className="text-muted">{metric.label}</span>
                    <span className="text-muted">— {site.stats.unverifiedNote}</span>
                  </li>
                ))}
            </ul>

            <p className="mt-10 max-w-[70ch] text-sm text-muted">
              {site.stats.sourceLabel}: {state.source} · {site.stats.harvestLabel} {formatDate(state.harvestDate)}
            </p>
          </>
        )}
      </div>
    </section>
  )
}
