import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from './api';

afterEach(() => vi.restoreAllMocks());

describe('api.lead', () => {
  it('posts to /leads/wholesale and returns the wa link', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ orderRef: 'AFT-20261117-4F2K', waUrl: 'https://wa.me/6281?text=x', previewText: 'x' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    const out = await api.lead({ name: 'Budi', variantId: 'anak-motif', dozens: 12 });
    expect(out.orderRef).toBe('AFT-20261117-4F2K');
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/leads/wholesale'), expect.objectContaining({ method: 'POST' }));
  });

  it('surfaces the server message and field details on 400', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: { code: 'VALIDATION_ERROR', message: 'Data belum valid.', details: [{ field: 'dozens', message: 'Jumlah lusin minimal 1.' }] } }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    await expect(api.lead({ name: 'Budi', variantId: 'anak-motif', dozens: 0 })).rejects.toMatchObject({
      message: 'Data belum valid.',
      status: 400,
    });
  });
});
