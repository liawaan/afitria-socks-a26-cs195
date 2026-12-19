import Joi from 'joi';

export const querySchema = Joi.object({
  message: Joi.string().trim().min(1).max(300).required().messages({
    'string.empty': 'Pertanyaan tidak boleh kosong.',
    'string.min': 'Pertanyaan tidak boleh kosong.',
    'string.max': 'Pertanyaan maksimal 300 karakter.',
    'any.required': 'Pertanyaan wajib diisi.',
  }),
}).unknown(false);
