import { describe, expect, it } from 'vitest';
import { site } from '../data/site';
import { toLeadRequest, validateLead } from './lead';

const variants = ['muslimah-polos', 'anak-motif'];
const base = { name: 'Budi Santoso', variantId: 'anak-motif', dozens: '12' };

describe('validateLead', () => {
  it('accepts a complete form', () => {
    expect(validateLead(base, variants)).toEqual({});
  });

  it.each([
    ['empty name', { ...base, name: '' }, 'name'],
    ['one character name', { ...base, name: 'A' }, 'name'],
    ['name over 60 characters', { ...base, name: 'A'.repeat(61) }, 'name'],
    ['missing variant', { ...base, variantId: '' }, 'variantId'],
    ['unknown variant', { ...base, variantId: 'tidak-ada' }, 'variantId'],
    ['zero dozens', { ...base, dozens: '0' }, 'dozens'],
    ['negative dozens', { ...base, dozens: '-3' }, 'dozens'],
    ['fractional dozens', { ...base, dozens: '1.5' }, 'dozens'],
    ['letters in dozens', { ...base, dozens: 'abc' }, 'dozens'],
    ['dozens over 500', { ...base, dozens: '501' }, 'dozens'],
  ])('rejects %s with the right field key', (_label, fields, field) => {
    expect(validateLead(fields, variants)).toHaveProperty(field, site.form.fieldErrors[field as 'name' | 'variantId' | 'dozens']);
  });

  it('accepts the boundaries 1 and 500', () => {
    expect(validateLead({ ...base, dozens: '1' }, variants)).toEqual({});
    expect(validateLead({ ...base, dozens: '500' }, variants)).toEqual({});
  });
});

describe('toLeadRequest', () => {
  it('trims the name and converts dozens to a number', () => {
    expect(toLeadRequest({ name: '  Budi  ', variantId: 'anak-motif', dozens: '12' })).toEqual({
      name: 'Budi',
      variantId: 'anak-motif',
      dozens: 12,
    });
  });
});
