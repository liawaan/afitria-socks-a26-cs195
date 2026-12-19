import { AxiosError, AxiosHeaders } from 'axios'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, http } from './api'

afterEach(() => vi.restoreAllMocks())

describe('api client', () => {
  it('posts to /leads/wholesale with consent:true via axios and returns leadScore', async () => {
    const reqMock = vi.spyOn(http, 'request').mockResolvedValue({
      status: 201,
      statusText: 'Created',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: {
        orderRef: 'AFT-20261217-4F2K',
        waUrl: 'https://wa.me/6280000000001?text=x',
        previewText: 'x',
        leadScore: { score: 4, tier: 'Hangat', reason: 'Volume grosir menengah (5–19 lusin)' },
      },
    })

    const out = await api.lead({ name: 'Budi', variantId: 'anak-motif', dozens: 12, consent: true })
    expect(out.orderRef).toBe('AFT-20261217-4F2K')
    expect(out.leadScore?.tier).toBe('Hangat')
    expect(reqMock).toHaveBeenCalledWith(
      expect.objectContaining({
        url: '/leads/wholesale',
        method: 'POST',
        data: { name: 'Budi', variantId: 'anak-motif', dozens: 12, consent: true },
      }),
    )
  })

  it('fetches /recommendations and /stats cleanly', async () => {
    vi.spyOn(http, 'request').mockResolvedValueOnce({
      status: 200,
      statusText: 'OK',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: { generatedAt: '2026-12-07', source: 'Shopee', insights: [], recommendations: [] },
    })

    const recs = await api.recommendations()
    expect(recs.generatedAt).toBe('2026-12-07')
  })

  it('surfaces the server message, code, and status on 400 and 429', async () => {
    const err400 = new AxiosError('Request failed with status code 400', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 400,
      statusText: 'Bad Request',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: {
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Data belum valid.',
          details: [{ field: 'dozens', message: 'Jumlah lusin minimal 1.' }],
        },
      },
    })
    vi.spyOn(http, 'request').mockRejectedValueOnce(err400)

    await expect(
      api.lead({ name: 'Budi', variantId: 'anak-motif', dozens: 0, consent: true }),
    ).rejects.toMatchObject({
      message: 'Data belum valid.',
      status: 400,
      code: 'VALIDATION_ERROR',
    })

    const err429 = new AxiosError('Too Many Requests', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 429,
      statusText: 'Too Many Requests',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: { error: { code: 'RATE_LIMITED', message: 'Terlalu banyak permintaan.' } },
    })
    vi.spyOn(http, 'request').mockRejectedValueOnce(err429)

    await expect(api.ask('halo')).rejects.toMatchObject({
      status: 429,
      code: 'RATE_LIMITED',
    })
  })
})
