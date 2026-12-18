import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { site } from '../data/site'
import { api } from '../lib/api'
import type { ApiError, LeadScore, Variant } from '../lib/api'
import { toLeadRequest, validateLead } from '../lib/lead'
import type { LeadErrors, LeadFields } from '../lib/lead'

type VariantState = { status: 'loading' } | { status: 'error' } | { status: 'ready'; variants: Variant[] }
type LeadResult = { orderRef: string; waUrl: string; previewText: string; leadScore?: LeadScore }

const EMPTY_FIELDS: LeadFields = { name: '', variantId: '', dozens: '' }

export default function WholesaleForm() {
  const [fields, setFields] = useState<LeadFields>(EMPTY_FIELDS)
  const [errors, setErrors] = useState<LeadErrors>({})
  const [consent, setConsent] = useState(false)
  const [consentError, setConsentError] = useState<string | null>(null)
  const [variantState, setVariantState] = useState<VariantState>({ status: 'loading' })
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<LeadResult | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const mountedRef = useRef(true)

  const loadVariants = useCallback(() => {
    setVariantState({ status: 'loading' })
    api
      .catalog()
      .then((data) => {
        if (mountedRef.current) setVariantState({ status: 'ready', variants: data.variants })
      })
      .catch(() => {
        if (mountedRef.current) setVariantState({ status: 'error' })
      })
  }, [])

  useEffect(() => {
    mountedRef.current = true
    api
      .catalog()
      .then((data) => {
        if (mountedRef.current) setVariantState({ status: 'ready', variants: data.variants })
      })
      .catch(() => {
        if (mountedRef.current) setVariantState({ status: 'error' })
      })
    return () => {
      mountedRef.current = false
    }
  }, [])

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
    if (notice) setNotice(null)
    if (formError) setFormError(null)
  }

  function focusFirstInvalid(found: LeadErrors, missingConsent: boolean) {
    const firstId = found.name
      ? 'lead-name'
      : found.variantId
        ? 'lead-variant'
        : found.dozens
          ? 'lead-dozens'
          : missingConsent
            ? 'lead-consent'
            : null
    if (firstId) document.getElementById(firstId)?.focus()
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (variantState.status !== 'ready') return
    const found = validateLead(
      fields,
      variantState.variants.map((variant) => variant.id),
    )
    setErrors(found)
    const missingConsent = !consent
    setConsentError(missingConsent ? site.form.consentError : null)
    setFormError(null)
    setNotice(null)
    if (Object.keys(found).length > 0 || missingConsent) {
      focusFirstInvalid(found, missingConsent)
      return
    }

    setSubmitting(true)
    try {
      const response = await api.lead(toLeadRequest(fields))
      setResult(response)
      setNotice(site.form.statusReady)
      const opened = window.open(response.waUrl, '_blank', 'noopener,noreferrer')
      if (!opened) setNotice(site.form.openBlocked)
    } catch (error) {
      const apiErr = error as ApiError
      const status = apiErr.status
      if (status === 400) {
        const details = apiErr.details ?? []
        const mapped: LeadErrors = {}
        let hasConsentErr = false
        for (const detail of details) {
          if (detail.field === 'name' || detail.field === 'variantId' || detail.field === 'dozens') {
            mapped[detail.field] = detail.message || site.form.fieldErrors[detail.field]
          } else if (detail.field === 'consent') {
            hasConsentErr = true
            setConsentError(detail.message || site.form.consentError)
          }
        }
        setErrors(mapped)
        setFormError(apiErr.message || site.form.serverInvalid)
        focusFirstInvalid(mapped, hasConsentErr)
      } else if (status === 429) {
        setFormError(site.form.serverRateLimit)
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
    <section id="form-partai-besar" className="section lusinan-section" aria-labelledby="form-h">
      <div className="wrap">
        <div className="lusinan-header" data-reveal>
          <h2 id="form-h" className="lusinan-title">
            Pesan Partai Besar
          </h2>
          <p className="lusinan-subtitle">
            Isi nama, varian, dan jumlah lusin. Pesan Anda otomatis disusun dan siap dikirim ke
            WhatsApp pengelola Afitria Socks.
          </p>
        </div>

        <div className="lusinan-grid">
          <form
            className="lusinan-card"
            data-reveal
            style={{ ['--reveal-delay' as string]: '80ms' }}
            onSubmit={onSubmit}
            noValidate
          >
            <div className="grid gap-5">
              <div>
                <label className="widget-field-label" htmlFor="lead-name">
                  {site.form.nameLabel}
                </label>
                <input
                  id="lead-name"
                  className="widget-input"
                  type="text"
                  placeholder="Contoh: Budi Santoso"
                  value={fields.name}
                  onChange={(event) => update('name', event.target.value)}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={errors.name ? 'lead-name-error' : undefined}
                  autoComplete="name"
                  maxLength={60}
                />
                <div className="mt-1 min-h-[1.25rem]">
                  {errors.name && (
                    <p className="widget-error" id="lead-name-error">
                      {errors.name}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="widget-field-label" htmlFor="lead-variant">
                  {site.form.variantLabel}
                </label>
                <select
                  id="lead-variant"
                  className="widget-input"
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
                    <p className="widget-muted" role="status">
                      {site.form.variantsLoading}
                    </p>
                  )}
                  {variantState.status === 'error' && (
                    <p className="widget-error" role="alert">
                      {site.form.variantsError}
                    </p>
                  )}
                  {errors.variantId && (
                    <p className="widget-error" id="lead-variant-error">
                      {errors.variantId}
                    </p>
                  )}
                </div>
                {variantState.status === 'error' && (
                  <button
                    type="button"
                    className="btn btn--secondary mt-2 self-start"
                    onClick={loadVariants}
                  >
                    {site.form.retry}
                  </button>
                )}
              </div>

              <div>
                <label className="widget-field-label" htmlFor="lead-dozens">
                  {site.form.dozensLabel}
                </label>
                <input
                  id="lead-dozens"
                  className="widget-input"
                  type="number"
                  inputMode="numeric"
                  placeholder="Contoh: 12"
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
                    <p className="widget-error" id="lead-dozens-error">
                      {errors.dozens}
                    </p>
                  )}
                </div>
              </div>

              <div className="lusinan-consent">
                <label className="lusinan-consent__label" htmlFor="lead-consent">
                  <input
                    id="lead-consent"
                    className="lusinan-consent__checkbox"
                    type="checkbox"
                    checked={consent}
                    onChange={(event) => {
                      setConsent(event.target.checked)
                      if (event.target.checked) setConsentError(null)
                      if (formError) setFormError(null)
                      if (result) setResult(null)
                    }}
                    aria-invalid={consentError ? true : undefined}
                    aria-describedby={
                      consentError ? 'lead-consent-note lead-consent-error' : 'lead-consent-note'
                    }
                  />
                  <span>{site.form.consentLabel}</span>
                </label>
                <p id="lead-consent-note" className="lusinan-consent__note">
                  {site.form.consentDisclaimer}
                </p>
                {consentError && (
                  <p className="widget-error mt-1" id="lead-consent-error" role="alert">
                    {consentError}
                  </p>
                )}
              </div>

              <div>
                <button
                  className="btn btn--primary lusinan-submit"
                  type="submit"
                  disabled={submitting || !variantsReady}
                >
                  {submitting ? site.form.submitting : 'Kirim'}
                </button>
              </div>

              {formError && (
                <p className="widget-error" role="alert">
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

          <div
            className="lusinan-preview"
            data-reveal="scale"
            style={{ ['--reveal-delay' as string]: '140ms' }}
          >
            <div className="widget-panel lusinan-preview__panel">
              <h3 className="lusinan-preview__title">{site.form.previewLabel}</h3>
              {result ? (
                <>
                  {result.leadScore && (
                    <div className="lusinan-score-row">
                      <span
                        className={`lusinan-score-badge lusinan-score-badge--${result.leadScore.tier.toLowerCase()}`}
                      >
                        Prioritas Lead: {result.leadScore.tier} (Skor {result.leadScore.score})
                      </span>
                      <p className="lusinan-score-reason">{result.leadScore.reason}</p>
                    </div>
                  )}
                  <pre className="widget-preview">{result.previewText}</pre>
                  <p className="mt-3 widget-muted">
                    {site.form.orderRefLabel}:{' '}
                    <span className="tabular-nums">{result.orderRef}</span>
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="btn btn--secondary"
                      onClick={() => void onCopy()}
                    >
                      {site.form.copyFallback}
                    </button>
                    <a
                      className="btn btn--primary"
                      href={result.waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Buka WhatsApp
                    </a>
                  </div>
                </>
              ) : (
                <p className="mt-3 widget-muted">{site.form.previewEmpty}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
