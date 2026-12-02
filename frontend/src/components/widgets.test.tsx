import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import App from '../App'
import AssistantWidget from './AssistantWidget'

const catalogBody = {
  updatedAt: '2026-11-17T00:00:00.000Z',
  items: [],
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

describe('App (single-page profil + asisten + form partai besar)', () => {
  it('renders the profil hero, assistant widget, and wholesale form on one page', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(catalogBody)))

    render(<App />)

    expect(
      screen.getByRole('heading', { level: 1, name: /61\.514.*unit terjual/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /asisten informasi produk/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /pesan partai besar/i })).toBeInTheDocument()
    expect(await screen.findByRole('option', { name: 'Muslimah dewasa polos' })).toBeInTheDocument()
  })

  it('shows retry button in wholesale form when variants fail to load', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))

    render(<App />)

    expect(await screen.findByText(/daftar varian belum bisa dimuat/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeInTheDocument()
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
