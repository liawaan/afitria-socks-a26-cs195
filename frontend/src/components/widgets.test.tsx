import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from '../App'
import AssistantWidget from './AssistantWidget'

const catalogBody = {
  updatedAt: '2026-11-17T00:00:00.000Z',
  items: [
    {
      id: '1',
      name: 'Kaos kaki muslimah polos',
      variant: 'muslimah',
      priceIdr: 40000,
      shopeeUrl: 'https://shopee.co.id/afitria89',
      sizeCm: null,
      material: null,
      confirmed: false,
    },
    {
      id: '2',
      name: 'Kaos kaki motif anak lucu',
      variant: 'anak',
      priceIdr: 25000,
      shopeeUrl: 'https://shopee.co.id/afitria89',
      sizeCm: null,
      material: null,
      confirmed: false,
    },
  ],
  variants: [
    { id: 'muslimah-polos', label: 'Muslimah dewasa polos', shopeeTab: 'Perlusin Motif Dewasa' },
    { id: 'anak-motif', label: 'Motif anak', shopeeTab: 'Lusinan Motif Anak' },
  ],
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('App', () => {
  it('renders the catalog rows from the gateway payload and reports the count', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(catalogBody)))

    render(<App />)

    expect(screen.getByRole('heading', { level: 1, name: /kaos kaki jempol nilon/i })).toBeInTheDocument()
    expect(await screen.findByText('Kaos kaki muslimah polos')).toBeInTheDocument()
    expect(screen.getByText('2 produk ditampilkan')).toBeInTheDocument()
    expect(screen.getAllByText('Belum dikonfirmasi PIC').length).toBeGreaterThan(0)
  })

  it('filters the list down to one variant', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(catalogBody)))

    render(<App />)
    await screen.findByText('Kaos kaki muslimah polos')

    fireEvent.click(screen.getByRole('button', { name: 'Motif anak' }))

    expect(screen.getByText('1 produk ditampilkan')).toBeInTheDocument()
    expect(screen.queryByText('Kaos kaki muslimah polos')).not.toBeInTheDocument()
  })

  it('shows the error state with a retry button when the catalog request fails', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'))
    vi.stubGlobal('fetch', fetchMock)

    render(<App />)

    expect(await screen.findByText(/katalog belum bisa dimuat/i)).toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'Coba lagi' })[0])
    // Count only catalog requests: the page has other sections (stats) that fetch on their own.
    const catalogCalls = () =>
      fetchMock.mock.calls.filter(([url]) => String(url).includes('/catalog')).length
    await waitFor(() => expect(catalogCalls()).toBe(3))
  })
})

describe('AssistantWidget', () => {
  it('shows the gateway reply and the Shopee action for a retail question', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse({
          intent: 'beli_eceran',
          confidence: 0.6,
          reply: 'Pembelian eceran dilakukan langsung di toko resmi kami di Shopee.',
          action: 'shopee',
          source: 'template',
          degraded: false,
          links: { shopee: 'https://shopee.co.id/afitria89' },
        }),
      ),
    )

    render(<AssistantWidget />)

    fireEvent.change(screen.getByLabelText('Pertanyaan Anda'), { target: { value: 'saya mau beli 2 pasang' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }))

    expect(await screen.findByText(/eceran dilakukan langsung/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Buka etalase Shopee' })).toHaveAttribute(
      'href',
      'https://shopee.co.id/afitria89',
    )
  })

  it('keeps a usable state when the assistant request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))

    render(<AssistantWidget />)

    fireEvent.change(screen.getByLabelText('Pertanyaan Anda'), { target: { value: 'bahannya apa?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }))

    expect(await screen.findByText(/asisten sedang tidak bisa dihubungi/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeInTheDocument()
  })
})
