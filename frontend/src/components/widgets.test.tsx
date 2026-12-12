import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import App from '../App'
import AssistantWidget from './AssistantWidget'
import { api } from '../lib/api'

const catalogBody = {
  updatedAt: '2026-11-17T00:00:00.000Z',
  items: [],
  variants: [
    { id: 'muslimah-polos', label: 'Muslimah dewasa polos', shopeeTab: 'Perlusin Motif Dewasa' },
    { id: 'anak-motif', label: 'Motif anak', shopeeTab: 'Lusinan Motif Anak' },
  ],
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('App (single-page branding + gallery + cara pemesanan + pesan partai besar + footer)', () => {
  it('renders hero, gallery, cara pemesanan, pesan partai besar, consent checkbox, footer copyright, and floating triggers', async () => {
    vi.spyOn(api, 'catalog').mockResolvedValue(catalogBody)

    render(<App />)

    expect(screen.getByText('4,9 / 5')).toBeInTheDocument()
    expect(screen.getByText('40+')).toBeInTheDocument()
    expect(screen.getByText('3.000+')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /gallery produk/i })).toBeInTheDocument()
    expect(screen.getByText('Produk lebih lengkapnya, klik disini')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /cara pemesanan/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: /beli eceran/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 3, name: /beli partai besar|beli lusinan/i })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /pesan partai besar/i })).toBeInTheDocument()
    expect(screen.getByRole('checkbox')).toBeInTheDocument()
    expect(screen.getByText(/capstone team a26-cs195/i)).toBeInTheDocument()
    expect(await screen.findByRole('option', { name: 'Muslimah dewasa polos' })).toBeInTheDocument()

    // Shortcut Afitria AI inside Cara Pemesanan opens the chat dialog
    fireEvent.click(screen.getByRole('button', { name: /buka afitria ai/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('shows retry button in wholesale form when variants fail to load', async () => {
    vi.spyOn(api, 'catalog').mockRejectedValue(new Error('offline'))

    render(<App />)

    expect(await screen.findByText(/daftar varian belum bisa dimuat/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeInTheDocument()
  })
})

describe('AssistantWidget (floating Messenger-style popup)', () => {
  it('opens the popup, shows the gateway reply + Shopee action, and closes with X', async () => {
    vi.spyOn(api, 'ask').mockResolvedValue({
      intent: 'beli_eceran',
      confidence: 0.6,
      reply: 'Pembelian eceran dilakukan langsung di toko resmi kami di Shopee.',
      action: 'shopee',
      source: 'template',
      degraded: false,
      links: { shopee: 'https://shopee.co.id/afitria89' },
    })

    render(<AssistantWidget />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: /tanya produk dengan afitria ai/i })[0])
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Pertanyaan Anda'), {
      target: { value: 'saya mau beli 2 pasang' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }))

    expect(await screen.findByText(/eceran dilakukan langsung/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Buka etalase Shopee' })).toHaveAttribute(
      'href',
      'https://shopee.co.id/afitria89',
    )

    fireEvent.click(screen.getByRole('button', { name: /tutup chat afitria ai/i }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps a usable state when the assistant request fails', async () => {
    vi.spyOn(api, 'ask').mockRejectedValue(new Error('offline'))

    render(<AssistantWidget />)

    fireEvent.click(screen.getAllByRole('button', { name: /tanya produk dengan afitria ai/i })[0])
    fireEvent.change(screen.getByLabelText('Pertanyaan Anda'), { target: { value: 'bahannya apa?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Kirim' }))

    expect(await screen.findByText(/asisten sedang tidak bisa dihubungi/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Coba lagi' })).toBeInTheDocument()
  })
})
