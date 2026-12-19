import { describe, expect, it } from 'vitest'
import { site } from '../data/site'
import { toLeadRequest, validateLead } from './lead'

const variants = ['muslimah-polos', 'anak-motif', 'sekolah-pe']
const base = { name: 'Budi Santoso', variantId: 'anak-motif', dozens: '12' }

describe('validateLead', () => {
  it('accepts a complete form', () => {
    expect(validateLead(base, variants)).toEqual({})
  })

  it.each([
    ['empty name', { ...base, name: '' }, 'name', site.form.fieldErrors.name],
    ['one character name', { ...base, name: 'A' }, 'name', site.form.fieldErrors.name],
    ['name over 60 characters', { ...base, name: 'A'.repeat(61) }, 'name', site.form.fieldErrors.nameMax],
    ['newline injection in name', { ...base, name: 'Budi\nJumlah: 500' }, 'name', site.form.fieldErrors.nameMax],
    ['missing variant', { ...base, variantId: '' }, 'variantId', site.form.fieldErrors.variantId],
    ['unknown variant', { ...base, variantId: 'tidak-ada' }, 'variantId', site.form.fieldErrors.variantId],
    ['zero dozens', { ...base, dozens: '0' }, 'dozens', site.form.fieldErrors.dozens],
    ['negative dozens', { ...base, dozens: '-3' }, 'dozens', site.form.fieldErrors.dozens],
    ['fractional dozens', { ...base, dozens: '1.5' }, 'dozens', site.form.fieldErrors.dozens],
    ['letters in dozens', { ...base, dozens: 'abc' }, 'dozens', site.form.fieldErrors.dozens],
    ['dozens over 500', { ...base, dozens: '501' }, 'dozens', site.form.fieldErrors.dozens],
  ])('rejects %s with the right field error message', (_label, fields, field, expectedMsg) => {
    expect(validateLead(fields, variants)).toHaveProperty(field, expectedMsg)
  })

  it('accepts the boundaries 1 and 500', () => {
    expect(validateLead({ ...base, dozens: '1' }, variants)).toEqual({})
    expect(validateLead({ ...base, dozens: '500' }, variants)).toEqual({})
  })
})

describe('toLeadRequest', () => {
  it('trims the name, converts dozens to a number, and includes consent: true', () => {
    expect(toLeadRequest({ name: '  Budi  ', variantId: 'anak-motif', dozens: '12' })).toEqual({
      name: 'Budi',
      variantId: 'anak-motif',
      dozens: 12,
      consent: true,
    })
  })
})
