import { AxiosError, AxiosHeaders } from 'axios';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, http } from './api';

afterEach(() => vi.restoreAllMocks());

describe('api.lead', () => {
  it('posts to /leads/wholesale via axios and returns the wa link', async () => {
    const reqMock = vi.spyOn(http, 'request').mockResolvedValue({
      status: 201,
      statusText: 'Created',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: { orderRef: 'AFT-20261117-4F2K', waUrl: 'https://wa.me/6281?text=x', previewText: 'x' },
    });

    const out = await api.lead({ name: 'Budi', variantId: 'anak-motif', dozens: 12 });
    expect(out.orderRef).toBe('AFT-20261117-4F2K');
    expect(reqMock).toHaveBeenCalledWith(
      expect.objectContaining({ url: '/leads/wholesale', method: 'POST' }),
    );
  });

  it('surfaces the server message and field details on 400', async () => {
    const axiosErr = new AxiosError('Request failed with status code 400', 'ERR_BAD_REQUEST', undefined, undefined, {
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
    });
    vi.spyOn(http, 'request').mockRejectedValue(axiosErr);

    await expect(api.lead({ name: 'Budi', variantId: 'anak-motif', dozens: 0 })).rejects.toMatchObject({
      message: 'Data belum valid.',
      status: 400,
    });
  });
});
