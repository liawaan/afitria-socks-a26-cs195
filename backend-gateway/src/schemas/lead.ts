import Joi from 'joi';

export const leadSchema = Joi.object({
  name: Joi.string().trim().min(2).max(60).required().messages({
    'string.empty': 'Nama wajib diisi.',
    'string.min': 'Nama minimal 2 karakter.',
    'string.max': 'Nama maksimal 60 karakter.',
    'any.required': 'Nama wajib diisi.',
  }),
  variantId: Joi.string().trim().required().messages({
    'string.empty': 'Varian wajib dipilih.',
    'any.required': 'Varian wajib dipilih.',
  }),
  dozens: Joi.number().integer().min(1).max(500).required().messages({
    'number.base': 'Jumlah lusin harus berupa angka.',
    'number.integer': 'Jumlah lusin harus bilangan bulat.',
    'number.min': 'Jumlah lusin minimal 1.',
    'number.max': 'Jumlah lusin maksimal 500.',
    'any.required': 'Jumlah lusin wajib diisi.',
  }),
}).unknown(false);
