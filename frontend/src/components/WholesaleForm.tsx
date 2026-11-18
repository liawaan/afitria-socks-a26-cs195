import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { site } from '../data/site'
import { api } from '../lib/api'
import type { Variant } from '../lib/api'
import { toLeadRequest, validateLead } from '../lib/lead'
import type { LeadErrors, LeadFields } from '../lib/lead'

type VariantState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; variants: Variant[] }
type LeadResult = { orderRef: string; waUrl: string; previewText: string }

const EMPTY_FIELDS: LeadFields = { name: '', variantId: '', dozens: '' }

export default function WholesaleForm() {
  const [fields, setFields] = useState<LeadFields>(EMPTY_FIELDS)
  const [errors, setErrors] = useState<LeadErrors>({})
  const [variantState, setVariantState] = useState<VariantState>({ status: 'loading' })
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<LeadResult | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const loadVariants = useCallback(() => {
    setVariantState({ status: 'loading' })
    api
      .catalog()
      .then((data) => setVariantState({ status: 'ready', variants: data.variants }))
      .catch(() => setVariantState({ status: 'error' }))
  }, [])

  useEffect(() => {
    loadVariants()
  }, [loadVariants])

  function update<K extends keyof LeadFields>(key: K, value: string) {
    setFields((previous) => ({ ...previous, [key]: value }))
    if (Object.keys(errors).length > 0) {
      setErrors((previous) => {
        const next = { ...previous }
        delete next[key]
        return next
      })
    }
    if (result) setResult(null)
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (variantState.status !== 'ready') return
    const found = validateLead(
      fields,
      variantState.variants.map((variant) => variant.id),
    )
    setErrors(found)
    setFormError(null)
    setNotice(null)
    if (Object.keys(found).length > 0) return

    setSubmitting(true)
    try {
      const response = await api.lead(toLeadRequest(fields))
      setResult(response)
      setNotice(site.form.statusReady)
      const opened = window.open(response.waUrl, '_blank', 'noopener')
      if (!opened) setNotice(site.form.openBlocked)
    } catch (error) {
      const status = (error as { status?: number }).status
      if (status === 400) {
        const details = (error as { details?: Array<{ field: string }> }).details ?? []
        const mapped: LeadErrors = {}
        for (const detail of details) {
          if (detail.field === 'name' || detail.field === 'variantId' || detail.field === 'dozens') {
            mapped[detail.field] = site.form.fieldErrors[detail.field]
          }
        }
        setErrors(mapped)
        setFormError(site.form.serverInvalid)
      } else if (status === 502) {
        setFormError(site.form.serverWaUnconfigured)
      } else {
        setFormError(site.form.serverGeneric)
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function onCopy() {
    if (!result) return
    try {
      await navigator.clipboard.writeText(result.previewText)
      setNotice(site.form.copied)
    } catch {
      setNotice(site.form.copyManualHint)
    }
  }

  const variantsReady = variantState.status === 'ready'

  return (
    <section id="form-partai-besar" className="border-t border-line py-14 sm:py-20">
      <div className="page">
        <h2 className="text-display-s">{site.form.title}</h2>
        <p className="mt-4 max-w-[60ch] text-muted">{site.form.intro}</p>

        <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
          <form className="min-w-0" onSubmit={onSubmit} noValidate>
            <div className="grid gap-5">
              <div>
                <label className="field-label" htmlFor="lead-name">
                  {site.form.nameLabel}
                </label>
                <input
                  id="lead-name"
                  className="field-input"
                  type="text"
                  value={fields.name}
                  onChange={(event) => update('name', event.target.value)}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={errors.name ? 'lead-name-error' : undefined}
                  autoComplete="name"
                  maxLength={60}
                />
                <div className="mt-1 min-h-[1.25rem]">
                  {errors.name && (
                    <p className="error-text" id="lead-name-error">
                      {errors.name}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="field-label" htmlFor="lead-variant">
                  {site.form.variantLabel}
                </label>
                <select
                  id="lead-variant"
                  className="field-input"
                  value={fields.variantId}
                  onChange={(event) => update('variantId', event.target.value)}
                  aria-invalid={errors.variantId ? true : undefined}
                  aria-describedby={errors.variantId ? 'lead-variant-error' : undefined}
                  disabled={!variantsReady}
                >
                  <option value="">{site.form.variantPlaceholder}</option>
                  {variantState.status === 'ready' &&
                    variantState.variants.map((variant) => (
                      <option key={variant.id} value={variant.id}>
                        {variant.label}
                      </option>
                    ))}
                </select>
                <div className="mt-1 min-h-[1.25rem]">
                  {variantState.status === 'loading' && (
                    <p className="text-sm text-muted" role="status">
                      {site.form.variantsLoading}
                    </p>
                  )}
                  {variantState.status === 'error' && (
                    <p className="error-text">{site.form.variantsError}</p>
                  )}
                  {errors.variantId && (
                    <p className="error-text" id="lead-variant-error">
                      {errors.variantId}
                    </p>
                  )}
                </div>
                {variantState.status === 'error' && (
                  <button type="button" className="btn btn-quiet mt-2 self-start" onClick={loadVariants}>
                    {site.form.retry}
                  </button>
                )}
              </div>

              <div>
                <label className="field-label" htmlFor="lead-dozens">
                  {site.form.dozensLabel}
                </label>
                <input
                  id="lead-dozens"
                  className="field-input"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={500}
                  step={1}
                  value={fields.dozens}
                  onChange={(event) => update('dozens', event.target.value)}
                  aria-invalid={errors.dozens ? true : undefined}
                  aria-describedby={errors.dozens ? 'lead-dozens-error' : undefined}
                />
                <div className="mt-1 min-h-[1.25rem]">
                  {errors.dozens && (
                    <p className="error-text" id="lead-dozens-error">
                      {errors.dozens}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <button className="btn btn-primary" type="submit" disabled={submitting || !variantsReady}>
                  {submitting ? site.form.submitting : site.form.submit}
                </button>
              </div>

              {formError && (
                <p className="error-text" role="alert">
                  {formError}
                </p>
              )}
              {notice && (
                <p className="text-sm" role="status">
                  {notice}
                </p>
              )}
            </div>
          </form>

          <div className="min-w-0">
            <div className="panel">
              <h3 className="text-md">{site.form.previewLabel}</h3>
              {result ? (
                <>
                  <pre className="mt-3 whitespace-pre-wrap break-words font-body text-sm">{result.previewText}</pre>
                  <p className="mt-3 text-sm text-muted">
                    {site.form.orderRefLabel}: <span className="tabular-nums">{result.orderRef}</span>
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" className="btn btn-quiet" onClick={() => void onCopy()}>
                      {site.form.copyFallback}
                    </button>
                    <a className="btn btn-quiet" href={result.waUrl} target="_blank" rel="noopener noreferrer">
                      {site.form.submit}
                    </a>
                  </div>
                </>
              ) : (
                <p className="mt-3 text-sm text-muted">{site.form.previewEmpty}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
