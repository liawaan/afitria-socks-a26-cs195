import { site } from '../data/site'

export type LeadFields = { name: string; variantId: string; dozens: string }
export type LeadErrors = Partial<Record<keyof LeadFields, string>>

export function validateLead(fields: LeadFields, variants: string[]): LeadErrors {
  const errors: LeadErrors = {}
  const name = fields.name.trim()
  if (name.length < 2) {
    errors.name = site.form.fieldErrors.name
  } else if (name.length > 60 || /[\r\n]/.test(name)) {
    errors.name = site.form.fieldErrors.nameMax
  }
  if (!fields.variantId || !variants.includes(fields.variantId)) {
    errors.variantId = site.form.fieldErrors.variantId
  }
  const dozens = Number(fields.dozens)
  if (!Number.isInteger(dozens) || dozens < 1 || dozens > 500) {
    errors.dozens = site.form.fieldErrors.dozens
  }
  return errors
}

export function toLeadRequest(fields: LeadFields) {
  return {
    name: fields.name.trim(),
    variantId: fields.variantId,
    dozens: Number(fields.dozens),
    consent: true as const,
  }
}
